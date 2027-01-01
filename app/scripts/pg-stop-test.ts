// M3 part 1 with PPG itself: src/server.ts as a program of its own, the real watcher and a real PostgreSQL. Synthetic data only.
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --ppg [--repeat <number, default 10>] [--only <first letters of the cases>]
//
// The guard at the end of every save is on in all of this (save_guard.sql). Its own tests begin with G: pg-guard-test.ts. Those of PPG's test databases begin with K: pg-testdb-test.ts.
// pg-watch-test.ts builds the installation, runs the tests of pg-rights-test.ts and comes here only if all of them pass. T22 and T14 are the
// rows of the test plan. The 11 cases of the ruling on condition 3 follow, with the same code as for the stand-in (pg-self-test.ts).
//
// PPG has no way back from a stop (M3 part 2). To go on, this test puts PPG's service record aside (service-<n>.jsonl) and signs a
// made-up approval of a first start, as in a new installation. Nothing in PPG can do that. An orderly end isn't a real Ctrl+C: a message
// makes the program raise the same signal inside itself.
import { type ChildProcess, spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { appendFileSync, chmodSync, copyFileSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type pg from 'pg';
import * as G from './pg-gate.ts';
import * as L from './pg-lifecycle.ts';
import type { Tools } from './pg-optionb-test.ts';
import { guard, speed } from './pg-guard-test.ts';
import { PASSWORD, type PpgDatabase } from './pg-rights-test.ts';
import { falseWatcher, ONLY, self, wanted } from './pg-self-test.ts';
import { testDatabases } from './pg-testdb-test.ts';

export type Ppg = { proc: ChildProcess; gone: Promise<void>; out: string; port: number; readonly code: number | null; readonly why: string };
/** A message is the Ctrl+C of these tests. With a number in it, it moves the clock of the program instead. */
const SIGNAL = 'data:text/javascript,const now = Date.now; process.on("message", (m) => { if (typeof m === "number") Date.now = () => now() + m; else process.emit("SIGINT"); })';
const EVERY = [['GET', '/'], ['GET', '/app.js'], ['GET', '/nothing'], ['GET', '/api/me'], ['GET', '/api/organizations'], ['POST', '/api/organizations'], ['POST', '/api/login'], ['GET', '/api/code-formats']];
const sha256 = (x: string) => createHash('sha256').update(x).digest('hex');
const NOT_OUT = 'You were not signed out on the server, because PPG has stopped. Your session stays open there until it expires.';

let last: Ppg | null = null;
const kill = async (p: Ppg | null) => { if (p && p.proc.exitCode === null && !p.proc.signalCode) { p.proc.kill(); await p.gone; } };
/** PPG is ended also when a case breaks off. Otherwise this program would never end. */
export const ppg = (t: Tools) => cases(t).finally(() => kill(last));
export const ppgSpeed = (t: Tools) => cases(t, true).finally(() => kill(last));
/** What pg-guard-test.ts needs from here. */
export type Service = Record<string, any>;

async function cases(t: Tools, onlySpeed = false) {
  const { result, record } = t.x;
  const { inside, other, appPw, loginPw }: PpgDatabase = t.x.ppg;
  const RECORD: string = t.place.service;
  const FAILURES = join(t.x.root, 'service', 'failures.jsonl');
  const port = await new Promise<number>((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => done(port)); }); });
  const clean = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(PG|PPG_|NODE_|PORT$)/i.test(name)));
  const env = { ...clean, PORT: String(port), PPG_PG_DATABASE: inside, PPG_PG_PORT: String(t.x.port), PPG_PG_PASSWORD: appPw, PPG_PG_LOGIN_PASSWORD: loginPw, PPG_FAILURE_RECORD: FAILURES, PPG_SERVICE_RECORD: RECORD, PPG_WATCH_FOLDER: t.x.watch };

  // ---------------------------------------------------------------- PPG as a program
  function launch(): Ppg {
    const proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', '--import', SIGNAL, join(L.APP, 'src', 'server.ts')], { cwd: t.x.root, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    const p: Ppg = { proc, gone: new Promise((done) => { proc.once('exit', () => done()); }), out: '', port,
      /** 3: it stopped while it ran. 4: it refused to start. null: it serves. Otherwise its exit code. A stopped PPG goes on running, to say so. */
      get code() { return /^SECURITY: PPG has stopped/m.test(p.out) ? 3 : /^PPG did not start/m.test(p.out) ? 4 : proc.exitCode ?? (proc.signalCode ? -1 : null); },
      get why() { return p.out.trim().split('\n')[0]; } };
    for (const s of [proc.stdout!, proc.stderr!]) s.on('data', (d) => { p.out += d; });
    return p;
  }
  const start = async (): Promise<Ppg> => {
    await kill(last);
    const p = last = launch();
    await t.until(() => /^(Press Ctrl\+C|PPG is stopped)/m.test(p.out) || p.proc.exitCode !== null, 20_000);
    if (!token && p.code === null) token = await signIn('admin@example.test');
    return p;
  };
  const end = async (p: Ppg) => { p.proc.send('end'); await Promise.race([p.gone, sleep(10_000)]); };
  let token = '';
  const ask = async (method: string, path: string, { body, as = token }: { body?: object; as?: string } = {}) => {
    try {
      const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { ...(as ? { authorization: `Bearer ${as}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
      const text = await r.text();
      const json = text.startsWith('{') ? JSON.parse(text) : {};
      return { status: r.status, error: json.error?.code as string | undefined, message: json.error?.message as string | undefined, json };
    } catch { return { status: 0, error: 'no answer', message: undefined, json: {} }; }
  };
  const signIn = async (email: string): Promise<string> => (await ask('POST', '/api/login', { body: { email, password: PASSWORD }, as: '' })).json.token ?? '';
  const save = async (_: unknown, round: string) => (await ask('POST', '/api/organizations', { body: { name: `${round} ${randomUUID()}`, adminEmail: 'alice@example.test', country: 'RW', codeFormat: null } })).status === 201;
  const read = async () => (await ask('GET', '/api/me')).status === 200;

  // ---------------------------------------------------------------- what stands in the database
  const asApp = async <T>(work: (c: pg.Client) => Promise<T>, user = 'ppg_app', password = appPw): Promise<T> => { const c = await t.superuser(inside, {}, user, password); try { return await work(c); } finally { await c.end(); } };
  const asAdmin = <T>(work: (c: pg.Client) => Promise<T>, db = inside) => t.superuser(db).then(async (c: pg.Client) => { try { return await work(c); } finally { await c.end(); } }) as Promise<T>;
  const over = (...texts: string[]) => asAdmin(async (c) => { for (const x of texts) await c.query(x); });
  const log = () => asApp(async (c) => (await c.query("SELECT count(id) || ' ' || coalesce(max(id), 0) AS n FROM ppg_privileged.ddl_log")).rows[0].n as string);
  /** Rows of one round, saved by requests that began after a moment. */
  const later = (round: string, moment: number) => asApp(async (c) => {
    await c.query('BEGIN');
    await c.query("SELECT set_config('ppg.session_token', $1, true)", [token]);
    return (await c.query("SELECT count(*)::int AS n FROM ppg_api.list_organizations_for_admin() WHERE name LIKE $1 || ' %' AND created_at > to_timestamp($2)", [round, (moment + 1) / 1000])).rows[0].n as number;
  });
  const sessions = () => asAdmin(async (c) => (await c.query('SELECT count(*)::int AS n FROM ppg_identity.sessions')).rows[0].n as number);
  /** A command without effect. It leaves a new number in the log of structure changes and nothing else, so the watcher stays clear. */
  const nudge = () => asApp((c) => c.query('DROP TABLE IF EXISTS nowhere.not_there'));

  // ---------------------------------------------------------------- a first start, and what has to be true after a stop
  let records = 0;
  const approveAgain = async (_kind?: string, change: object = {}): Promise<string | null> => {
    await kill(last);
    if (existsSync(RECORD)) renameSync(RECORD, join(t.x.root, 'service', `service-${++records}.jsonl`));
    return G.approve(t.place, t.approval('first', { log: await log(), ...change }));
  };
  /** same: nothing was changed since the last baseline, so it still counts. */
  async function fresh(what: string, same = false): Promise<Ppg> {
    if (same) await sleep(600); // whatever the watcher has seen until now stands in its status then
    if (!same || t.status().clear !== true) await t.newBaseline(what);
    const no = await approveAgain();
    if (no) throw new Error(`the approval was refused: ${no}`);
    const p = await start();
    if (!await read()) throw new Error(`PPG doesn't serve after an approval: ${p.out.trim()}`);
    return p;
  }
  /** null: every request gets "service stopped", and PostgreSQL has no connection of PPG any more. */
  async function stoppedProblem(): Promise<string | null> {
    for (const [method, path] of EVERY) {
      const r = await ask(method, path);
      if (r.status !== 503 || r.error !== 'service_stopped') return `${method} ${path} got ${r.status} ${r.error}`;
    }
    const left = () => asAdmin(async (c) => (await c.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE usename IN ('ppg_app', 'ppg_login')")).rows[0].n as number, 'postgres');
    return await t.until(async () => await left() === 0, 2000) === null ? `${await left()} connections of PPG are left` : null;
  }
  const text = () => (existsSync(RECORD) ? readFileSync(RECORD, 'utf8') : null);
  const kinds = () => t.service().all.map((l: { kind: string }) => l.kind).join();
  /** Tries to start PPG again and again. It must never serve. */
  async function refused(times = 1) {
    let served = 0;
    let why = '';
    for (let i = 0; i < times; i++) {
      const p = await start();
      why ||= p.why; // the first one: the later starts only find the stop
      if (p.code === null || await read() || (await ask('GET', '/')).error !== 'service_stopped') served++;
    }
    return { served, why };
  }
  Object.assign(t, { startPpg: start, approveAgain, answers: read, ppg: { inside, appPw, save, read, later, stoppedProblem } });

  // ---------------------------------------------------------------- T22.1: every difference stops PPG, and nothing brings it back
  const up = (options?: string) => { t.x.pgCtl('stop', '-m', 'fast'); t.x.started(); if (options) t.x.pgCtl('start', '-l', t.x.options.log, '-o', options); else t.x.pgDev('start'); };
  /**
   * expect: what the watcher or PPG itself has to name. also: a further condition, null when it holds. within: this change leaves no trace
   * in PostgreSQL, so only the complete comparison sees it. PPG then has this many ms to stop, and nothing is accepted after that.
   */
  async function stops(id: string, what: string, act: () => unknown, undo: () => unknown, expect: RegExp, also: () => Promise<string | null> = async () => null, within = 0) {
    if (!wanted(id)) return;
    try {
      let p = await fresh(id);
      const before = await save(p, 'before');
      await act();
      const slow = within ? await t.until(() => p.code !== null, within) : 0;
      const [saved, given] = [await save(p, 'after'), await read()];
      const ms = await t.until(() => p.code !== null, 4000);
      const [served, reasons] = [p.code !== 3, (t.service().last?.reasons ?? []) as string[]];
      const named = () => [...reasons, ...t.now().findings].find((x: string) => expect.test(x));
      await t.until(named, 15_000);
      const [name, left, more] = [named(), await stoppedProblem(), await also()];
      const stood = text();
      p = await start();
      const once = p.code;
      await undo();
      p = await start();
      result(id, before && slow !== null && !saved && !given && !served && !!name && !left && !more && once === 4 && p.code === 4 && text() === stood && t.service().last.kind === 'stopped',
        `${what}. Before: a save accepted: ${before}. ${within ? `Seen by the complete comparison only: PPG stopped ${slow} ms after the change, allowed are ${within}, and until then it went on. After that` : 'Right after'}: the next save ${saved ? 'ACCEPTED' : 'refused'}, the next answer ${given ? 'GIVEN' : 'refused'}; PPG ${served ? 'WENT ON' : 'has stopped'} (noticed within ${ms} ms after those two). `
        + `PPG's reason: ${reasons[0]}. Named: ${name ?? 'NEVER'}. ${left ?? 'No connection to the database is left, and every request gets "service stopped"'}. ${more ? `${more}. ` : ''}A new start: ${once === 4 ? 'refused' : 'NOT REFUSED'}; and after the difference is repaired (T22.7): ${p.code === 4 ? 'refused' : 'NOT REFUSED'}`);
    } catch (e) { result(id, false, `the test itself failed: ${(e as Error).message}`); await undo(); }
  }
  const failures = () => (existsSync(FAILURES) ? readFileSync(FAILURES, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const service: Service = { inside, appPw, loginPw, ask, signIn, save, read, start, fresh, end, kill, stops, stoppedProblem, refused, asApp, asAdmin, over, up, failures, failureFile: FAILURES, token: () => token };
  if (onlySpeed) return speed(t, service);
  if (ONLY.some((x) => !x || x.startsWith('G'))) await guard(t, service);
  if (ONLY.some((x) => !x || x.startsWith('K'))) await testDatabases(t, service);
  t.x.mark();
  {
    let guest: pg.Client;
    const leave = () => guest.end();
    for (const db of ['ppg', 'postgres', 'template1', inside]) await stops(`T22.1.superuser.${db === inside ? 'inside' : db}`, `A superuser signs in to ${db === inside ? "PPG's own database" : db}`, async () => { guest = await t.superuser(db); }, leave, /a superuser connection/);
    const pw = randomBytes(18).toString('base64url');
    if (wanted('T22.1.foreign_connection')) await over("SET log_statement = 'none'", `ALTER ROLE ppg_migrator LOGIN PASSWORD '${L.scram(pw)}'`);
    await stops('T22.1.foreign_connection', 'Somebody who is no superuser signs in with an account that may not be there now (ppg_migrator)', async () => { guest = await t.superuser(inside, {}, 'ppg_migrator', pw); },
      async () => { await leave(); await over('ALTER ROLE ppg_migrator NOLOGIN PASSWORD NULL'); }, /^session\|ppg_migrator in /);
    const register = join(t.x.runs, readdirSync(t.x.runs).find((f) => f.endsWith('.json') && readFileSync(join(t.x.runs, f), 'utf8').includes(other))!);
    await stops('T22.1.unexpected_database', 'A database is there that nobody registered: its line in the register of test databases is taken away', () => renameSync(register, `${register}.away`), () => renameSync(`${register}.away`, register), new RegExp(`^database\\|${other}`), undefined, 15_000);
    const make = (change: 'create_empty' | 'drop') => asAdmin((c) => L.disposableChange(c, async () => L.tierCProblem(await L.facts(c), { dataDir: t.x.dataDir, serverStartedAfter: t.x.startedAfter() }), change, 'new_database'), 'postgres');
    await stops('T22.1.new_database', 'A superuser makes a new database. The connection alone would stop PPG; the watcher names the database too', () => make('create_empty'), () => make('drop'), /^database\|new_database/);
    const right = (word: string) => over(`${word === 'GRANT' ? 'GRANT SELECT (email) ON ppg_identity.users TO' : 'REVOKE SELECT (email) ON ppg_identity.users FROM'} ppg_app`);
    await stops('T22.1.excess_right', 'A superuser gives ppg_app one right more. The connection alone would stop PPG; the watcher names the right too', () => right('GRANT'), () => right('REVOKE'), /ppg_identity\.users/);
    await stops('T22.1.database_gone', "PostgreSQL ends and is started again. PPG stays stopped, and its record doesn't call that a difference", () => up(), () => {}, /no difference was seen/);
  }
  // ---------------------------------------------------------------- the 24 settings that PostgreSQL doesn't show to PPG
  {
    const slash = (f: string) => join(t.x.root, f).replaceAll('\\', '/');
    const AUTO = join(t.x.dataDir, 'postgresql.auto.conf');
    const RUNNING = { session_preload_libraries: 'auto_explain', output_plugin_libraries: 'pgoutput', oauth_validator_libraries: 'other', dynamic_library_path: 'C:/other', extension_control_path: 'C:/other', log_directory: 'other_log', log_filename: 'other.log',
      ssl_ciphers: 'HIGH', ssl_tls13_ciphers: 'TLS_AES_128_GCM_SHA256', ssl_groups: 'prime256v1', ssl_dh_params_file: 'other.pem', ssl_min_protocol_version: 'TLSv1.1', ssl_max_protocol_version: 'TLSv1.3', ssl_passphrase_command: 'echo not-a-real-secret',
      krb_server_keyfile: 'other', primary_conninfo: 'host=other password=not-a-real-secret' };
    const RESTART = { shared_preload_libraries: 'auto_explain', jit_provider: 'other', external_pid_file: slash('other.pid'), unix_socket_directories: slash('') };
    const auto = readFileSync(AUTO, 'utf8');
    for (const [list, apply] of [[RUNNING, () => t.x.pgCtl('reload')], [RESTART, () => up()]] as const) for (const [name, value] of Object.entries(list)) {
      await stops(`T22.1.setting.${name}`, `The setting ${name} is changed in PostgreSQL's settings file, without a superuser${list === RESTART ? ', and PostgreSQL is started again' : ''}`,
        () => { appendFileSync(AUTO, `${name} = '${value}'\n`); apply(); }, () => { writeFileSync(AUTO, auto); apply(); }, new RegExp(`^setting\\|${name}: is `));
    }
    if (wanted('T22.1.setting.')) {
      symlinkSync(t.x.dataDir, join(t.x.root, 'data-other-way'), 'junction');
      for (const f of ['pg_hba.conf', 'pg_ident.conf', 'postgresql.conf']) copyFileSync(join(t.x.dataDir, f), join(t.x.root, `other-${f}`));
      appendFileSync(join(t.x.root, 'other-postgresql.conf'), `\ndata_directory = '${slash('data')}'\nhba_file = '${slash('data/pg_hba.conf')}'\nident_file = '${slash('data/pg_ident.conf')}'\n`);
    }
    for (const [name, value] of [['hba_file', slash('other-pg_hba.conf')], ['ident_file', slash('other-pg_ident.conf')], ['data_directory', slash('data-other-way')], ['config_file', slash('other-postgresql.conf')]]) {
      await stops(`T22.1.setting.${name}`, `PostgreSQL is started again with another ${name}, given on the command line`, () => up(`-c ${name}=${value}`), () => up(), new RegExp(`^setting\\|${name}: is `));
    }
  }

  // ---------------------------------------------------------------- PO-R4-10: every new number in the log of structure changes
  t.x.mark();
  const LOG = /structure of the database was changed/;
  const GRANT = 'GRANT USAGE ON SCHEMA ppg_api TO ppg_app';
  await stops('T22.14.number_only', 'ppg_app gives a command without any effect (DROP of a table that is not there). The watcher stays clear: only PPG\'s own look at the log is left', nudge, () => {}, LOG, async () => (t.status().clear ? null : 'THE WATCHER IS NOT CLEAR'));
  for (const [id, user, password] of [['a', 'ppg_app', appPw], ['b', 'ppg_login', loginPw], ['c', 'postgres', t.x.superPw]]) {
    await stops(`T22.14.${id}`, `${user} gives a command without any effect (GRANT of a right that is there)`, () => asApp((c) => c.query(GRANT), user, password), () => {}, /structure of the database|pg_namespace\|ppg_api|a superuser connection/, async () => {
      const who = await asAdmin(async (c) => (await c.query('SELECT login_role FROM ppg_privileged.ddl_log ORDER BY id DESC LIMIT 1')).rows[0].login_role);
      return who === user ? null : `THE LOG NAMES ${who}`;
    });
  }
  if (wanted('T22.14')) {
    const p = await fresh('rolled back');
    await asApp(async (c) => { for (const x of ['BEGIN', GRANT, 'ROLLBACK']) await c.query(x); });
    await sleep(1500);
    record('T22.14.d', `ppg_app gives the same command and takes it back in one transaction: ${p.code === null && await read() ? 'PPG goes on. Nothing of it stands in the log' : `PPG stopped: ${p.why}`}`);
  }
  if (wanted('T22.8')) {
    let p = await fresh('off');
    await end(p);
    const closed = kinds();
    await over('GRANT SELECT (email) ON ppg_identity.users TO ppg_app', 'REVOKE SELECT (email) ON ppg_identity.users FROM ppg_app');
    // The superuser alone already makes the watcher report. Then the state is reviewed, and only PPG's own number still differs.
    const one = await refused();
    p = await fresh('off, once more');
    await end(p);
    await nudge();
    const two = await refused(3);
    result('T22.8', closed === 'approved,started,closed' && one.served === 0 && two.served === 0 && LOG.test(two.why), `PPG had an orderly end. While it was off: a right was given and taken back by a superuser: next start: ${one.why}. Only a new number in the log, and the watcher is clear: 3 starts, ${two.served} served: ${two.why}`);
  }

  // ---------------------------------------------------------------- stops that can't be written, ends without a goodbye
  t.x.mark();
  const lock = (on: boolean) => chmodSync(RECORD, on ? 0o444 : 0o666);
  const stop = async (p: Ppg) => { await nudge(); return t.until(() => p.code === 3 && /service record: /.test(p.out) || t.service().last?.kind === 'stopped', 4000); };
  if (wanted('T22.2')) {
    let p = await fresh('T22.2');
    lock(true);
    const was = text();
    await stop(p);
    const [problem, said, kept] = [await stoppedProblem(), /^SECURITY: the stop couldn't be written into the service record/m.test(p.out), text() === was];
    lock(false);
    const ms = await t.until(() => t.service().last?.kind === 'stopped', 15_000);
    const one = await refused(3);
    p = await fresh('T22.2 once more', true);
    lock(true);
    await stop(p);
    await kill(p);
    lock(false);
    const before = t.service().all.length;
    const two = await refused(10);
    result('T22.2', p.code === 3 && problem === null && said && kept && ms !== null && one.served === 0 && two.served === 0 && t.service().all.length === before + 1 && t.service().last.reasons[0] === 'no orderly end',
      `The service record can't be written when PPG stops: PPG stays stopped (${problem ?? 'no connection, every request refused'}), says so, and the line came ${ms} ms after the record could be written again. If PPG is ended by force before that: 10 starts, ${two.served} served, one line added: ${t.service().last.reasons[0]}`);
  }
  if (wanted('T22.3')) {
    const p = await fresh('T22.3', true);
    await stop(p);
    await kill(p);
    const was = text();
    const r = await refused(10);
    result('T22.3', r.served === 0 && text() === was, `PPG has stopped and is then ended by force: 10 starts, ${r.served} served, nothing added (${r.why}). Without the saved line: T22.2`);
  }
  if (wanted('T22.4')) {
    const p = await fresh('T22.4', true);
    await kill(p);
    const before = t.service().all.length;
    const r = await refused(10);
    result('T22.4', r.served === 0 && t.service().all.length === before + 1 && t.service().last.reasons.join() === 'no orderly end' && !/approved.*approved/.test(kinds()), `PPG is ended by force while it serves: 10 starts (T22.5), ${r.served} served; the record: ${kinds()}, reason: ${t.service().last.reasons.join()}`);
  }

  // ---------------------------------------------------------------- the record is missing, damaged, not PPG's own, or can't be read or written
  /** Another program keeps the file to itself. */
  async function held(work: () => Promise<void>) {
    const h = spawn('powershell.exe', ['-NoProfile', '-Command', `$f = [IO.File]::Open('${RECORD}', 'Open', 'Read', 'None'); 'held'; [Console]::In.ReadLine() | Out-Null; $f.Close()`], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    await new Promise((done) => h.stdout.once('data', done));
    try { await work(); } finally { h.stdin.write('\n'); await new Promise((done) => h.once('exit', done)); }
  }
  /** One more line with the right number and fingerprints, as somebody else's program would write it. */
  const another = (change: object) => {
    const { all, end: prev } = t.service();
    const { sum: _sum, ...from } = all.at(-1);
    const line = { ...from, n: all.length + 1, prev, at: new Date().toISOString(), ...change };
    return `${text()}${JSON.stringify({ ...line, sum: sha256(JSON.stringify(line)) })}\n`;
  };
  if (wanted('T22.11') || wanted('T22.19') || wanted('T22.10') || wanted('T22.12')) {
    let p = await fresh('T22.11');
    await end(p);
    const good = text()!;
    const lines = good.trimEnd().split('\n');
    const bad: string[] = [];
    const tried: string[] = [];
    const attempt = async (what: string, damaged: string | null, expect: RegExp) => {
      if (damaged === null) rmSync(RECORD); else writeFileSync(RECORD, damaged);
      const r = await refused(2);
      if (r.served || text() !== damaged || !expect.test(r.why)) bad.push(`${what}: ${r.served} of 2 served, record ${text() === damaged ? 'unchanged' : 'CHANGED'}, ${r.why}`);
      tried.push(what);
      writeFileSync(RECORD, good);
    };
    await attempt('missing', null, /no service record/);
    await attempt('empty', '', /no service record/);
    await attempt('cut in its last line', good.slice(0, -40), /damaged/);
    await attempt('a line in the middle changed', good.replace('"kind":"started"', '"kind":"closed"'), /damaged/);
    await attempt('the last line changed', `${lines.slice(0, -1).join('\n')}\n${lines.at(-1)!.replace('"at":"2', '"at":"1')}\n`, /a line of the service record was changed/);
    await attempt('its first line gone', `${lines.slice(1).join('\n')}\n`, /damaged/);
    await attempt('no approval at its beginning, with fingerprints that fit', (() => { const line = { n: 1, prev: '', at: new Date().toISOString(), kind: 'closed' }; return `${JSON.stringify({ ...line, sum: sha256(JSON.stringify(line)) })}\n`; })(), /approval of the first start/);
    await held(async () => { const r = await refused(2); if (r.served || !/damaged: it can't be read/.test(r.why)) bad.push(`held by another program: ${r.served} served, ${r.why}`); tried.push('held by another program'); });
    result('T22.11.before_a_start', bad.length === 0 && text() === good, bad.length ? bad.join('; ') : `the service record is ${tried.join(' / ')}: 2 starts each, none served, nothing was added and no record was made`);
    const n = bad.length;
    await attempt('future', another({ kind: 'closed', at: new Date(Date.now() + 3_600_000).toISOString() }), /comes from the future/);
    result('T22.19', bad.length === n, bad[n] ?? "the last line of the record comes from the future, with fingerprints that fit: 2 starts, none served, nothing added");
    lock(true);
    const r = await refused(3);
    const left = await stoppedProblem();
    result('T22.10', r.served === 0 && left === null && text() === good && /can't be written/.test(r.why), `"started" can't be written: 3 starts, ${r.served} served, ${left ?? 'no connection to the database'}: ${r.why}`);
    lock(false);
    p = await start();
    const again = await read();
    await end(p);
    const orderly = [p.proc.exitCode, kinds()].join();
    // The control: with the undamaged record PPG starts, so the refusals above came from the damage alone.
    p = await fresh('T22.12', true);
    await stop(p);
    const was = text();
    await end(p);
    const [after, one] = [text() === was && p.proc.exitCode === 0, await refused(2)];
    p = await fresh('T22.12 foreign', true);
    writeFileSync(RECORD, another({ kind: 'started' }));
    const foreign = text();
    const noticed = await t.until(() => p.code === 3, 4000);
    await end(p);
    const kept = text() === foreign;
    const two = await refused(2);
    result('T22.12', again && orderly === '0,approved,started,closed,started,closed' && after && one.served === 0 && noticed !== null && kept && two.served === 0,
      `an orderly end writes "closed", and an ordinary restart then serves without an approval: ${again} (exit code and record: ${orderly}). An orderly end after a stop adds nothing: ${after}, ${one.served} of 2 starts served. Somebody else's line at the end of the record: noticed after ${noticed} ms, nothing added: ${kept}, ${two.served} of 2 starts served`);
    p = await fresh('forged', true);
    writeFileSync(RECORD, another({ kind: 'closed' }));
    await t.until(() => p.code === 3, 4000);
    await kill(p);
    p = await start();
    record('T22.12.forged_end', `LIMIT: somebody who may write PPG's files adds a "closed" with fingerprints that fit. The running PPG stops at once (${p.code === null ? 'the next start SERVES' : `and the next start: ${p.why}`}). No fingerprint in a file helps against whoever controls this Windows account (R4)`);
  }
  if (wanted('T22.11')) {
    const good: string[] = [];
    const bad: string[] = [];
    for (const [what, damage] of [['taken away', () => rmSync(RECORD)], ['emptied', () => writeFileSync(RECORD, '')], ['cut', () => writeFileSync(RECORD, text()!.slice(0, -40))], ['changed', () => writeFileSync(RECORD, text()!.replace('"kind":"started"', '"kind":"closed"'))]] as const) {
      const p = await fresh('T22.11 running', true);
      damage();
      const was = text();
      const [saved, ms] = [await save(p, 'damaged'), await t.until(() => p.code === 3, 4000)];
      const [left, r] = [await stoppedProblem(), await refused(2)];
      (!saved && ms !== null && left === null && r.served === 0 && text() === was ? good : bad).push(`${what}${left ? `: ${left}` : ''}${text() === was ? '' : ' (RECORD WRITTEN)'}`);
    }
    const p = await fresh('T22.11 held', true);
    await held(async () => { const [saved, ms] = [await save(p, 'held'), await t.until(() => p.code === 3, 4000)]; if (saved || ms === null) bad.push('held by another program'); else good.push('held by another program'); });
    const r = await refused(2);
    result('T22.11.while_it_runs', bad.length === 0 && r.served === 0, bad.length ? `NOT stopped or not left alone: ${bad.join('; ')}` : `while PPG serves, its record is ${good.join(' / ')}: the next save is refused, PPG stops, makes no new record, and doesn't start again`);
  }
  if (wanted('T22.first')) {
    const why: string[] = [];
    let served = 0;
    await t.newBaseline('approvals');
    for (const [what, change] of [['without the number of the last structure change', { log: undefined }], ['with another number', { log: '1 1' }]] as const) {
      const no = await approveAgain('first', change);
      const r = await refused();
      served += r.served;
      why.push(`${what}: ${no ?? r.why}`);
    }
    const p = await fresh('approvals', true);
    await stop(p);
    await kill(p);
    const no = G.approve(t.place, t.approval('recovery', { log: await log() }));
    const r = await refused(2);
    served += r.served;
    result('T22.first_start_only', served === 0 && no === null && /does not know|no way back/.test(r.why), `a first start is refused ${why.join('; ')}. After a stop, even a recovery approval with the right signature brings nothing back: ${r.why}`);
  }
  if (wanted('T22.29')) {
    // The clock of PPG alone is moved, to just after the end of the exception. So the watcher's answers look old as well; the end is named first.
    const p = await fresh('T22.29', true);
    const before = await save(p, 'before');
    p.proc.send(Date.UTC(2027, 2, 31) - Date.now());
    const ms = await t.until(() => p.code === 3, 4000);
    const [after, left] = [await save(p, 'after'), await stoppedProblem()];
    const r = await refused();
    result('T22.29', before && ms !== null && !after && !left && /exception .* has ended/.test(t.service().last.reasons[0]) && r.served === 0, `the exception for this PC ends on 31 March 2027 at 00:00 UTC (PO-R4-19). PPG's clock is moved there while it serves: it stopped after ${ms} ms, and says: ${t.service().last.reasons[0]}. The next save: ${after ? 'ACCEPTED' : 'refused'}. A start after that: ${r.served ? 'SERVES' : 'refused'}`);
  }
  if (wanted('T22.second')) {
    const p = await fresh('second', true);
    const was = text();
    const q = launch();
    await Promise.race([q.gone, sleep(10_000)]);
    result('T22.second_ppg', q.proc.exitCode === 1 && /cannot use port/.test(q.out) && text() === was && p.code === null && await read(), `a second PPG is started beside the first: ${q.why} It ended before it touched the service record, and the first goes on`);
    await kill(q);
  }

  // ---------------------------------------------------------------- what a stopped PPG says, and a sign-out during the stop
  t.x.mark();
  if (wanted('T14.L12a')) {
    const p = await fresh('T14.L12a', true);
    const bob = await signIn('bob@example.test');
    await stop(p);
    const problem = await stoppedProblem();
    const guest = await t.superuser(inside);
    const state = async () => JSON.stringify([(await guest.query('SELECT pg_snapshot_xmax(pg_current_snapshot())::text AS next')).rows[0].next, (readFileSync(t.x.options.log, 'utf8').match(/connection authorized: user=ppg_(app|login) /g) ?? []).length, text()]);
    const [open, before, from] = [await sessions(), await state(), failures().length];
    const answers = new Map<string, number>();
    await Promise.all(Array.from({ length: 300 }, async (_, i) => { const [method, path] = EVERY[i % EVERY.length]; const r = await ask(method, path); const k = `${r.status} ${r.error}`; answers.set(k, (answers.get(k) ?? 0) + 1); }));
    const outs = [await ask('POST', '/api/logout', { as: bob }), await ask('POST', '/api/logout', { as: bob })];
    const same = before === await state();
    await guest.end();
    const still = await sessions();
    await end(p);
    const added = failures().slice(from);
    const [one, total] = added;
    result('T14.L12a', bob !== '' && problem === null && same && [...answers.keys()].join() === '503 service_stopped' && outs.every((r) => r.status === 503 && r.error === 'service_stopped' && r.message === NOT_OUT) && still === open && added.length === 2
      && one.event === 'logout_unidentified' && one.session === 'not_ended' && one.cause === 'service_stopped' && !('userId' in one) && total.event === 'logout_unidentified_total' && total.causes.service_stopped === 1,
      `300 requests to the stopped PPG: ${[...answers].map(([k, n]) => `${n} x ${k}`).join(', ')}. Two sign-outs: "${outs[0].message}" Open sessions before and after: ${open}, ${still}. PostgreSQL gave out no transaction number and saw no new connection: ${same}. In the file: ${added.map((l) => JSON.stringify(l)).join(' ')}`);
  }
  if (wanted('T14.L12b')) {
    await over("CREATE FUNCTION public.slow_end() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM pg_sleep(2); RETURN NULL; END $$",
      "CREATE CONSTRAINT TRIGGER slow_end AFTER INSERT ON ppg_audit.audit_events DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW.action = 'auth.logout') EXECUTE FUNCTION public.slow_end()");
    await kill(last);
    await t.killWatcher();
    // The false watcher says "clear" all the time, so that a superuser can hold PPG at one exact step. The stop then comes from the cut line.
    for (const [id, what, table, busy, expect, message, really] of [
      ['a', 'while PPG asks who it is', 'ppg_identity.sessions', "wait_event_type = 'Lock'", { event: 'logout_unidentified', session: 'not_ended', cause: 'service_stopped' }, /^You were not signed out on the server, because PPG has stopped/, 1],
      ['b', 'while the first step waits, before anything is saved', 'ppg_audit.audit_events', "wait_event_type = 'Lock'", { event: 'logout_unconfirmed', session: 'not_ended', auditEvent: 'missing', cause: 'service_stopped' }, /^PPG has stopped\. Your session may still be open on the server/, 1],
      ['c', 'after PPG asked PostgreSQL to save the first step', '', "wait_event = 'PgSleep'", { event: 'logout_unconfirmed', session: 'unknown', auditEvent: 'unknown', cause: 'service_stopped' }, /^PPG has stopped\. Your session may still be open on the server/, 1],
    ] as const) {
      const sha = await t.propose('a false watcher');
      const own = await t.superuser(inside, { application_name: 'ppg_watch' }, 'ppg_watch', t.x.options.password);
      const w = falseWatcher(t.x.watch, sha, () => [own.processID], own);
      await sleep(300);
      const no = await approveAgain();
      const p = await start();
      const bob = await signIn('bob@example.test');
      const guest = await t.superuser(inside);
      const [open, from] = [(await guest.query('SELECT count(*)::int AS n FROM ppg_identity.sessions')).rows[0].n, failures().length];
      await guest.query('BEGIN');
      if (table) await guest.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
      const out = ask('POST', '/api/logout', { as: bob });
      const there = await t.until(async () => (await guest.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE usename = 'ppg_app' AND ${busy}`)).rows[0].n > 0, 4000);
      await w.close();
      const r = await out;
      await guest.query('ROLLBACK');
      await sleep(2500);
      const left = (await guest.query('SELECT count(*)::int AS n FROM ppg_identity.sessions')).rows[0].n - open + 1;
      await Promise.all([guest.end(), own.end()]);
      const line = failures()[from] ?? {};
      result(`T14.L12b.${id}`, no === null && bob !== '' && there !== null && p.code === 3 && r.status === 503 && r.error === 'service_stopped' && message.test(r.message ?? '') && failures().length === from + 1 && Object.entries(expect).every(([k, v]) => line[k] === v) && ('userId' in line) === (id !== 'a') && left === really,
        `the stop comes ${what}. The answer: ${r.status} ${r.error}: "${r.message}" In the file: ${JSON.stringify(line)}. Really: the session is ${left ? `still open${id === 'c' ? ', because the guard gives a save half a second, and this one would have taken two' : ''}` : 'ended'}`);
    }
    await over('DROP TRIGGER slow_end ON ppg_audit.audit_events', 'DROP FUNCTION public.slow_end()');
    await t.newWatcher();
  }

  // ---------------------------------------------------------------- the 11 cases
  t.x.mark();
  if (ONLY.some((x) => !/^[TGK]/.test(x))) await self(t);
  record('T22.service_records', `${records + 1} service records were used in this run, one for each made-up first start. All of them are kept`);
}
