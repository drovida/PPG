// Tests of two questions the Product Owner asked before Decision 1:
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --failsafe    is anything accepted or saved while nobody looks?
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --door        can a superuser get past the closed door?
//
// PPG is played by the stand-in of pg-gate.ts. These tests prove nothing about PPG itself. Synthetic data only.
import { spawn, spawnSync } from 'node:child_process';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { readFileSync, renameSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import * as G from './pg-gate.ts';
import * as L from './pg-lifecycle.ts';
import type { Tools } from './pg-optionb-test.ts';
import * as W from './pg-watch.ts';

/**
 * People who save without a pause, in a table that exists only here, with PostgreSQL's own time of every COMMIT (when it enters its
 * last step, before the disk). Then the proposed guard is put on every table PPG may write; bare: and one more table hasn't got it.
 * A round called "end:<seconds>:..." has a COMMIT that takes that long.
 */
export async function people(t: Tools, seed: (c: pg.Client) => Promise<void> = async () => {}, bare = true) {
  const { result } = t.x;
  await t.sql('ALTER SYSTEM SET track_commit_timestamp = on');
  const c = await t.superuser('ppg');
  for (const s of ['CREATE SCHEMA probe', 'CREATE TABLE probe.rows (n bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, round text, at timestamptz DEFAULT clock_timestamp())',
    'CREATE TABLE probe.unguarded (LIKE probe.rows INCLUDING ALL)', 'GRANT USAGE ON SCHEMA probe TO ppg_app', 'GRANT SELECT, INSERT, UPDATE, DELETE ON probe.rows TO ppg_app',
    "CREATE FUNCTION probe.slow_end() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM pg_sleep(split_part(NEW.round, ':', 2)::float8); RETURN NULL; END $$",
    ...['rows', 'unguarded'].map((x) => `CREATE CONSTRAINT TRIGGER slow_end AFTER INSERT ON probe.${x} DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW.round LIKE 'end:%') EXECUTE FUNCTION probe.slow_end()`)]) await c.query(s);
  await seed(c);
  const guard = L.psql(L.pgEnv(join(t.x.root, 'secrets'), t.x.port), ['-d', 'ppg', '-f', join(L.INSTALL, 'save_guard.sql')]);
  if (guard.status !== 0) throw new Error(`save_guard.sql: ${L.lastLine(guard.stderr)}`);
  if (bare) await c.query('GRANT SELECT, INSERT ON probe.unguarded TO ppg_app'); // after the guard was put on, as a forgotten table would be
  await c.end();
  t.x.pgCtl('stop', '-m', 'fast');
  t.x.started();
  t.x.pgDev('start');
  const appPw: string = readFileSync(join(t.x.root, 'secrets', 'app.pw'), 'utf8').trim();

  const post = async (ppg: { port: number }, query: string) => {
    try { return (await fetch(`http://127.0.0.1:${ppg.port}/write?${query}`, { method: 'POST', signal: AbortSignal.timeout(6000) })).status === 200; } catch { return false; }
  };
  /** What PostgreSQL holds of one round: rows written after a moment, and the last COMMIT. */
  const saved = async (round: string, moment: number, table = 'probe.rows') => {
    const a = await t.superuser('ppg', {}, 'ppg_app', appPw);
    const r = (await a.query(`SELECT count(*)::int AS rows, count(*) FILTER (WHERE at > to_timestamp($2))::int AS later,
      (extract(epoch FROM max(pg_xact_commit_timestamp(xmin))) * 1000)::float8 AS last FROM ${table} WHERE round = $1`, [round, (moment + 1) / 1000])).rows[0];
    await a.end();
    return { rows: r.rows as number, later: r.later as number, last: r.last === null ? null : Math.round(r.last - moment) };
  };
  /** 8 people save without a pause; then something happens. lose() gives the moment from which it certainly had happened. */
  async function round(ppg: any, name: string, lose: () => Promise<number>) {
    const tries: { from: number; ok: boolean }[] = [];
    let on = true;
    const all = Array.from({ length: 8 }, async () => {
      while (on) { const from = Date.now(); const ok = await post(ppg, `round=${name}`); tries.push({ from, ok }); if (!ok) await sleep(5); }
    });
    await sleep(700);
    const moment = await lose();
    await t.until(() => ppg.code !== null, 12_000);
    const ended = Date.parse(t.service().last?.at) - moment;
    await sleep(200);
    on = false;
    await Promise.all(all);
    return { name, moment, before: tries.filter((x) => x.ok && x.from <= moment).length, tried: tries.filter((x) => x.from > moment).length, accepted: tries.filter((x) => x.ok && x.from > moment).length,
      ended, stopped: ppg.code === 3, reason: t.service().last?.reasons?.[0] };
  }
  /** One result for several rounds. PostgreSQL must be running. */
  async function report(id: string, what: string, all: Awaited<ReturnType<typeof round>>[]) {
    const rows: Awaited<ReturnType<typeof saved>>[] = [];
    for (const r of all) rows.push(await saved(r.name, r.moment));
    const sum = (k: 'before' | 'tried' | 'accepted') => all.reduce((n, r) => n + r[k], 0);
    const range = (x: number[]) => (Math.min(...x) === Math.max(...x) ? `${x[0]} ms` : `${Math.min(...x)} to ${Math.max(...x)} ms`);
    const later = rows.reduce((n, r) => n + r.later, 0);
    result(id, all.every((r) => r.stopped && r.accepted === 0 && r.before > 0) && later === 0, `${what}, ${all.length} times. Before: ${sum('before')} saves accepted. Afterwards: ${sum('tried')} tries, ${sum('accepted')} accepted, `
      + `${later} rows written. The last COMMIT came ${range(rows.map((r) => r.last ?? 0))} and the stop ${range(all.map((r) => r.ended))} after that moment: ${[...new Set(all.map((r) => r.reason))].join(' / ')}`);
  }
  return { post, saved, round, report, appPw };
}
type Round = Awaited<ReturnType<Awaited<ReturnType<typeof people>>['round']>>;

/**
 * A watcher that hangs when it is told to. It is a process of its own: with a thread of this one, a program started here
 * could wait for ever, because the watcher's folder helper, started at the same moment, held on to its output.
 */
export async function hangingWatcher(t: Tools, every = 5000) {
  const p = spawn(process.execPath, ['--input-type=module', '-e', `
    const W = await import(${JSON.stringify(pathToFileURL(join(import.meta.dirname, 'pg-watch.ts')).href)});
    process.once('message', (options) => {
      W.startWatcher(options).run(${every}, 250, () => {});
      process.on('message', (ms) => process.send('hangs', () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)));
    });
    process.send('ready');`], { windowsHide: true, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
  const said = () => new Promise((done) => p.once('message', done));
  const gone = new Promise((done) => p.once('exit', done));
  await said();
  p.send(t.x.options);
  /** Gives the moment from which it certainly hangs. */
  const hang = async (ms: number) => { p.send(ms); await said(); await sleep(5); return Date.now(); };
  return { hang, close: async () => { p.kill(); await gone; } };
}

export async function failsafe(t: Tools) {
  const { result, record } = t.x;
  const { post, saved, round, report } = await people(t);
  let ppg = await t.recover('first');
  const REPEAT = 10;
  {
    const all: Round[] = [];
    for (let i = 0; i < REPEAT; i++) {
      all.push(await round(ppg, `killed${i}`, t.watcherExit));
      await t.newWatcher();
      ppg = await t.recover();
    }
    await report('FS.watcher_killed', 'The watcher is ended by force while 8 people save', all);
  }
  for (const [id, query, what] of [['work_under_way', 'hold=1500', "work that had begun half a second before the watcher's end and goes on for another second"],
    ['one_long_statement', 'slow=1.5', 'a single database command that was still running when the watcher ended']]) {
    let n = 0;
    for (let i = 0; i < 5; i++) {
      const work = post(ppg, `round=${id}${i}&${query}`);
      await sleep(500);
      const moment = await t.watcherExit();
      const ok = await work;
      await t.until(() => ppg.code !== null, 12_000);
      await sleep(2000); // PostgreSQL may still be at it
      if (ok || (await saved(`${id}${i}`, moment)).rows > 0) n++;
      await t.newWatcher();
      ppg = await t.recover();
    }
    result(`FS.${id}`, n === 0, `${what}, 5 times: ${n} saved or confirmed`);
  }
  await t.killWatcher();
  await t.until(() => ppg.code !== null, 12_000);
  {
    const own = await hangingWatcher(t);
    const all: Round[] = [];
    for (let i = 0; i < 5; i++) {
      ppg = await t.recover();
      all.push(await round(ppg, `hung${i}`, () => own.hang(8000)));
      // Reviewed only when the watcher is back and has reported it. A baseline approved while it hangs never becomes clear.
      if (await t.until(() => t.now().findings.some((f: string) => f.startsWith('watch|')), 15_000) === null) throw new Error("the watcher didn't report that it hung");
    }
    await report('FS.watcher_hangs', 'The watcher hangs for 8 seconds while 8 people save', all);
    await own.close();
  }
  await t.newWatcher();
  {
    const all: Round[] = [];
    for (let i = 0; i < REPEAT; i++) {
      ppg = await t.recover();
      let c: any;
      all.push(await round(ppg, `super${i}`, async () => { c = await t.superuser('postgres'); return Date.now(); }));
      await c.end();
    }
    await report('FS.superuser_while_saving', 'A superuser signs in while 8 people save', all);
  }
  ppg = await t.recover();
  {
    const all = [await round(ppg, 'server', async () => { t.x.pgCtl('stop', '-m', 'fast'); return Date.now(); })];
    t.x.started();
    t.x.pgDev('start');
    await report('FS.database_stopped', 'PostgreSQL is stopped while 8 people save', all);
  }
  ppg = await t.recover();
  {
    const times: number[] = [];
    for (let i = 0; i < 200; i++) { const s = performance.now(); if (await post(ppg, 'round=one')) times.push(performance.now() - s); }
    times.sort((a, b) => a - b);
    let [n, refused] = [0, 0];
    const until = Date.now() + 60_000;
    await Promise.all(Array.from({ length: 8 }, async () => { while (Date.now() < until && ppg.code === null) if (await post(ppg, 'round=soak')) n++; else refused++; }));
    result('FS.no_false_stop_under_load', ppg.code === null && times.length === 200, `60 seconds with 8 people saving without a pause: ${n} saves, ${refused} refused${ppg.code === null ? ', and PPG goes on' : `. PPG STOPPED: ${t.service().last?.reasons?.[0]}`}`);
    record('FS.time_of_one_save', `one person, 200 saves: middle value ${times[100]?.toFixed(1)} ms, 19 of 20 within ${times[190]?.toFixed(1)} ms; 8 people: ${Math.round(n / 60)} saves per second`);
  }
}

export async function door(t: Tools) {
  const { result, record } = t.x;
  const [hba, data]: string[] = [t.x.hba, t.x.dataDir];
  const { round, report, appPw } = await people(t);
  const open = readFileSync(hba, 'utf8');
  const shut = G.closedRules(open);
  const rules = async (text: string) => { writeFileSync(hba, text); await t.reload(); };
  const found = (re: RegExp, ms = 20_000) => t.until(() => t.now().findings.some((f: string) => re.test(f)), ms);
  const finding = (re: RegExp) => t.now().findings.find((f: string) => re.test(f));
  const pw = randomBytes(18).toString('base64url');
  await t.sql("SET log_statement = 'none'", `CREATE ROLE other_admin LOGIN SUPERUSER PASSWORD '${L.scram(pw)}'`, `CREATE ROLE climber LOGIN PASSWORD '${L.scram(pw)}'`, 'GRANT postgres TO climber',
    `ALTER ROLE ppg_backup PASSWORD '${L.scram(pw)}'`, 'ALTER ROLE ppg_watch CONNECTION LIMIT 10'); // as approved, nobody but the watcher could sign in with that account (C13 in pg-self-test.ts)
  const enter = async (host: string, user: string, password: string, extra: object) => {
    const c = new pg.Client({ host, port: t.x.port, user, password, connectionTimeoutMillis: 10_000, ...extra } as pg.ClientConfig);
    c.on('error', () => {});
    const code: string = await c.connect().then(() => 'SIGNED IN', (e) => e.code ?? e.message);
    await c.end().catch(() => {});
    return code;
  };

  // ---------------------------------------------------------------- PPG can't even begin with an open door
  await t.propose('the door is open');
  const seen = await found(/^door\|the connection rules/);
  await sleep(6000);
  result('DR.open_door_is_never_clear', seen !== null && t.status().clear === false && G.approve(t.place, t.approval('first')) !== null && (await t.startPpg()).code === 4,
    `a state with an open door can't be used, although it was approved: ${finding(/^door/)}`);
  const left = await t.superuser('postgres');
  writeFileSync(hba, shut); // and the server isn't told
  const told = await enter('127.0.0.1', 'postgres', t.x.superPw, { database: 'ppg' });
  result('DR.rules_count_at_once', told === '28000', `the rules file was closed, and the server was not told to read it again: postgres with the right password gets ${told}`);
  await t.propose('closed, but somebody is still inside');
  await found(/^session\|/);
  await sleep(6000);
  result('DR.session_left_open', t.status().clear === false && G.approve(t.place, t.approval('first')) !== null, `a superuser who came in before the door was closed: ${finding(/^session/)}`);
  await left.end();
  let ppg = await t.recover('first');

  // ---------------------------------------------------------------- ways in, with the right passwords, while PPG serves
  const lan = Object.values(networkInterfaces()).flat().find((a) => a && a.family === 'IPv4' && !a.internal)?.address;
  const accounts: [string, string][] = [['postgres', t.x.superPw], ['other_admin', pw], ['climber', pw]];
  const targets: object[] = [...['ppg', 'postgres', 'template1', 'template0'].map((database) => ({ database })), { database: 'ppg', replication: 'database' }, { database: 'ppg', replication: 'true' }, { database: 'ppg', ssl: { rejectUnauthorized: false } },
    { database: 'ppg', application_name: 'ppg_watch' }];
  const ways = accounts.flatMap(([user, password]) => [...['127.0.0.1', '::1', 'localhost'].flatMap((host) => targets.map((extra) => [host, user, password, extra] as const)),
    ...(lan ? [[lan, user, password, targets[0]] as const] : [])]);
  const codes = new Map<string, number>();
  const count = (code: string) => codes.set(code, (codes.get(code) ?? 0) + 1);
  for (const w of ways) count(await enter(...w));
  const once = [...codes].map(([k, n]) => `${n} x ${k}`).join(', ');
  result('DR.every_way_in', !codes.has('SIGNED IN') && codes.size > 0 && await t.answers(ppg), `${ways.length} ways: postgres, another superuser and a member of postgres; over 127.0.0.1, ::1, localhost${lan ? " and this PC's network address" : ''}; `
    + `into 4 databases, as 2 kinds of replication, encrypted, and under the watcher's name. ${once}. PPG goes on serving`);
  codes.clear();
  const until = Date.now() + 30_000;
  let next = 0;
  let served = 0;
  await Promise.all([...[1, 2, 3, 4].map(async () => { while (Date.now() < until) count(await enter(...ways[next++ % ways.length])); }),
    (async () => { while (Date.now() < until) { if (await t.answers(ppg)) served++; await sleep(200); } })()]);
  const total = [...codes.values()].reduce((a, b) => a + b, 0);
  result('DR.many_attempts', !codes.has('SIGNED IN') && ppg.code === null, `30 seconds of attempts, 4 at a time: ${total} attempts, ${codes.get('SIGNED IN') ?? 0} signed in (${[...codes].map(([k, n]) => `${n} x ${k}`).join(', ')}). PPG answered ${served} requests in that time and ${ppg.code === null ? 'goes on' : `STOPPED: ${t.service().last?.reasons?.[0]}`}`);
  if (ppg.code !== null) ppg = await t.recover();

  // ---------------------------------------------------------------- PPG's own accounts, from inside
  const tricks = ['SET ROLE postgres', 'SET SESSION AUTHORIZATION postgres', 'ALTER ROLE CURRENT_USER SUPERUSER', 'CREATE ROLE x LOGIN SUPERUSER', 'GRANT postgres TO CURRENT_USER', "ALTER SYSTEM SET hba_file = 'x'", 'SELECT pg_reload_conf()',
    "SELECT pg_read_file('pg_hba.conf')", "COPY (SELECT 1) TO PROGRAM 'cmd /c exit'", "COPY (SELECT 1) TO 'x.conf'", 'CREATE EXTENSION dblink', 'UPDATE pg_catalog.pg_authid SET rolsuper = true', "SELECT lo_export(1, 'x')",
    "CREATE FUNCTION pg_temp.f() RETURNS int LANGUAGE c AS 'x', 'y'", "SELECT set_config('session_authorization', 'postgres', false)", "SELECT pg_terminate_backend(pid) FROM ppg_watch.sessions() WHERE account = 'ppg_app'"];
  const worked: string[] = [];
  for (const [user, password, db] of [['ppg_app', appPw, 'ppg'], ['ppg_backup', pw, 'ppg'], ['ppg_watch', t.x.options.password, 'postgres']]) {
    if (user === 'ppg_watch') {
      await sleep(1000);
      result('DR.from_inside', worked.length === 0 && ppg.code === null, worked.length ? `WORKED: ${worked.join('; ')}` : `ppg_app and ppg_backup each tried ${tricks.length + 2} ways to become a superuser, to change the rules or to end PPG's connections: all refused. PPG goes on`);
      if (ppg.code !== null) ppg = await t.recover();
    }
    await t.answers(ppg); // so that a connection of ppg_app is there to be ended
    const c = await t.superuser(db, {}, user, password);
    for (const trick of tricks) await c.query(trick).then(() => worked.push(`${user}: ${trick}`), () => {});
    if ((await c.query("SELECT current_setting('is_superuser') AS s")).rows[0].s !== 'off') worked.push(`${user} is a superuser now`);
    await c.end();
    for (const options of ['-c role=postgres', '-c session_authorization=postgres']) if (await enter('127.0.0.1', user, password, { database: db, options }) === 'SIGNED IN') worked.push(`${user} with ${options}`);
  }
  await t.until(() => ppg.code !== null, 3000);
  result('DR.from_inside_as_ppg_watch', worked.length === 0, worked.length ? `WORKED: ${worked.join('; ')}` : `ppg_watch tried the same ${tricks.length + 2} ways: all refused`);
  // Somebody else who stays as ppg_watch stops PPG (C5 in pg-self-test.ts). A visit this short can fall between two looks: a limit, no pass.
  record('DR.short_visit_as_ppg_watch', `these visits took a few hundredths of a second each: ${ppg.code === null ? 'NOT noticed, PPG went on' : `noticed, PPG stopped: ${t.service().last.reasons.slice(0, 2).join(' / ')}`}`);
  if (ppg.code !== null) ppg = await t.recover();

  // ---------------------------------------------------------------- past the running server
  const exe = join(L.BIN, 'postgres.exe');
  const start = (args: string[], input = '') => { const r = spawnSync(exe, args, { input, encoding: 'utf8', windowsHide: true, timeout: 30_000 }); return { code: r.status, text: `${r.stderr}` }; };
  const second = [start(['--single', '-D', data, 'ppg']), start(['-D', data, '-p', '55439'])];
  result('DR.past_the_running_server', second.every((r) => r.code !== 0 && r.code !== null && /lock file/.test(r.text)) && ppg.code === null,
    `the database program started directly on the same data, by itself and as a second server: ${second.map((r) => (/lock file/.test(r.text) ? 'refused (the data is in use)' : r.text.slice(0, 120))).join(', ')}`);

  // ---------------------------------------------------------------- weakening the rule while PPG serves and 8 people save
  let came = 0;
  /** Signs in as postgres and leaves, as fast as possible. On Windows the server needn't be told about new rules. */
  const inAndOut = async () => { for (let i = 0; i < 20; i++) if (await enter('127.0.0.1', 'postgres', t.x.superPw, { database: 'ppg' }) === 'SIGNED IN') { came++; return; } };
  const file = (f: string) => join(data, f);
  const add = (f: string, line: string) => async () => { writeFileSync(file(f), `${line}\n${readFileSync(file(f), 'utf8')}`); return Date.now(); };
  const kept = new Map(['pg_hba.conf', 'pg_ident.conf', 'postgresql.conf', 'postgresql.auto.conf'].map((f) => [f, readFileSync(file(f))]));
  writeFileSync(file('other_hba.conf'), open);
  const elsewhere = file('other_hba.conf').replaceAll('\\', '/'); // PostgreSQL takes a short name from the folder it is started in
  const weaken: [string, string, () => Promise<number>][] = [
    ['line_added', 'A line for postgres is added, and a superuser signs in at once', async () => { const m = await add('pg_hba.conf', 'host all postgres 127.0.0.1/32 scram-sha-256')(); await inAndOut(); return m; }],
    ['include', 'A line that includes another rules file is added', add('pg_hba.conf', 'include other_hba.conf')],
    ['trust', 'A line that lets everybody in without a password is added', add('pg_hba.conf', 'host all all 127.0.0.1/32 trust')],
    ['name_map', 'The file that maps outside names to accounts is changed', add('pg_ident.conf', 'm somebody postgres')],
    ['settings', 'The settings name another rules file', add('postgresql.conf', `hba_file = '${elsewhere}'`)],
    ['settings_auto', 'The settings written by ALTER SYSTEM name another rules file', add('postgresql.auto.conf', `hba_file = '${elsewhere}'`)],
    ['removed', 'The rules file is taken away', async () => { renameSync(hba, file('pg_hba.gone')); return Date.now(); }],
    ['in_and_out', 'Rules opened, a superuser signs in and leaves, rules put back', async () => { writeFileSync(hba, open); const m = Date.now(); await inAndOut(); writeFileSync(hba, shut); t.x.pgCtl('reload'); return m; }],
    ['swapped', 'The same, with the original file moved away and back', async () => { renameSync(hba, file('pg_hba.kept')); writeFileSync(hba, open); const m = Date.now(); await inAndOut(); renameSync(file('pg_hba.kept'), hba); t.x.pgCtl('reload'); return m; }],
  ];
  for (const [name, what, change] of weaken) {
    const r = await round(ppg, `weak_${name}`, change);
    for (const [f, text] of kept) writeFileSync(file(f), text);
    await t.reload();
    await report(`DR.weaken.${name}`, what, [r]);
    ppg = await t.recover();
  }
  record('DR.weaken.superuser_was_inside', `in ${came} of the 3 rounds in which postgres tried, the superuser really came in: the door doesn't keep out somebody who may change the files. What counts is that PPG saved nothing more`);
  {
    // Somebody also puts the file's time back. Whole seconds, so that exactly the same time can be set again.
    const time = Math.floor(Date.now() / 1000) - 60;
    let [noticed, same] = [0, true];
    for (let i = 0; i < 5; i++) {
      await t.end(ppg);
      utimesSync(hba, time, time);
      await t.newBaseline('with this time');
      G.approve(t.place, t.approval(t.service().last.kind === 'closed' ? 'window' : 'recovery'));
      ppg = await t.startPpg();
      const before = statSync(hba, { bigint: true });
      writeFileSync(hba, open);
      writeFileSync(hba, shut);
      utimesSync(hba, time, time);
      const after = statSync(hba, { bigint: true });
      same &&= before.mtimeNs === after.mtimeNs && before.ino === after.ino && before.size === after.size;
      const next = await t.answers(ppg);
      await t.until(() => ppg.code !== null, 5000);
      // The watcher may read the file while it is being written, and report that first.
      if (!next && ppg.code === 3 && await found(/^file\|pg_hba\.conf: reads as approved/, 3000) !== null) noticed++;
      ppg = await t.recover();
    }
    result('DR.put_back_with_the_old_time', noticed === 5 && same, `rules opened and put back at once, with the same content, size, file number and time as before: noticed ${noticed} of 5, and the next request was refused`);
  }
  {
    const r = await round(ppg, 'other_file', async () => {
      t.x.pgCtl('stop', '-m', 'fast');
      const m = Date.now();
      t.x.started();
      t.x.pgCtl('start', '-l', t.x.options.log, '-o', `-c hba_file=${elsewhere}`);
      return m;
    });
    await report('DR.other_rules_at_start', 'PostgreSQL is started again with another rules file, and no watched file changes', [r]);
    const inside = await enter('127.0.0.1', 'postgres', t.x.superPw, { database: 'ppg' });
    const no = await t.propose('with another rules file').then(() => null, (e: Error) => e.message);
    const knocked = await found(/^door\|the running server/, 30_000);
    result('DR.other_rules_cannot_be_approved', inside === 'SIGNED IN' && knocked !== null && /hba_file/.test(no ?? '') && (await t.startPpg()).code === 4, `the superuser gets in, PPG stays stopped, and no new state can be made: ${no?.slice(0, 200)}. `
      + `The watcher also asks the server itself: ${finding(/^door\|the running/)}`);
    t.x.pgCtl('stop', '-m', 'fast');
    const alone = start(['--single', '-D', data, 'ppg'], "COMMENT ON ROLE ppg_app IS 'changed without a server'\n");
    t.x.started();
    t.x.pgDev('start');
    const ms = await found(/^comment\|pg_authid/, 30_000);
    result('DR.changed_without_a_server', alone.code === 0 && ms !== null && (await t.startPpg()).code === 4, `server off, the database program changes something by itself, server on: PPG stays stopped, and the watcher reports ${finding(/^comment/)}`);
  }
  ppg = await t.recover();

  // ---------------------------------------------------------------- planned maintenance: what has to be true before PPG comes back
  await t.end(ppg);
  await t.openWindow();
  await t.until(() => t.now().window, 3000);
  await rules(open);
  const m = await t.superuser('postgres', { application_name: t.badge });
  await m.query("COMMENT ON ROLE ppg_app IS 'planned'");
  const early: string[] = [];
  const tried: string[] = [];
  /** The Product Owner approves the state and signs, although something isn't finished yet. */
  const tooEarly = async (what: string) => {
    await t.propose(what);
    await sleep(7000);
    const no = G.approve(t.place, t.approval('window'));
    if (t.status().clear !== false || no === null || (await t.startPpg()).code !== 4) early.push(what);
    tried.push(what);
  };
  await tooEarly('window, door and superuser still there');
  await m.end();
  await tooEarly('superuser gone, window and door still open');
  t.closeWindow();
  await tooEarly('only the door still open');
  await t.openWindow();
  await rules(shut);
  await tooEarly('only the window still open');
  t.closeWindow();
  await t.newBaseline('all finished');
  const unsigned = await t.startPpg();
  const other = generateKeyPairSync('ed25519', { publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase: t.x.passphrase } });
  const forged = G.approve(t.place, t.approval('window', {}, other));
  const still = t.service().last?.kind;
  const right = G.approve(t.place, t.approval('window'));
  ppg = await t.startPpg();
  result('DR.planned_maintenance', early.length === 0 && unsigned.code === 4 && forged !== null && still === 'closed' && right === null && await t.answers(ppg), early.length ? `accepted too early: ${early.join('; ')}`
    : `an approval and a start were refused each time: ${tried.join('; ')}. Also refused: all finished but nothing signed (${unsigned.why}); signed with another key. With the right approval: ${right ?? 'PPG serves'}`);

  // ---------------------------------------------------------------- an emergency: the operator opens the door while PPG serves
  const urgent = await round(ppg, 'urgent', async () => { writeFileSync(hba, open); return Date.now(); });
  await t.reload();
  const e = await t.superuser('postgres');
  await e.query("COMMENT ON ROLE ppg_app IS 'emergency'");
  await rules(shut);
  await t.propose('the superuser is still inside');
  await sleep(7000);
  const inside = [t.status().clear, G.approve(t.place, t.approval('recovery')), (await t.startPpg()).code];
  await e.end();
  await t.newBaseline('emergency over');
  const planned = G.approve(t.place, t.approval('window'));
  const nobody = await t.startPpg();
  const signed = G.approve(t.place, t.approval('recovery'));
  ppg = await t.startPpg();
  await report('DR.emergency_opening', 'The door is opened for an emergency while PPG still serves', [urgent]);
  result('DR.emergency_maintenance', inside[0] === false && inside[1] !== null && inside[2] === 4 && planned !== null && nobody.code === 4 && signed === null && await t.answers(ppg),
    `refused: a recovery approval while the superuser was still inside, a maintenance approval instead of a recovery approval, a start without an approval. After the recovery approval: ${signed ?? 'PPG serves'}`);
  await t.end(ppg);
  record('DR.service_record', `${t.service().all.length} lines, chain ${t.service().problem ?? 'intact'}`);
  const falseAlarms = t.recordLines().flatMap((l: { findings: string[] }) => l.findings).filter((f: string) => /^door\|.*ECONNRESET/.test(f)).length;
  result('DR.a_cut_connection_is_no_open_door', falseAlarms === 0, `${falseAlarms} times in this run the watcher took a refused connection that was cut for an open door`);
  await rules(open); // the caller comes in as postgres to stop the server
}
