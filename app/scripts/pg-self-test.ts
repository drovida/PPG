// Tests of the Product Owner's ruling on condition 3 (30 December 2026): ppg_watch can change its own password and defaults, no right
// can forbid it, so it must be noticed and PPG must stop, also when the watcher is silent, locked out or says something false.
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --self [--repeat <number, default 10>]
//
// Everything is done as ppg_watch itself, by somebody who has its password. A superuser would be a reason to stop of its own.
// With --self, PPG is played by the stand-in of pg-gate.ts, and nothing is shown about PPG itself. With --ppg (pg-stop-test.ts), it is
// PPG itself: t.ppg says how to save, to read and to count there. Synthetic data only.
//
// Two watchers are used. The real one shows what the watcher notices. The false one, made only here, always says "clear" and names
// whatever connections the test wants: what stops PPG then is PPG's own look and nothing else.
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer, type Socket } from 'node:net';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type pg from 'pg';
import { hangingWatcher } from './pg-failsafe-test.ts';
import * as G from './pg-gate.ts';
import * as L from './pg-lifecycle.ts';
import type { Tools } from './pg-optionb-test.ts';
import * as W from './pg-watch.ts';

type Client = pg.Client & { processID: number };
const args = process.argv;
const REPEAT = Number(args.includes('--repeat') ? args[args.indexOf('--repeat') + 1] : 10);
const SOME = Math.ceil(REPEAT / 2);
export const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : ['']; // for a part of the cases: --only C6,C9
export const wanted = (id: string) => ONLY.some((x) => id.startsWith(x));

/** A watcher that always says it is clear. It has a key of its own, so PPG must have been started with it. */
export function falseWatcher(folder: string, baseline: string, named: () => number[]) {
  const k = generateKeyPairSync('ed25519');
  const watcher = k.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  const head = createHash('sha256').update(readFileSync(join(folder, 'record.jsonl'), 'utf8').split('\n').filter(Boolean).at(-1)!).digest('hex');
  const state = () => { const now = new Date().toISOString(); return { at: now, glance: now, watcher, baseline, clear: true, findings: 0, maintenance: 0, unjudged: 0, head, connections: named() }; };
  const write = () => { try { writeFileSync(join(folder, 'status.json.new'), JSON.stringify(state())); renameSync(join(folder, 'status.json.new'), join(folder, 'status.json')); } catch { /* in use: at the next tick */ } };
  write();
  const timer = setInterval(write, 200);
  const open = new Set<Socket>();
  const server = createServer((s) => {
    open.add(s);
    s.on('error', () => {}).on('close', () => open.delete(s)).on('data', (d) => { for (const question of String(d).split('\n').filter(Boolean)) s.write(`${W.sign({ question, ...state() }, k.privateKey)}\n`); });
  });
  server.listen(W.pipeOf(folder));
  return { watcher, close: async () => { clearInterval(timer); for (const s of open) s.destroy(); await new Promise((done) => server.close(done)); } };
}

export async function self(t: Tools) {
  const { result, record } = t.x;
  const P = t.ppg;
  const DB: string = P?.inside ?? 'ppg'; // PPG's own database
  const PLACES = ['', 'IN DATABASE ppg', 'IN DATABASE postgres', 'IN DATABASE template1', ...(P ? [`IN DATABASE ${DB}`] : [])];
  const PW: string = t.x.options.password;
  const guests: Client[] = []; // connections of whoever has the password
  /** Signs in as ppg_watch, also under the name the watcher gives itself. */
  const come = async (database = 'postgres', password = PW) => { const c: Client = await t.superuser(database, { application_name: 'ppg_watch' }, 'ppg_watch', password); guests.push(c); return c; };
  const leave = async () => { for (const c of guests.splice(0)) await c.end().catch(() => {}); };
  const appPw = P?.appPw ?? readFileSync(join(t.x.root, 'secrets', 'app.pw'), 'utf8').trim();
  let changed = ''; // the password somebody has put in place of the watcher's
  const newPassword = async (c: Client) => { changed = randomBytes(18).toString('base64url'); await c.query(`ALTER ROLE ppg_watch PASSWORD '${L.scram(changed)}'`); };
  const oldPassword = async (c: Client) => { await c.query(`ALTER ROLE ppg_watch PASSWORD '${L.scram(PW)}'`); changed = ''; };
  const place = (i: number) => PLACES[i % PLACES.length];
  /** Brings the account back to what it was, without a superuser. */
  const repair = async () => {
    await leave();
    const c = await come('postgres', changed || PW);
    if (changed) await oldPassword(c);
    for (const p of PLACES) await c.query(`ALTER ROLE ppg_watch ${p} RESET statement_timeout`);
    await leave();
  };

  if (!P) {
    const c = await t.superuser('ppg');
    for (const s of ['CREATE SCHEMA probe', 'CREATE TABLE probe.unguarded (n bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, round text, at timestamptz DEFAULT clock_timestamp())',
      'GRANT USAGE ON SCHEMA probe TO ppg_app', 'GRANT SELECT, INSERT ON probe.unguarded TO ppg_app']) await c.query(s);
    await c.end();
  }
  const post = P?.save ?? (async (ppg: { port: number }, round: string) => {
    try { return (await fetch(`http://127.0.0.1:${ppg.port}/write?unguarded=own&round=${round}`, { method: 'POST', signal: AbortSignal.timeout(6000) })).status === 200; } catch { return false; }
  });
  /** Rows of a round that were written after a moment. With PPG itself: by requests that began after it. */
  const laterRows: (name: string, moment: number) => Promise<number> = P?.later ?? (async (name, moment) => {
    const c = await t.superuser('ppg', {}, 'ppg_app', appPw);
    const { n } = (await c.query('SELECT count(*)::int AS n FROM probe.unguarded WHERE round = $1 AND at > to_timestamp($2)', [name, (moment + 1) / 1000])).rows[0];
    await c.end();
    return n;
  });
  const unit = P ? 'requests' : 'saves'; // with PPG itself, one of the 4 people reads
  const [checked, wrong] = [[] as unknown[], [] as string[]]; // PPG itself after each stop: its connections and its answers
  let ppg: any;
  let starts = 0; // starts that were refused while they had to be
  let wrongStarts = 0;
  let crowded = 0; // rounds in which PPG's own account couldn't sign in any more
  let rounds = 0;

  type Seen = { stopped: boolean; before: number; accepted: number; later: number; ms: number | null; reason: string; findings: string[] };
  /** 4 people save without a pause; then act() happens. Its end is the moment from which nothing may be accepted any more. */
  async function round(act: () => Promise<unknown>): Promise<Seen> {
    const name = `r${++rounds}`;
    const tries: { from: number; ok: boolean }[] = [];
    let on = true;
    const all = Array.from({ length: 4 }, async (_, i) => { while (on) { const from = Date.now(); const ok = i === 3 && P ? await P.read() : await post(ppg, name); tries.push({ from, ok }); if (!ok) await sleep(5); } });
    await sleep(500);
    await act();
    const moment = Date.now();
    const ms = await t.until(() => ppg.code !== null, 4000);
    await sleep(100);
    on = false;
    await Promise.all(all);
    // If somebody has taken every connection of the server, there is none left for this count either.
    const later = await laterRows(name, moment).catch(async () => { crowded++; await leave(); await sleep(500); return laterRows(name, moment); });
    return { stopped: ppg.code === 3, before: tries.filter((x) => x.ok && x.from <= moment).length, accepted: tries.filter((x) => x.ok && x.from > moment).length, later, ms,
      reason: ppg.code === 3 ? t.service().last.reasons.filter((x: string) => !/^[a-z ]+\|/.test(x)).join(' + ') : 'PPG went on', findings: [] }; // without the watcher's findings
  }
  const startIsRefused = async () => { if ((await t.startPpg()).code === 4) starts++; else wrongStarts++; };
  /** A PPG that went on is ended by force. Its next start then finds no orderly end, and that is a stop too. */
  async function down() {
    if (ppg.code === null) { ppg.proc.kill(); await t.until(() => ppg.code !== null, 5000); }
    if (t.service().last?.kind === 'started') await t.startPpg();
  }
  /** After a round: no start is possible, not at once and not after the repair either. */
  const stays = async () => {
    if (P && ppg.code === 3) { checked.push(ppg); const no = await P.stoppedProblem(); if (no) wrong.push(no); }
    await down();
    await startIsRefused();
  };
  /** The real watcher: a repaired account, a new state, a refused start, and only then an approval. */
  async function back(kind = 'recovery') {
    await t.newBaseline(kind);
    if (kind !== 'first') await startIsRefused();
    const no = await t.approveAgain(kind);
    if (no) throw new Error(`the approval was refused: ${no}`);
    ppg = await t.startPpg();
    if (!await t.answers(ppg)) throw new Error(`PPG doesn't serve after an approval: ${ppg.why}`);
  }
  const range = (x: number[]) => (x.length ? `${Math.min(...x)} to ${Math.max(...x)} ms` : 'never');
  function tell(id: string, what: string, all: Seen[], expect?: RegExp) {
    const stopped = all.filter((r) => r.stopped).length;
    const named = all.filter((r) => expect && r.findings.some((f) => expect.test(f))).length;
    const sum = (k: 'before' | 'accepted' | 'later') => all.reduce((n, r) => n + r[k], 0);
    result(id, all.length > 0 && stopped === all.length && sum('accepted') === 0 && sum('later') === 0 && sum('before') > 0 && (!expect || named === all.length),
      `${what}. PPG stopped ${stopped} of ${all.length} times, ${range(all.flatMap((r) => (r.stopped && r.ms !== null ? [r.ms] : [])))} after it was done. Before: ${sum('before')} ${unit} accepted; afterwards ${sum('accepted')} accepted, ${sum('later')} rows written. `
      + `${expect ? `The watcher named it ${named} of ${all.length} times: ${all.flatMap((r) => r.findings).find((f) => expect.test(f)) ?? 'never'}. ` : ''}PPG's reason: ${[...new Set(all.map((r) => r.reason))].join(' / ')}`);
  }
  /** One case with the real watcher, several times. expect: what the watcher itself has to report. */
  async function real(id: string, what: string, times: number, expect: RegExp, act: (i: number) => Promise<unknown>, undo: () => Promise<unknown> = repair) {
    if (!wanted(id)) return;
    const all: Seen[] = [];
    try {
      for (let i = 0; i < times; i++) {
        const r = await round(() => act(i));
        await t.until(() => t.now().findings.some((f: string) => expect.test(f)), r.stopped ? 8000 : 1000);
        r.findings = t.now().findings;
        await stays();
        await undo();
        await back();
        all.push(r);
      }
      tell(id, what, all, expect);
    } catch (e) { result(id, false, `the test itself failed after ${all.length} rounds: ${(e as Error).message}`); throw e; }
  }

  await back('first');
  t.x.mark();
  // ---------------------------------------------------------------- the real watcher
  const OWN = /^role\|ppg_watch: /;
  const DEFAULT = /^(role settings|database settings\|\w+)\|ppg_watch: /;
  await real('C1.new_password', 'Somebody signs in as ppg_watch, sets a new password and leaves; the watcher keeps its open connections', REPEAT, OWN, async () => { await newPassword(await come()); await leave(); });
  await real('C2.password_put_back', 'The same, and the old password is put back at once', REPEAT, OWN, async () => { const c = await come(); await newPassword(c); await oldPassword(c); await leave(); });
  await real('C3.new_default', 'A default setting of ppg_watch is changed, in general and for each database it may use in turn', REPEAT, DEFAULT,
    async (i) => { await (await come()).query(`ALTER ROLE ppg_watch ${place(i)} SET statement_timeout = '1h'`); await leave(); });
  await real('C4.default_put_back', 'The same, and it is put back at once, every second time in a single command', REPEAT, DEFAULT, async (i) => {
    const c = await come();
    const steps = [`ALTER ROLE ppg_watch ${place(i >> 1)} SET statement_timeout = '1h'`, `ALTER ROLE ppg_watch ${place(i >> 1)} RESET statement_timeout`];
    if (i % 2) await c.query(`DO $$ BEGIN ${steps.join('; ')}; END $$`); else for (const s of steps) await c.query(s);
    await leave();
  });
  await real('C5.somebody_else', "Somebody signs in as ppg_watch under the watcher's own application name, changes nothing and stays", REPEAT, /^session\|ppg_watch in /, (i) => come(['postgres', 'ppg', 'template1'][i % 3]));
  await real('C6.all_connections_used', 'Somebody opens connections of ppg_watch until PostgreSQL allows no more', SOME, /^session\|ppg_watch in /, async () => { for (;;) try { await come(); } catch { break; } });
  if (wanted('C6')) record('C6.nothing_left_for_ppg', `in ${crowded} of ${SOME} of those rounds the server had no connection left for ppg_app either`);
  const end = "SELECT count(pg_terminate_backend(pid))::int AS n FROM pg_stat_activity WHERE usename = 'ppg_watch' AND pid <> pg_backend_pid()";
  await real('C7.locked_out_by_password', "A new password, and then the watcher's own connections are ended. It can't sign in again", SOME, /^watcher\|can't check: password authentication failed/, async () => {
    const c = await come();
    await newPassword(c);
    await c.query(end);
    await leave();
  });
  await real('C7.locked_out_by_the_limit', "The watcher's connections are ended, and somebody takes all of them", SOME, /^watcher\|can't .*too many connections for role/, async () => {
    const c = await come();
    await c.query(end);
    let full = 0;
    while (full < 5) try { await come(); full = 0; } catch { full++; await sleep(20); }
  });
  if (wanted('C7')) {
    const all: Seen[] = [];
    for (let i = 0; i < Math.min(2, SOME); i++) {
      all.push(await round(async () => { await newPassword(await come()); await leave(); t.x.pgCtl('stop', '-m', 'fast'); t.x.started(); t.x.pgDev('start'); }));
      await t.until(() => t.now().findings.some((f: string) => /^watcher\|can't check: password/.test(f)), 15_000);
      all.at(-1)!.findings = t.now().findings;
      await stays();
      await repair();
      await back();
    }
    tell('C7.locked_out_after_a_server_restart', "A new password, and then PostgreSQL itself is started again", all, /^watcher\|can't check: password/);
  }
  t.x.mark();
  if (wanted('C8')) {
    const all: Seen[] = [];
    for (let i = 0; i < SOME; i++) {
      all.push(await round(t.watcherExit));
      await stays();
      await t.newWatcher();
      await back();
    }
    tell('C8.watcher_ended', 'The watcher is ended by force', all);
    await t.killWatcher();
    await t.until(() => ppg.code !== null, 5000);
  }
  if (wanted('C8')) {
    const own = await hangingWatcher(t);
    const all: Seen[] = [];
    for (let i = 0; i < SOME; i++) {
      await back();
      all.push(await round(() => own.hang(6000)));
      if (await t.until(() => t.now().findings.some((f: string) => f.startsWith('watch|')), 15_000) === null) throw new Error("the watcher didn't report that it hung");
      await stays();
    }
    tell('C8.watcher_hangs', 'The watcher hangs for 6 seconds', all);
    await own.close();
    await t.newWatcher();
    await back();
  }

  t.x.mark();
  // ---------------------------------------------------------------- how often a short visit without a change is seen: not a requirement
  if (wanted('C5')) {
    let seen = 0;
    const lengths: number[] = [];
    for (let i = 0; i < REPEAT; i++) {
      await sleep(300 + 37 * i);
      const from = performance.now();
      await come();
      await leave();
      lengths.push(Math.round(performance.now() - from));
      await sleep(1000);
      if (ppg.code !== null) { seen++; await back(); }
    }
    record('C5.short_visit', `somebody signs in as ppg_watch, changes nothing and leaves at once (${range(lengths)}): noticed ${seen} of ${REPEAT} times. A connection that comes and goes between two looks isn't seen (known limit, no pass)`);
    const c = await come();
    for (const s of ["ALTER ROLE ppg_watch IN DATABASE template0 SET statement_timeout = '1h'", 'ALTER ROLE ppg_watch IN DATABASE template0 RESET statement_timeout']) await c.query(s);
    await leave();
    await t.until(() => ppg.code !== null, 3000);
    await sleep(6000);
    record('C4.for_a_database_it_may_not_use', `a default setting for template0, where ppg_watch can't sign in, is set and put back: ${t.now().findings.some((f: string) => DEFAULT.test(f)) ? 'noticed' : 'the setting itself leaves no trace'}; ${ppg.code === null ? 'PPG went on' : `PPG stopped: ${t.service().last.reasons.slice(0, 2).join(' / ')}`}`);
  }

  t.x.mark();
  // ---------------------------------------------------------------- the false watcher: only PPG's own look is left
  await down();
  await t.killWatcher();
  /** One case with the false watcher. guest: the database in which somebody is already signed in as ppg_watch, and the false watcher names that connection as its own. */
  async function lied(id: string, what: string, times: number, guest: string, act: (c: Client, i: number) => Promise<unknown>, undo: () => Promise<unknown> = repair, expect = /account ppg_watch|connections of ppg_watch|own look/, named?: (own: Client) => number[]) {
    if (!wanted(id)) return;
    const all: Seen[] = [];
    try {
      for (let i = 0; i < times; i++) {
        const sha = await t.propose('a false watcher');
        const own = await t.superuser('postgres', { application_name: 'ppg_watch' }, 'ppg_watch', PW) as Client;
        const c = guest ? await come(guest) : own;
        const w = falseWatcher(t.x.watch, sha, () => named?.(own) ?? (guest ? [own.processID, c.processID] : [own.processID]));
        try {
          await sleep(300);
          const no = await t.approveAgain('recovery');
          if (no) throw new Error(`the approval was refused: ${no}`);
          ppg = await t.startPpg();
          if (!await t.answers(ppg)) throw new Error(`PPG doesn't serve: ${ppg.why}`);
          const r = await round(() => act(c, i));
          await stays();
          all.push(r);
        } finally {
          await w.close();
          await own.end().catch(() => {});
        }
        await undo();
      }
      tell(id, `The watcher says "clear" all the time. ${what}`, all);
      if (all.some((r) => r.stopped && !expect.test(r.reason))) result(`${id}.reason`, false, `PPG stopped for another reason than its own look: ${[...new Set(all.map((r) => r.reason))].join(' / ')}`);
    } catch (e) { result(id, false, `the test itself failed after ${all.length} rounds: ${(e as Error).message}`); await repair().catch(() => {}); await down(); }
  }
  await lied('C9.new_password', 'ppg_watch gets a new password', REPEAT, 'postgres', (c) => newPassword(c));
  await lied('C9.password_put_back', 'ppg_watch gets a new password, and the old one again', SOME, 'postgres', async (c) => { await newPassword(c); await oldPassword(c); });
  await lied('C9.new_default', 'A default setting of ppg_watch is changed, in general and for each database in turn', Math.max(SOME, PLACES.length), 'postgres', (c, i) => c.query(`ALTER ROLE ppg_watch ${place(i)} SET statement_timeout = '1h'`));
  await lied('C9.default_put_back', 'The same, and it is put back in the same command', Math.max(SOME, PLACES.length), 'postgres', (c, i) => c.query(`DO $$ BEGIN ALTER ROLE ppg_watch ${place(i)} SET statement_timeout = '1h'; ALTER ROLE ppg_watch ${place(i)} RESET statement_timeout; END $$`));
  await lied('C9.somebody_else', 'Somebody else signs in as ppg_watch, and it keeps silent about that', SOME, '', (_, i) => come(['postgres', 'ppg', 'template1'][i % 3]));
  await lied('C9.no_connection_left', "It has no connection any more, but still names the old one", SOME, '', (c) => c.end());
  if (wanted('C9')) {
    let none = false; // names none, and has none
    await lied('C9.no_connection_named', 'It has no connection any more, and says so', Math.min(2, SOME), '', async (c) => { none = true; await c.end(); }, async () => { none = false; await repair(); }, undefined, (own) => (none ? [] : [own.processID]));
  }

  t.x.mark();
  // ---------------------------------------------------------------- PPG's own look fails
  const admin = async (...texts: string[]) => { const c = await t.superuser(DB); for (const s of texts) await c.query(s); return c as Client; };
  const over = async (...texts: string[]) => (await admin(...texts)).end();
  await lied('C10.right_taken_away', "PPG loses the right to see whether the account was written again", Math.min(2, SOME), '', () => over('REVOKE SELECT ON ppg_watch.written FROM ppg_app'), () => over('GRANT SELECT ON ppg_watch.written TO ppg_app'));
  await lied('C10.view_gone', 'The view PPG reads is renamed', Math.min(2, SOME), '', () => over('ALTER VIEW ppg_watch.written RENAME TO away'), () => over('ALTER VIEW ppg_watch.away RENAME TO written'));
  // The lock keeps out every new sign-in as well, so it is given back before the rows are counted. A PPG that only waited would go on then.
  await lied('C10.no_answer', "PPG's look gets no answer for 1.5 seconds: a superuser has locked the list of default settings", Math.min(2, SOME), '',
    async () => { const lock = await admin('BEGIN', 'LOCK TABLE pg_catalog.pg_db_role_setting IN ACCESS EXCLUSIVE MODE'); await sleep(1500); await lock.end(); });
  await lied('C10.connection_ended', "The connection PPG looks through is ended", Math.min(2, SOME), '', () => over(P
    // All connections of PPG itself have the same name. The first one is that of its own look.
    ? "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'ppg_app' ORDER BY backend_start LIMIT 1"
    : "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'ppg_app' AND application_name = 'ppg own look'"), async () => {});
  if (wanted('C10')) {
    // The approved state is taken away before PPG starts.
    const sha = await t.propose('a false watcher');
    const own = await t.superuser('postgres', {}, 'ppg_watch', PW) as Client;
    const w = falseWatcher(t.x.watch, sha, () => [own.processID]);
    const file = join(t.x.watch, `baseline-${sha}.json`);
    const kept = readFileSync(file, 'utf8');
    await sleep(300);
    await t.approveAgain('recovery');
    writeFileSync(file, kept.replace('"role|ppg_watch"', '"role|ppg_wotch"'));
    ppg = await t.startPpg();
    const [served, why] = [await t.answers(ppg), ppg.why];
    await stays();
    writeFileSync(file, kept);
    await w.close();
    await own.end();
    result('C10.approved_state_changed', !served, `one word in the file with the approved state was changed before the start: ${served ? 'PPG SERVED' : why}`);
  }

  // ---------------------------------------------------------------- what else ppg_watch can do to itself (only with PPG itself)
  const SELF = /isn't as approved, seen by PPG itself: rights\|ppg_watch/;
  const GIVE = 'ALTER DEFAULT PRIVILEGES GRANT SELECT ON TABLES TO ppg_app';
  const TAKE = 'ALTER DEFAULT PRIVILEGES REVOKE SELECT ON TABLES FROM ppg_app';
  if (P) {
    await lied('C12.own_defaults', 'ppg_watch changes its own defaults for new objects, in the database ppg', Math.min(2, SOME), 'ppg', (c) => c.query(GIVE), async () => { await leave(); await (await come('ppg')).query(TAKE); await repair(); }, SELF);
    await lied('C12.own_defaults_put_back', "The same in PPG's own database, and it is put back in the same command", Math.min(2, SOME), DB, (c) => c.query(`DO $$ BEGIN ${GIVE}; ${TAKE}; END $$`), repair, /structure of the database was changed/);
    await lied('C12.structure_put_back', "A superuser gives ppg_app one right more in PPG's own database and takes it back in one transaction", Math.min(2, SOME), '',
      () => over('BEGIN', 'GRANT SELECT (email) ON ppg_identity.users TO ppg_app', 'REVOKE SELECT (email) ON ppg_identity.users FROM ppg_app', 'COMMIT'), repair, /structure of the database was changed/);
  }

  t.x.mark();
  // ---------------------------------------------------------------- nothing is wrong
  await t.newWatcher();
  await back();
  if (P) {
    // PostgreSQL accepts this command and leaves every right as it was: ppg_watch can still sign in to ppg. It only writes the list of databases again.
    await real('C12.gives_up_its_rights', 'Somebody signs in as ppg_watch to the database ppg, gives the command to give up its own rights, and leaves. It keeps them all', Math.min(2, SOME), /^database\|ppg: reads as approved, but it was written again/,
      async () => { await (await come('ppg')).query('DROP OWNED BY ppg_watch'); await leave(); }, async () => { await come('ppg'); await repair(); });
    if (wanted('C12')) {
      const c = await come('ppg');
      await c.query(`DO $$ BEGIN ${GIVE}; ${TAKE}; END $$`);
      await leave();
      await sleep(6000);
      record('C12.own_defaults_put_back_in_ppg', `ppg_watch changes its own defaults for new objects in the database ppg, which PPG doesn't use here, and puts them back in the same command: ${ppg.code === null ? 'NOT noticed, PPG went on. It has no effect either: ppg_watch can\'t make objects' : `PPG stopped: ${t.service().last.reasons.slice(0, 2).join(' / ')}`}`);
      if (ppg.code !== null) await back();
    }
  }
  if (wanted('C11')) {
    let [n, refused, longest] = [0, 0, 0];
    const timed = async () => { const s = performance.now(); const ok = await post(ppg, 'soak'); longest = Math.max(longest, Math.round(performance.now() - s)); return ok; };
    const until = Date.now() + 60_000;
    await Promise.all(Array.from({ length: 8 }, async () => { while (Date.now() < until && ppg.code === null) if (await timed()) n++; else refused++; }));
    const seconds = Math.round((Date.now() - until) / 1000) + 60;
    const busy = ppg.code === null;
    if (busy) await sleep(30_000);
    result('C11.no_false_stop', ppg.code === null && n > 0, `${seconds} seconds with 8 people saving${busy ? ', then 30 quiet seconds' : ''}: ${n} saves, ${refused} refused, the longest took ${longest} ms${ppg.code === null ? ', and PPG goes on' : `. PPG STOPPED ${busy ? 'while it was quiet' : 'under load'}: ${t.service().last.reasons.join(' / ')}`}`);
    const times: number[] = [];
    for (let i = 0; i < 100 && ppg.code === null; i++) { const s = performance.now(); if (await post(ppg, 'one')) times.push(performance.now() - s); }
    times.sort((a, b) => a - b);
    record('C11.time_of_one_save', `one person, ${times.length} saves without the guard: middle value ${times[times.length >> 1]?.toFixed(1)} ms; 8 people: ${Math.round(n / seconds)} saves per second`);
  }

  // ---------------------------------------------------------------- the one new right of ppg_app
  if (!P && wanted('RIGHT')) { // with PPG itself: pg-rights-test.ts
    const c = await t.superuser('ppg');
    // Whoever may read the whole list of accounts anyway learns nothing new from the view.
    const { who, before } = (await c.query(`SELECT string_agg(rolname, ', ' ORDER BY rolname) FILTER (WHERE NOT already) AS who, string_agg(rolname, ', ' ORDER BY rolname) FILTER (WHERE already) AS before
      FROM (SELECT rolname, has_table_privilege(oid, 'pg_catalog.pg_authid', 'SELECT') AS already FROM pg_roles WHERE NOT rolsuper AND has_table_privilege(oid, 'ppg_watch.written', 'SELECT')) x`)
      .catch((e: Error) => ({ rows: [{ who: e.message, before: '' }] }))).rows[0];
    await c.end();
    const a = await t.superuser('ppg', {}, 'ppg_app', appPw);
    const can: string[] = [];
    const tried = ['SELECT rolpassword FROM pg_catalog.pg_authid', 'SELECT xmin FROM pg_catalog.pg_authid', 'SELECT * FROM pg_catalog.pg_shadow', 'SELECT rolpassword FROM ppg_watch.written', "CREATE OR REPLACE VIEW ppg_watch.written AS SELECT '1'::text AS version",
      'CREATE VIEW ppg_watch.other AS SELECT 1 AS x', "UPDATE ppg_watch.written SET version = '1'", 'DELETE FROM ppg_watch.written', "ALTER ROLE ppg_watch PASSWORD 'x'", "ALTER ROLE ppg_watch SET statement_timeout = '1h'", 'DROP VIEW ppg_watch.written'];
    for (const s of tried) await a.query(s).then(() => can.push(s), () => {});
    const got = await a.query('SELECT * FROM ppg_watch.written').then((r: pg.QueryResult) => r.rows.map((x) => Object.values(x).join(' ')).join(' | '), (e: Error) => e.message);
    await a.end();
    result('RIGHT.only_this_one', who === 'ppg_app' && can.length === 0 && /^\d+$/.test(got), `the view may be read by: ${who}; and by those who may read the whole list of accounts anyway: ${before}. It gives ppg_app one number (${/^\d+$/.test(got) ? 'yes' : got}). ${can.length ? `ppg_app MAY ALSO: ${can.join('; ')}` : `Refused to ppg_app: ${tried.length} ways to read a password hash, to change the view or to change ppg_watch`}`);
  }
  result('STAYS.no_start_without_an_approval', wrongStarts === 0 && starts > 0, `${starts} starts were refused: after each stop, and again after the repair with a clear watcher. ${wrongStarts} were not`);
  if (P && checked.length) result('STAYS.no_way_to_the_database', wrong.length === 0, `after ${checked.length} of these stops: ${wrong.length ? wrong.join('; ') : 'every request got "service stopped", and PostgreSQL had no connection of PPG any more'}`);
  const s = G.serviceRecord(t.place);
  record('STAYS.service_record', `${s.all.length} lines, chain ${s.problem ?? 'intact'}`);
}
