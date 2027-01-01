// Tests of Decision 1, option B: a detected superuser connection stops PPG, and only a signed approval lets it serve again.
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --option-b
//
// pg-watch-test.ts builds the instance and calls run(). The watcher runs as its own process, as it would for real. PPG is
// played by the stand-in of pg-gate.ts, because PPG's own stop belongs to B6 and doesn't exist. The approvals are signed by a
// key made for this test, so they show how an approval works, not that anybody gave one. Synthetic data only.
import { spawn, spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { connect as tcp } from 'node:net';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import * as G from './pg-gate.ts';
import * as L from './pg-lifecycle.ts';
import type { PpgDatabase } from './pg-rights-test.ts';
import * as W from './pg-watch.ts';

const sha256 = (x: string) => createHash('sha256').update(x).digest('hex');
export const newKey = (passphrase: string) => generateKeyPairSync('ed25519', { publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase } });

export type Context = {
  root: string; watch: string; runs: string; hba: string; port: number; superPw: string; options: W.Options; key: { publicKey: string; privateKey: string }; passphrase: string;
  result: (id: string, ok: boolean, detail: string) => void; record: (id: string, detail: string) => void; mark: () => void;
  ppg?: PpgDatabase; pgDev: (cmd: string) => void; pgCtl: (...a: string[]) => number | null; started: () => void; dataDir: string; startedAfter: () => Date;
};

/** What pg-failsafe-test.ts needs from here. */
export type Tools = Record<string, any>;
export async function run(x: Context, other?: (t: Tools) => Promise<void>) {
  const { result, record } = x;
  const place: G.Place = { service: join(x.root, 'service', 'service.jsonl'), watch: x.watch, approver: x.key.publicKey };
  mkdirSync(join(x.root, 'service'));
  const at = (f: string) => join(x.watch, f);
  type Status = { clear?: boolean; baseline?: string; head?: string; watcher?: string };
  const status = (): Status => { try { return JSON.parse(readFileSync(at('status.json'), 'utf8')); } catch { return {}; } };
  const recordLines = () => (existsSync(at('record.jsonl')) ? readFileSync(at('record.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const now = () => (recordLines().at(-1) ?? { findings: [], maintenance: [] }) as { findings: string[]; maintenance: string[]; window?: string };
  /** The milliseconds until it is so, or null. */
  async function until(so: () => unknown, ms: number) {
    for (const t = performance.now(); ; await sleep(20)) {
      if (await so()) return Math.round(performance.now() - t);
      if (performance.now() - t > ms) return null;
    }
  }
  function child(script: string, ...args: string[]) {
    const proc = spawn(process.execPath, [join(import.meta.dirname, script), ...args, '--throwaway', x.root], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    const p = { proc, out: '', code: null as number | null };
    for (const s of [proc.stdout, proc.stderr]) s.on('data', (d) => { p.out += d; });
    proc.stdin.on('error', () => {});
    proc.on('exit', (code) => { p.code = code ?? -1; });
    return p;
  }
  const watch = ['watch', ...(x.options.closedDoor ? ['--closed-door'] : []), ...(x.options.guarded ? ['--guarded'] : []), ...(x.options.inside ? ['--inside', x.options.inside] : [])];
  let watcher = child('pg-watch.ts', ...watch);
  const restartWatcher = async () => {
    const before = status().watcher;
    watcher.proc.kill();
    await until(() => watcher.code !== null, 5000);
    watcher = child('pg-watch.ts', ...watch);
    if (await until(() => status().watcher !== before, 30_000) === null) throw new Error(`the watcher didn't start: ${watcher.out}`);
  };

  async function startPpg() {
    const p = child('pg-gate.ts', 'serve');
    await until(() => /^SERVING/m.test(p.out) || p.code !== null, 20_000);
    return Object.assign(p, { port: Number(p.out.match(/SERVING (\d+)/)?.[1] ?? 0), why: p.out.trim() });
  }
  type Ppg = Awaited<ReturnType<typeof startPpg>>;
  const answers = async (p: Ppg) => { try { return p.port > 0 && (await fetch(`http://127.0.0.1:${p.port}/`, { signal: AbortSignal.timeout(2000) })).status === 200; } catch { return false; } };
  const service = () => G.serviceRecord(place);

  // Proposing a baseline is done beside the running watcher. The test writes the approval that is the Product Owner's.
  const helper = W.startWatcher(x.options);
  async function propose(reason: string) {
    const sha = await helper.baseline(reason);
    writeFileSync(at('baseline.approved'), sha);
    return sha;
  }
  async function newBaseline(reason: string) {
    const sha = await propose(reason);
    if (await until(() => { const s = status(); return s.clear && s.baseline === sha; }, 40_000) === null) throw new Error(`not clear after a new baseline: ${now().findings.join('; ')} ${now().maintenance.join('; ')}`);
    return sha;
  }
  let refs = 0;
  const approval = (kind: string, change: Record<string, string> = {}, key = x.key) => W.sign({ use: 'approval', kind, answers: service().end, baseline: status().baseline, head: status().head,
    reference: `REC-2026-12-25-${++refs}`, decision: 'made-up decision of a test', at: new Date().toISOString(), ...change }, key.privateKey, x.passphrase);
  let used = '';
  /** What the Product Owner and the operator do after a stop: review, a new baseline, a signed approval, a start by hand. */
  async function recover(kind = 'recovery') {
    await newBaseline(kind);
    used = approval(kind);
    const no = G.approve(place, used);
    if (no) throw new Error(`the approval was refused: ${no}`);
    const p = await startPpg();
    if (!await answers(p)) throw new Error(`PPG doesn't serve after an approval: ${p.why}`);
    return p;
  }
  const end = async (p: Ppg) => { p.proc.stdin.write('end\n'); await until(() => p.code !== null, 10_000); };
  const superuser = async (database: string, extra: Record<string, unknown> = {}, user = 'postgres', password = x.superPw) => {
    const c = new pg.Client({ host: '127.0.0.1', port: x.port, user, password, database, connectionTimeoutMillis: 10_000, ...extra });
    c.on('error', () => {});
    await c.connect();
    return c as pg.Client & { processID: number };
  };
  const sql = async (...texts: string[]) => { const c = await superuser('postgres'); try { for (const t of texts) await c.query(t); } finally { await c.end(); } };
  const seen = (pid: number, kind = 'session') => now().findings.concat(now().maintenance).find((f) => f.startsWith(`${kind}|`) && f.includes(`process ${pid},`));
  const reload = async () => { x.pgCtl('reload'); await sleep(400); };
  const badge = `ppg-maint-${randomBytes(16).toString('hex')}`;
  let windows = 0;
  const openWindow = async (change: Record<string, string> = {}, key = x.key) => {
    const id = `MW-2026-12-25-${++windows}`;
    writeFileSync(at('window.json'), W.sign({ use: 'window', id, reason: 'made-up maintenance of a test', from: new Date(Date.now() - 1000).toISOString(), until: new Date(Date.now() + 600_000).toISOString(), badge: sha256(badge), ...change }, key.privateKey, x.passphrase));
    return id;
  };
  const closeWindow = () => renameSync(at('window.json'), at(`window-${windows}.over.json`));

  try {
    if (other) {
      return await other({ x, place, at, status, now, recordLines, until, child, startPpg, answers, service, propose, newBaseline, approval, recover, end, superuser, sql, seen, reload, badge, openWindow, closeWindow, restartWatcher, approveAgain: async (kind: string) => G.approve(place, approval(kind)),
        killWatcher: async () => { watcher.proc.kill(); await until(() => watcher.code !== null, 5000); },
        newWatcher: async () => { watcher = child('pg-watch.ts', ...watch); await until(() => /CLEAR/.test(watcher.out), 30_000); }, watcherExit: () => new Promise<number>((done) => { watcher.proc.once('exit', () => done(Date.now())); watcher.proc.kill(); }) });
    }
    // ---------------------------------------------------------------- the first start
    await newBaseline('the first one');
    let ppg = await startPpg();
    result('OB.first_start_needs_an_approval', ppg.code === 4 && !existsSync(place.service), ppg.why);
    result('OB.first_start_with_a_recovery_approval', G.approve(place, approval('recovery')) !== null, 'refused: no stop is on record');
    ppg = await recover('first');
    result('OB.serves_while_clear', await answers(ppg) && service().last?.kind === 'started', 'the stand-in for PPG answers requests from the database, as ppg_app');
    await sleep(12_000);
    result('OB.no_false_stop', await answers(ppg) && ppg.code === null, '12 seconds, with at least two full looks and about 45 looks at the connections');

    x.mark();
    // ---------------------------------------------------------------- the rule
    for (const database of ['ppg', 'postgres', 'template1']) {
      const c = await superuser(database);
      const ms = await until(async () => !await answers(ppg), 10_000);
      await until(() => ppg.code !== null, 5000);
      const last = service().last;
      result(`OB.superuser_stops_ppg.${database}`, ms !== null && ppg.code === 3 && last?.kind === 'stopped' && !!last.reasons?.some((r) => r.includes('a superuser connection')),
        `no answer ${ms} ms after the connection was open; the record says: ${last?.reasons?.join(' / ')}`);
      if (database === 'ppg') {
        await sleep(500);
        const w = await superuser('postgres', {}, 'ppg_watch', x.options.password);
        const left = (await w.query("SELECT count(*)::int AS n FROM ppg_watch.sessions() WHERE account = 'ppg_app'")).rows[0].n;
        await w.end();
        result('OB.its_connections_are_closed', left === 0, `${left} connections of ppg_app are left`);
        await c.end();
        const answered: boolean[] = [];
        for (let i = 0; i < 12; i++) { await sleep(1000); answered.push(await answers(ppg)); }
        result('OB.stays_stopped_after_the_connection_closed', !answered.includes(true) && status().clear === false, '12 seconds after the superuser left, PPG is still stopped and the watcher still not clear');
        const before = readFileSync(place.service, 'utf8');
        const starts = [];
        for (let i = 0; i < 10; i++) starts.push((await startPpg()).code);
        result('OB.no_automatic_restart', starts.every((s) => s === 4) && readFileSync(place.service, 'utf8') === before, '10 starts by a script: all refused, and nothing was added to the service record');
        // The event is on record and the watcher is satisfied again. That alone isn't enough.
        await newBaseline('reviewed');
        const again = await startPpg();
        result('OB.a_clear_watcher_is_not_an_approval', again.code === 4 && status().clear === true, again.why);

        const other = newKey(x.passphrase);
        const wrong: [string, string][] = [
          ['not signed', JSON.stringify({ text: JSON.parse(approval('recovery')).text, signature: '' })], ['signed with another key', approval('recovery', {}, other)],
          ['changed after it was signed', approval('window').replace('window', 'recovery')], ['for another stop', approval('recovery', { answers: sha256('x') })],
          ['for another baseline', approval('recovery', { baseline: sha256('x') })], ['reviewed before something was added to the record', approval('recovery', { head: sha256('x') })],
          ['as planned maintenance', approval('window')], ['as a first start', approval('first')], ['without a decision', approval('recovery', { decision: ' ' })], ['with a reference already used', used],
          ['a signed window instead of an approval', approval('recovery', { use: 'window' })]];
        const taken = wrong.filter(([, text]) => G.approve(place, text) === null).map(([what]) => what);
        let signedWithout = true;
        try { W.sign({}, x.key.privateKey, 'not the passphrase'); } catch { signedWithout = false; }
        const d = await superuser('postgres');
        await until(() => seen(d.processID), 3000);
        const during = G.approve(place, approval('recovery'));
        await d.end();
        result('OB.wrong_approvals_are_refused', taken.length === 0 && !signedWithout && during !== null && readFileSync(place.service, 'utf8') === before,
          taken.length ? `accepted: ${taken.join(', ')}` : `refused: ${wrong.map(([what]) => what).join(', ')}, without the passphrase, while a superuser is connected (${during})`);
      } else await c.end();
      ppg = await recover();
      if (database === 'ppg') result('OB.resumes_after_the_approval', await answers(ppg), 'a new baseline, an approval signed for this stop, and a start by hand: PPG serves');
    }
    {
      const c = await superuser('ppg');
      await until(() => ppg.code !== null, 10_000);
      await c.end();
      await newBaseline('reviewed');
      result('OB.an_approval_counts_once', G.approve(place, used) !== null && (await startPpg()).code === 4, 'the approval of the last recovery is refused for the next stop');
      // Someone writes the approved line by hand, without a signature.
      const s = service();
      const kept = readFileSync(place.service);
      appendFileSync(place.service, `${JSON.stringify({ n: s.all.length + 1, prev: s.end, at: new Date().toISOString(), kind: 'approved', watcher: status().watcher, baseline: status().baseline, head: status().head, approval: '{}' })}\n`);
      const p = await startPpg();
      result('OB.a_line_written_by_hand_is_no_approval', p.code === 4 && service().last?.kind === 'stopped', p.why);
      writeFileSync(place.service, kept);
      ppg = await recover();
    }

    x.mark();
    // ---------------------------------------------------------------- planned maintenance

    await end(ppg);
    result('OB.orderly_end', ppg.code === 0 && service().last?.kind === 'closed', ppg.out.trim().split('\n').at(-1)!);
    ppg = await startPpg();
    result('OB.ordinary_restart', await answers(ppg), 'after an orderly end, with the same watcher and nothing new in its record, PPG starts without an approval');
    await end(ppg);

    const from = recordLines().length;
    const base = new Map(Object.entries(JSON.parse(readFileSync(at(`baseline-${status().baseline}.json`), 'utf8')).lines)) as W.Lines;
    const id = await openWindow();
    result('OB.window_is_seen', await until(() => now().window === id, 3000) !== null && status().clear === false, `${id}, signed and open: the watcher is not clear as long as it lasts`);
    ppg = await startPpg();
    result('OB.no_start_during_a_window', ppg.code === 4 && service().last?.kind === 'closed', ppg.why);
    process.env.PGAPPNAME = badge; // psql, pg_dump and PPG's own tools pass it on
    const logged = () => (readFileSync(x.options.log, 'utf8').match(/connection authorized: user=(postgres|ppg_migrator) /g) ?? []).length;
    const logBefore = logged();
    for (const step of ['window-open', 'migrate', 'window-close']) x.pgDev(step);
    const m = await superuser('postgres');
    await until(() => seen(m.processID, 'maintenance'), 3000);
    const profile: L.Profile = async () => L.tierCProblem(await L.facts(m), { dataDir: x.dataDir, serverStartedAfter: x.startedAfter() });
    const made = [];
    for (let i = 0; i < 3; i++) made.push(await L.provisionTestDb(m, profile, x.runs, 'template0'));
    for (const r of made) await L.dropRegistered(x.runs, r, () => L.disposableChange(m, profile, 'drop', r.database));
    await m.query("COMMENT ON ROLE ppg_app IS 'changed in a maintenance window'");
    await until(() => seen(m.processID, 'maintenance'), 3000);
    result('OB.window_approval_before_the_review', G.approve(place, approval('window')) !== null, 'refused while the window is open and a superuser is connected');
    await m.end();
    delete process.env.PGAPPNAME;
    closeWindow();
    const during = recordLines().slice(from);
    const strangers = [...new Set(during.flatMap((l) => l.findings as string[]).filter((f) => f.startsWith('session|')))];
    const expected = new Set(during.flatMap((l) => l.maintenance as string[]));
    result('OB.maintenance_is_recognised', strangers.length === 0 && [...expected].some((f) => f.includes(`process ${m.processID},`)), strangers.length ? strangers.join('; ')
      : "PPG's own change window (pg-dev.ts window-open, migrate, window-close), 3 test databases and one change: the long connection is listed as expected, and none is taken for a stranger");
    record('OB.maintenance_list_is_not_complete', `the server's log shows ${logged() - logBefore} connections of postgres and ppg_migrator in this window; the watcher lists ${expected.size}. The others were too short`);    const sha = await newBaseline('after the window');
    const changes = W.compare(base, new Map(Object.entries(JSON.parse(readFileSync(at(`baseline-${sha}.json`), 'utf8')).lines)) as W.Lines);
    record('OB.review_list', `${changes.length} differences between the two baselines, for the Product Owner to read: ${changes.map((c) => c.slice(0, 110)).join(' / ')}`);
    result('OB.window_change_is_on_the_review_list', changes.some((c) => c.startsWith('comment|pg_authid') && c.includes('changed in a maintenance window')) && changes.some((c) => c.startsWith('role|ppg_migrator')),
      'both changes that last are listed: the comment on ppg_app and the new password of ppg_migrator');    const no = G.approve(place, approval('window'));
    ppg = await startPpg();
    result('OB.maintenance_completed', no === null && await answers(ppg), no ?? 'window over, new baseline, approval of the kind window: PPG serves again');

    // ---------------------------------------------------------------- the window is no exception
    process.env.PGAPPNAME = badge;
    await openWindow();
    const early = await superuser('ppg');
    const stopped = await until(async () => !await answers(ppg), 10_000);
    await until(() => ppg.code !== null, 5000);
    result('OB.authorized_connection_stops_ppg_too', stopped !== null && ppg.code === 3, `PPG was left running by mistake: an open window and its own connection stop it after ${stopped} ms`);
    await early.end();
    closeWindow();
    delete process.env.PGAPPNAME;
    ppg = await recover();

    x.mark();
    // ---------------------------------------------------------------- a stranger during maintenance
    await end(ppg);
    await openWindow();
    await until(() => now().window, 3000);
    const named = await superuser('postgres', { application_name: badge });
    await until(() => seen(named.processID, 'maintenance'), 3000);
    const kinds: string[] = [];
    const stranger = async (what: string, c: { processID: number; end: () => Promise<void> }) => {
      if (await until(() => seen(c.processID, 'session'), 3000) === null) kinds.push(what);
      await c.end();
    };
    await stranger('without the badge', await superuser('postgres'));
    result('OB.stranger_during_maintenance', kinds.length === 0 && now().findings.some((f) => f.startsWith('session|')), `beside the expected connection: ${now().findings.find((f) => f.startsWith('session|'))}`);
    await stranger('with a wrong badge', await superuser('postgres', { application_name: 'ppg-maint-00000000000000000000000000000000' }));
    await stranger('replication, with the badge', await superuser('ppg', { application_name: badge, replication: 'database' }));
    await openWindow({ until: new Date(Date.now() + 1500).toISOString() });
    if (await until(() => seen(named.processID, 'session'), 5000) === null) kinds.push('still open after the window ended');
    await named.end();
    await openWindow({ from: new Date(Date.now() + 60_000).toISOString() });
    await stranger('before the window begins', await superuser('postgres', { application_name: badge }));
    await openWindow({}, newKey(x.passphrase));
    await stranger('in a window signed with another key', await superuser('postgres', { application_name: badge }));
    writeFileSync(at('window.json'), JSON.stringify({ text: JSON.stringify({ use: 'window', id: 'MW-x', badge: sha256(badge), from: '2026-01-01', until: '2027-01-01' }), signature: '' }));
    await stranger('in a window nobody signed', await superuser('postgres', { application_name: badge }));
    result('OB.what_counts_as_a_stranger', kinds.length === 0, kinds.length ? `taken for expected: ${kinds.join(', ')}`
      : 'reported: without the badge, wrong badge, replication with the badge, still open after the window, before it begins, window signed with another key, window not signed');
    closeWindow();
    await newBaseline('reviewed');
    const refused = G.approve(place, approval('window'));
    ppg = await startPpg();
    result('OB.the_window_no_longer_counts', refused !== null && ppg.code === 4 && service().last?.kind === 'stopped', `${refused}. The next start is refused and writes a stop`);
    ppg = await recover();
    result('OB.recovery_after_a_voided_window', await answers(ppg), 'only a recovery approval brings PPG back');
    await end(ppg);
    await openWindow();
    await until(() => now().window, 3000);
    x.pgCtl('stop', '-m', 'fast');
    await until(() => now().findings.some((f) => f.startsWith('watcher|')), 5000);
    x.started();
    x.pgDev('start');
    closeWindow();
    await newBaseline('after a restart of the server');
    const blind = G.approve(place, approval('window'));
    result('OB.server_restart_in_a_window', blind !== null, `nobody could look while the server was off, so the window's approval isn't enough: ${blind}`);
    await startPpg();
    ppg = await recover();

    x.mark();
    // ---------------------------------------------------------------- an emergency: PPG ended by force, repaired without a window
    ppg.proc.kill();
    await until(() => ppg.code !== null, 5000);
    await sql("COMMENT ON ROLE ppg_app IS 'repaired in an emergency'");
    const first = await startPpg();
    const lines = service().all.length;
    for (let i = 0; i < 5; i++) await startPpg();
    result('OB.killed_ppg_does_not_come_back', first.code === 4 && service().all.length === lines && service().last?.reasons?.[0] === 'no orderly end', `${first.why}; 5 more starts add nothing`);
    await newBaseline('emergency reviewed');
    result('OB.emergency_is_not_planned_maintenance', G.approve(place, approval('window')) !== null, 'an approval of the kind window is refused');
    ppg = await recover();
    result('OB.emergency_completed', await answers(ppg), 'after the review and a recovery approval');

    x.mark();
    // ---------------------------------------------------------------- nobody looks
    watcher.proc.kill();
    let ms = await until(async () => !await answers(ppg), 30_000);
    await until(() => ppg.code !== null, 5000);
    result('OB.watcher_killed', ms !== null && ms <= 1500 && ppg.code === 3, `PPG stopped ${ms} ms after the watcher was killed: ${service().last?.reasons?.[0]}`);
    watcher = child('pg-watch.ts', ...watch);
    await until(() => status().clear, 40_000);
    result('OB.watcher_back_is_not_enough', (await startPpg()).code === 4, 'the watcher answers again, and PPG stays stopped');
    ppg = await recover();

    await restartWatcher();
    ms = await until(async () => !await answers(ppg), 30_000);
    await until(() => ppg.code !== null, 5000);
    result('OB.watcher_restarted_quickly', ms !== null && ppg.code === 3, `the watcher was ended and started again at once. PPG stopped: ${service().last?.reasons?.[0]}`);
    ppg = await recover();

    // Damaged answers, and a watcher that hangs. It runs inside this process now, so holding this process holds the watcher.
    watcher.proc.kill();
    await until(() => watcher.code !== null, 5000);
    await until(() => ppg.code !== null, 5000);
    writeFileSync(at('status.json'), '{"clear": tr');
    const unread = G.approve(place, approval('recovery'));
    result('OB.damaged_status', unread !== null && (await startPpg()).code === 4, `neither an approval nor a start is accepted: ${unread}`);
    for (const hold of [4000, 8000]) {
      const own = W.startWatcher(x.options);
      const stop = own.run(5000, 250, () => {});
      ppg = await recover();
      const held = Date.now();
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, hold);
      await until(() => ppg.code !== null, 5000);
      const last = service().last!;
      await until(() => now().findings.some((f) => f.startsWith('watch|')), 3000);
      const own2 = now().findings.find((f) => f.startsWith('watch|'));
      result(`OB.watcher_hangs_${hold / 1000}_s`, ppg.code === 3 && last.kind === 'stopped' && own2 !== undefined, `PPG stopped ${Date.parse(last.at) - held} ms after the watcher began to hang: ${last.reasons?.join(' / ')}. Later the watcher reports by itself: ${own2}`);
      await stop();
      await own.close();
    }
    watcher = child('pg-watch.ts', ...watch);
    await until(() => watcher.out.includes('CLEAR'), 30_000);
    ppg = await recover();
    await newBaseline('nobody approved the start');
    await until(() => ppg.code !== null, 5000);
    result('OB.baseline_replaced_while_ppg_serves', ppg.code === 3 && (await startPpg()).code === 4, `a new baseline alone stops PPG: ${service().last?.reasons?.[0]}`);
    ppg = await recover();

    await end(ppg);
    await restartWatcher();
    await until(() => status().clear, 40_000);
    ppg = await startPpg();
    result('OB.watcher_restarted_while_ppg_is_off', ppg.code === 4 && service().last?.kind === 'stopped', `after an orderly end too: ${service().last?.reasons?.[0]}`);
    ppg = await recover();

    x.pgCtl('stop', '-m', 'fast');
    ms = await until(() => ppg.code !== null, 30_000);
    result('OB.database_stopped', ms !== null && ppg.code === 3, `PPG stopped: ${service().last?.reasons?.slice(0, 2).join(' / ')}`);
    x.started();
    x.pgDev('start');
    await sleep(7000); // time for a full look
    result('OB.database_back_is_not_enough', status().clear === false && (await startPpg()).code === 4, `the server is back, and PPG stays stopped. The watcher isn't clear by itself either: ${now().findings.join('; ')}`);
    ppg = await recover();

    const good = readFileSync(place.service);
    chmodSync(place.service, 0o444); // the stop can't be written
    const c = await superuser('ppg');
    await until(() => ppg.code !== null, 10_000);
    await c.end();
    chmodSync(place.service, 0o666);
    const unwritten = service().last?.kind === 'started' && ppg.out.includes('SECURITY');
    const after = await startPpg();
    result('OB.stop_that_cannot_be_written', ppg.code === 3 && unwritten && after.code === 4, `PPG ends all the same, and the next start refuses: ${after.why}`);
    writeFileSync(place.service, good.toString().trimEnd().split('\n').toSpliced(2, 1).join('\n') + '\n');
    const damaged = readFileSync(place.service, 'utf8');
    const p = await startPpg();
    result('OB.damaged_service_record', p.code === 4 && readFileSync(place.service, 'utf8') === damaged, `${p.why}; nothing was added`);
    writeFileSync(place.service, good);
    await startPpg(); // its last line is "started", so this adds the stop
    ppg = await recover();
    await end(ppg);

    x.mark();
    // ---------------------------------------------------------------- who counts as a superuser
    const pw = randomBytes(18).toString('base64url');
    const hba = readFileSync(x.hba, 'utf8');
    writeFileSync(x.hba, hba.replace('# 3. Explicit', 'host     all   other_admin,climber,leaver   127.0.0.1/32   scram-sha-256\n# 3. Explicit'));
    await reload();
    await sql("SET log_statement = 'none'", `CREATE ROLE other_admin LOGIN SUPERUSER PASSWORD '${L.scram(pw)}'`, `CREATE ROLE climber LOGIN PASSWORD '${L.scram(pw)}'`, 'GRANT postgres TO climber', `CREATE ROLE leaver LOGIN SUPERUSER PASSWORD '${L.scram(pw)}'`);
    await newBaseline('with the accounts of this test');
    const delays: number[] = [];
    const unseen: string[] = [];
    const looked = async (what: string, c: pg.Client & { processID: number }) => { const d = await until(() => seen(c.processID), 3000); if (d === null) unseen.push(what); else delays.push(d); await c.end().catch(() => {}); };
    await looked('another superuser account', await superuser('postgres', {}, 'other_admin', pw));
    await looked('an account that may become a superuser', await superuser('postgres', {}, 'climber', pw));
    await looked("with the watcher's own application name", await superuser('ppg', { application_name: 'ppg_watch' }));
    await looked('replication', await superuser('ppg', { replication: 'database' }));
    const masked = await superuser('ppg');
    await masked.query('SET SESSION AUTHORIZATION ppg_app');
    await looked('acting as ppg_app (SET SESSION AUTHORIZATION)', masked);
    const leaver = await superuser('postgres', {}, 'leaver', pw);
    await sql('DROP ROLE leaver');
    await looked('an account that was dropped while connected', leaver);
    result('OB.who_is_a_superuser', unseen.length === 0, unseen.length ? `not noticed: ${unseen.join(', ')}` : `noticed: another superuser account, an account that may become one, the watcher's own application name, replication, acting as ppg_app, an account dropped while connected. Within ${Math.max(...delays)} ms`);
    // A connection that is accepted and never signs in: who it is can't be determined.
    const silent = tcp(x.port, '127.0.0.1');
    silent.on('error', () => {});
    const hello = Buffer.from('\0\0\0\0\0\x03\0\0user\0postgres\0database\0postgres\0\0', 'latin1');
    hello.writeInt32BE(hello.length, 0);
    silent.write(hello);
    const undetermined = await until(() => now().findings.some((f) => /hasn't signed in/.test(f)), 9000);
    silent.destroy();
    result('OB.undetermined_connection', undetermined !== null, undetermined === null ? 'NOT noticed within 9 s' : `reported after ${undetermined} ms: ${now().findings.find((f) => /hasn't signed in/.test(f))}`);
    await sql('DROP ROLE other_admin', 'DROP ROLE climber', `ALTER ROLE ppg_backup PASSWORD '${L.scram(pw)}'`);
    writeFileSync(x.hba, hba);
    await reload();
    await newBaseline('without them');
    const users = [];
    for (let i = 0; i < 40; i++) { const u = await superuser('ppg', {}, 'ppg_app', readFileSync(join(x.root, 'secrets', 'app.pw'), 'utf8').trim()); users.push(u); await sleep(30); if (users.length > 4) await users.shift()!.end(); }
    for (const u of users) await u.end();
    const backup = await superuser('ppg', {}, 'ppg_backup', pw);
    await sleep(1500);
    await backup.end();
    result('OB.ordinary_connections_are_quiet', status().clear === true, now().findings.join('; ') || '40 new connections of ppg_app in 2 seconds, and one of ppg_backup: no finding');
    const cost = () => spawnSync('powershell.exe', ['-NoProfile', '-Command', `$p = Get-Process -Id ${watcher.proc.pid}; "$([int]$p.TotalProcessorTime.TotalMilliseconds) $([int]($p.WorkingSet64 / 1MB))"`], { encoding: 'utf8', windowsHide: true }).stdout.trim().split(' ').map(Number);
    const [cpu, t] = [cost()[0], performance.now()];
    await sleep(20_000);
    const after20 = cost();
    record('OB.cost_of_the_watcher', `${Math.round((after20[0] - cpu) / (performance.now() - t) * 100)} % of one processor core and ${after20[1]} MB of memory, with an idle server`);
    x.mark();
    // ---------------------------------------------------------------- how short a connection may be
    const short = async (hold: number) => {
      const pids = [];
      for (let i = 0; i < 20; i++) { const s = await superuser('postgres'); pids.push(s.processID); await sleep(hold); await s.end(); await sleep(90 + 13 * i); }
      await sleep(500);
      return pids.filter((pid) => seen(pid)).length;
    };
    for (const hold of [0, 100, 250, 500, 1000]) {
      const n = await short(hold);
      if (hold >= 500) result(`OB.connection_of_${hold}_ms`, n === 20, `noticed ${n} of 20`);
      else record(`OB.connection_of_${hold}_ms`, `noticed ${n} of 20`);
    }
    let loaded = true;
    const load = [1, 2, 3, 4].map(async () => { const u = await superuser('ppg', {}, 'ppg_app', readFileSync(join(x.root, 'secrets', 'app.pw'), 'utf8').trim()); while (loaded) await u.query('SELECT count(*) FROM generate_series(1, 300000)'); await u.end(); });
    record('OB.connection_of_500_ms_under_load', `with 4 busy connections of ppg_app: noticed ${await short(500)} of 20`);
    loaded = false;
    await Promise.all(load);
    // A superuser locks the list of accounts, so that the watcher's question has to wait, and leaves right after.
    for (const hold of [500, 2000]) {
      let n = 0;
      for (let i = 0; i < 10; i++) {
        const lines = recordLines().length;
        const s = await superuser('postgres');
        await s.query('BEGIN; LOCK TABLE pg_catalog.pg_authid IN ACCESS EXCLUSIVE MODE');
        await sleep(hold);
        await s.query('COMMIT');
        await s.end();
        await sleep(700);
        if (recordLines().slice(lines).some((l) => l.findings.some((y: string) => y.includes(`process ${s.processID},`) || y.startsWith("watcher|can't check")))) n++;
      }
      const text = `noticed ${n} of 10: as a connection, or because the watcher got no answer`;
      if (hold >= 2000) result(`OB.watcher_held_up_for_${hold}_ms`, n === 10, text); else record(`OB.watcher_held_up_for_${hold}_ms`, text);
    }    await newBaseline('after the short ones');
    const count = recordLines().length;
    for (let i = 0; i < 20; i++) await superuser('postgres', {}, 'postgres', 'wrong-password').catch(() => {});
    await sleep(1000);
    record('OB.refused_attempts', `20 wrong passwords for postgres: ${recordLines().length === count ? 'NOT NOTICED by the watcher' : now().findings.join('; ')}. The server's log holds ${(readFileSync(x.options.log, 'utf8').match(/password authentication failed for user "postgres"/g) ?? []).length} such lines`);

    x.mark();
    // ---------------------------------------------------------------- an additional control: no door for the superuser while PPG serves
    const open = readFileSync(x.hba, 'utf8');
    const shut = G.closedRules(open);
    const door = async (rules: string) => { writeFileSync(x.hba, rules); await reload(); };
    await door(shut);
    if (status().clear) await until(() => !status().clear, 3000);
    await startPpg(); // after the orderly end above: writes the stop, or refuses
    await newBaseline('door closed');
    const kind = service().last?.kind === 'closed' ? 'window' : 'recovery';
    const closing = G.approve(place, approval(kind));
    ppg = await startPpg();
    const codes = [];
    for (let i = 0; i < 20; i++) codes.push(await superuser(['ppg', 'postgres', 'template1'][i % 3]).then(async (y) => { await y.end(); return 'connected'; }, (e) => e.code));
    await sleep(6000);
    result('OB.door_closed', closing === null && codes.every((y) => y === '28000') && await answers(ppg), `20 attempts of postgres with the right password: ${codes.filter((y) => y === '28000').length} refused by the connection rules, and PPG goes on serving${closing ? `. ${closing}` : ''}`);
    let caught = 0;
    const slow: number[] = [];
    for (let i = 0; i < 10; i++) {
      if (i) await newBaseline('door closed again');
      await door(open);
      await (await superuser('postgres')).end(); // open for as short as possible
      await door(shut);
      const d = await until(() => now().findings.some((f) => /^file\|pg_hba\.conf/.test(f)), 7000);
      if (d !== null) { caught++; slow.push(d); }
    }
    await until(() => ppg.code !== null, 5000);
    result('OB.door_opened_for_a_moment', caught === 10 && ppg.code === 3, `rules changed, one short superuser connection, rules put back: noticed ${caught} of 10, and PPG stopped`);
    ppg = await recover();
    // Planned maintenance with the door.
    await end(ppg);
    await openWindow();
    await until(() => now().window, 3000);
    await door(open);
    const work = await superuser('postgres', { application_name: badge });
    await until(() => seen(work.processID, 'maintenance'), 3000);
    await work.end();
    await door(shut);
    closeWindow();
    await newBaseline('door closed after maintenance');
    const fine = G.approve(place, approval('window'));
    ppg = await startPpg();
    result('OB.maintenance_with_the_door', fine === null && await answers(ppg), fine ?? 'window, door opened, work, door closed, new baseline, approval: PPG serves');
    await end(ppg);
    await door(open);
    record('OB.service_record', `${service().all.length} lines, chain ${service().problem ?? 'intact'}: ${['started', 'closed', 'stopped', 'approved'].map((k) => `${service().all.filter((l) => l.kind === k).length} ${k}`).join(', ')}`);
  } finally {
    delete process.env.PGAPPNAME;
    if (watcher.code === null) watcher.proc.kill();
    if (watcher.code !== null && watcher.code !== -1) console.log(`# the watcher ended by itself (${watcher.code}): ${watcher.out.slice(-600)}`);
    await helper.close();
  }
}
