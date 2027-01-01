// Tests of the proposed database watcher (pg-watch.ts) on a disposable instance. Never the development instance.
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> [--databases <number, default 109>]   "--throwaway new" makes up the name
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --option-b     only the tests of pg-optionb-test.ts
//   The same with --failsafe or --door                                            only one part of pg-failsafe-test.ts
//   The same with --in-flight                                                     only the tests of pg-inflight-test.ts
//   The same with --slow-disk, --damage or --stopped                              only one part of pg-limits-test.ts
//   The same with --self                                                          only the tests of pg-self-test.ts
//   The same with --rights or --ppg                                               M3 part 1: pg-rights-test.ts, and with PPG itself pg-stop-test.ts
//   The same with --ppg --speed                                                   PPG itself: what the guard costs, without it and then with it
//
// It builds the instance (pg-dev.ts --throwaway: setup, the approved migrations through a change window), adds the watcher's
// account (db/install/watch_role.sql) and its two pg_hba lines, and then makes the changes the watcher has to notice.
// PASS and FAIL are requirements. RECORD says what the watcher doesn't do; it is never a pass. Synthetic data only.
// The baselines are "approved" by this script only because it is a test. The folder is left for the operator.
// This script works as superuser all the time, so it does it as real maintenance would: in a signed window, with its badge.
// Its connections are then no findings, but the watcher is never clear while they are open (Decision 1, option B).
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { Worker } from 'node:worker_threads';
import pg from 'pg';
import * as L from './pg-lifecycle.ts';
import * as F from './pg-failsafe-test.ts';
import { inFlight } from './pg-inflight-test.ts';
import * as M from './pg-limits-test.ts';
import * as B from './pg-optionb-test.ts';
import * as R from './pg-rights-test.ts';
import { self } from './pg-self-test.ts';
import { ppg, ppgSpeed } from './pg-stop-test.ts';
import * as W from './pg-watch.ts';

const PORT = 55433;
const args = process.argv.slice(2);
const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
// "new" makes up the name, so the command is the same text every time and Claude Code asks for it only once.
const ROOT = flag('--throwaway') === 'new' ? join(L.TIERC_ROOT, `run-${new Date().toISOString().replaceAll(/[:.]/g, '-')}`) : resolve(flag('--throwaway') ?? '.');
const MANY = Number(flag('--databases') ?? 109);
const [DATA, WATCH, RUNS, LOG] = ['data', 'watch', 'test-runs', 'log/server.log'].map((d) => join(ROOT, d));
if (!L.isInside(ROOT, L.TIERC_ROOT) || existsSync(ROOT)) {
  console.error(`STOPPED: give a new folder in ${L.TIERC_ROOT} with --throwaway, or "--throwaway new".`);
  process.exit(1);
}

const t0 = Date.now();
let failures = 0;
const counts: Record<string, number> = {};
const say = (kind: string, id: string, detail: string) => { counts[kind] = (counts[kind] ?? 0) + 1; console.log(`${kind}|${id}|${detail.replaceAll(/\s+/g, ' ').slice(0, 1600)}`); };
const result = (id: string, ok: boolean, detail: string) => { if (!ok) failures++; say(ok ? 'PASS' : 'FAIL', id, detail); };
const record = (id: string, detail: string) => say('RECORD', id, detail);

function pgDev(cmd: string) {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'pg-dev.ts'), cmd, '--throwaway', ROOT], { encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) throw new Error(`pg-dev.ts ${cmd}: ${L.lastLine(`${r.stdout}${r.stderr}`)}`);
}
const mark = () => console.log(`# ${Math.round((Date.now() - t0) / 1000)} s`);
/** PPG stops after a second without an answer, so a FAIL on a PC that loses its charger or sleeps may be the PC's. This says it; it excuses nothing. */
function pcEvents() {
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `@(Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName='Microsoft-Windows-Kernel-Power'; Id=42,105; StartTime=[datetime]'${new Date(t0).toISOString()}'} -ErrorAction SilentlyContinue).Id -join ' '; exit 0`], { encoding: 'utf8', windowsHide: true });
  const ids = (r.stdout ?? '').trim().split(' ');
  return r.status === 0 ? `the charger came or went ${ids.filter((i) => i === '105').length} times, and the PC went to sleep ${ids.filter((i) => i === '42').length} times` : 'not known what it did';
}
const pgCtl = (...a: string[]) => spawnSync(join(L.BIN, 'pg_ctl.exe'), [...a, '-w', '-t', '60', '-D', DATA], { stdio: 'ignore', windowsHide: true }).status;

let startedAfter = new Date();
pgDev('init');
startedAfter = new Date();
pgDev('start');
const superPw = L.passwordIn(join(ROOT, 'secrets'));
const [watchPw, appPw, otherPw] = [1, 2, 3].map(() => randomBytes(24).toString('base64url'));
let c!: pg.Client; // superuser, postgres
let p!: pg.Client; // superuser, ppg
let w!: ReturnType<typeof W.startWatcher>;
const passphrase = randomBytes(24).toString('base64url');
const key = B.newKey(passphrase); // plays the Product Owner's key
const PROGRAM = join(ROOT, 'program'); // a copy of PostgreSQL's program files, to change one on purpose. The server doesn't use it.
const options: W.Options = { port: PORT, password: watchPw, data: DATA, log: LOG, register: RUNS, folder: WATCH, program: PROGRAM, approver: key.publicKey };
const DONE = new Error('done');
const up = async () => { c = await L.connect(PORT, superPw, 'postgres'); p = await L.connect(PORT, superPw, 'ppg'); for (const x of [c, p]) x.on('error', () => {}); };
const down = async () => { await p.end().catch(() => {}); await c.end().catch(() => {}); };
const profile: L.Profile = async () => L.tierCProblem(await L.facts(c), { dataDir: DATA, serverStartedAfter: startedAfter });
const reload = async () => { await c.query('SELECT pg_reload_conf()'); await sleep(400); };
const as = (user: string, password: string, database: string, extra: Record<string, unknown> = {}) =>
  new pg.Client({ host: '127.0.0.1', port: PORT, user, password, database, connectionTimeoutMillis: 10_000, ...extra });
/** 'ok', or the error code (or text) of what this account may not do. */
async function tryAs(cl: pg.Client, sql: string) {
  try { await cl.query(sql); return 'ok'; } catch (e) { return (e as { code?: string }).code ?? (e as Error).message; }
}
const db = (change: Parameters<typeof L.disposableChange>[2], name: string, arg?: string) => L.disposableChange(c, profile, change, name, arg);
const dropRegistered = (r: L.RunRecord) => L.dropRegistered(RUNS, r, () => db('drop', r.database));

/** A new baseline, approved for the test, and a clean look right after it. */
async function rebase() {
  writeFileSync(join(WATCH, 'baseline.approved'), await w.baseline('test'));
  const r = await w.check();
  if (r.findings.length) throw new Error(`not clean right after a new baseline: ${r.findings.join('; ')}`);
}
/** From a clean state: the change is made, the watcher looks, the change is undone. */
async function noticed(id: string, change: () => Promise<unknown>, undo: () => Promise<unknown>, expect: RegExp) {
  await rebase();
  try {
    await change();
    const r = await w.check();
    const hit = r.findings.filter((f) => expect.test(f));
    result(id, hit.length > 0 && !r.clear, hit[0] ?? `not noticed. Findings: ${r.findings.join('; ') || 'none'}`);
  } catch (e) {
    result(id, false, `the test itself failed: ${(e as Error).message}`);
  } finally {
    await undo();
  }
}
const sql = (cl: () => pg.Client, ...texts: string[]) => async () => { for (const t of texts) await cl().query(t); };
const inPg = () => c;
const inPpg = () => p;

try {
  // ---------------------------------------------------------------- the instance, the watcher's account, its two pg_hba lines
  for (const s of ['setup', 'window-open', 'migrate', 'window-close', 'verify']) pgDev(s);
  mkdirSync(RUNS);
  await up();
  const problem = await profile();
  if (problem) throw new L.Refused(problem);
  const before = (await c.query("SELECT rolname, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls FROM pg_roles WHERE rolname = 'ppg_app'")).rows[0];
  const inst = L.psql(L.pgEnv(join(ROOT, 'secrets'), PORT), ['-d', 'postgres', '-f', join(L.INSTALL, 'watch_role.sql')]);
  if (inst.status !== 0) throw new Error(`watch_role.sql: ${L.lastLine(inst.stderr)}`);
  await c.query("SET log_statement = 'none'");
  await c.query(`ALTER ROLE ppg_watch PASSWORD '${L.scram(watchPw)}'`);
  await c.query(`ALTER ROLE ppg_app PASSWORD '${L.scram(appPw)}'`);
  await c.query('RESET log_statement');
  writeFileSync(join(ROOT, 'secrets', 'watch.pw'), watchPw);
  writeFileSync(join(ROOT, 'secrets', 'app.pw'), appPw);
  mkdirSync(WATCH);
  writeFileSync(join(WATCH, 'approver.pub'), key.publicKey);
  const HBA = join(DATA, 'pg_hba.conf');
  writeFileSync(HBA, readFileSync(HBA, 'utf8').replace('# 3. Explicit', ['127.0.0.1/32', '::1/128     ']
    .map((a) => `host     ppg,postgres,template1      ppg_watch                          ${a}   scram-sha-256\n`).join('') + '# 3. Explicit'));
  await reload();
  const context: B.Context = { root: ROOT, watch: WATCH, runs: RUNS, hba: HBA, port: PORT, superPw, options: { ...options, service: join(ROOT, 'service', 'service.jsonl'), program: join(L.DEV_HOME, 'pgsql'), app: L.APP }, key, passphrase, result, record, mark, pgDev, pgCtl,
    started: () => { startedAfter = new Date(); }, startedAfter: () => startedAfter, dataDir: DATA };
  if (args.includes('--rights') || args.includes('--ppg')) {
    pgDev('app-passwords');
    const place = { root: ROOT, runs: RUNS, port: PORT, c, profile, superPw, watchPw, hba: HBA, reload, result, record };
    const speed = args.includes('--speed');
    const d = await R.ppgDatabase(place, !speed);
    const fit = await R.rights(place, d);
    if (args.includes('--rights')) throw DONE;
    if (!fit) throw new Error('nothing is built on the account ppg_watch until its rights pass');
    await down();
    await B.run({ ...context, ppg: d, options: { ...context.options, inside: d.inside, guarded: d.guarded } }, speed ? ppgSpeed : ppg);
    await up();
    throw DONE;
  }
  const part = Object.entries({ '--failsafe': F.failsafe, '--door': F.door, '--in-flight': inFlight, '--slow-disk': M.slowDisk, '--damage': M.damage, '--stopped': M.stopped, '--self': self }).find(([name]) => args.includes(name))?.[1];
  if (part || args.includes('--option-b')) {
    await down();
    await B.run({ ...context, options: { ...context.options, closedDoor: part === F.door, guarded: part === M.stopped } }, part);
    await up();
    throw DONE;
  }
  for (const d of ['bin', 'lib', 'share/extension']) cpSync(join(L.DEV_HOME, 'pgsql', d), join(PROGRAM, d), { recursive: true });
  const badge = `ppg-maint-${randomBytes(16).toString('hex')}`;
  const window = join(WATCH, 'window.json');
  writeFileSync(window, W.sign({ use: 'window', id: 'MW-2026-12-25-0', reason: 'this test', from: new Date().toISOString(), until: new Date(Date.now() + 7_200_000).toISOString(),
    badge: createHash('sha256').update(badge).digest('hex') }, key.privateKey, passphrase));
  process.env.PGAPPNAME = badge;
  await down();
  await up();
  w = W.startWatcher(options);
  console.log(`# built in ${Math.round((Date.now() - t0) / 1000)} s: ${(await c.query('SELECT version()')).rows[0].version}`);

  mark();
  // ---------------------------------------------------------------- BL-05: the 24 settings on a real server
  const all = (await c.query('SELECT name, setting, boot_val, context FROM pg_settings ORDER BY name')).rows;
  const app = as('ppg_app', appPw, 'ppg');
  await app.connect();
  const appSees = new Set((await app.query('SELECT name FROM pg_settings')).rows.map((r) => r.name));
  const hidden = all.filter((r) => !appSees.has(r.name));
  const names = Object.keys(W.HIDDEN).sort();
  result('BL05.hidden_from_ppg_app', hidden.map((r) => r.name).join() === names.join(), `${hidden.length} settings are missing from ppg_app's list, without an error: ${hidden.map((r) => r.name).join(', ')}`);
  const refused = [];
  for (const n of names) refused.push(await tryAs(app, `SHOW ${n}`));
  result('BL05.by_name_refused', refused.every((r) => r === '42501'), `asked by name, ppg_app gets "permission denied" for ${refused.filter((r) => r === '42501').length} of 24`);
  const watcher = as('ppg_watch', watchPw, 'postgres');
  await watcher.connect();
  const seen = new Set((await watcher.query('SELECT name FROM pg_settings')).rows.map((r) => r.name));
  result('BL05.readable_by_ppg_watch', names.every((n) => seen.has(n)), `${names.filter((n) => seen.has(n)).length} of 24 are readable by ppg_watch`);
  record('BL05.values', hidden.map((r) => `${r.name}=${r.setting}${r.setting === r.boot_val ? '' : ` (default ${r.boot_val})`} [${r.context}]`).join('; '));

  mark();
  // ---------------------------------------------------------------- the watcher's and PPG's rights
  const w2 = as('ppg_watch', watchPw, 'ppg');
  await w2.connect();
  const may: string[] = [];
  for (const [what, cl, text] of [
    ['read a table of ppg', w2, 'SELECT * FROM ppg.organizations'], ['read sessions', w2, 'SELECT * FROM ppg_identity.sessions'], ['read users', w2, 'SELECT * FROM ppg_identity.users'],
    ['read the audit trail', w2, 'SELECT * FROM ppg_audit.audit_events'], ['write', w2, "INSERT INTO ppg.organizations (name) VALUES ('x')"],
    ['read password hashes', watcher, 'SELECT rolpassword FROM pg_authid'], ['make a role', watcher, 'CREATE ROLE x'], ['make a table', w2, 'CREATE TABLE public.x (a int)'],
    ['change a setting', watcher, "ALTER SYSTEM SET log_statement = 'none'"], ['reload', watcher, 'SELECT pg_reload_conf()'], ['become ppg_owner', w2, 'SET ROLE ppg_owner'],
    ['become pg_read_all_settings', watcher, 'SET ROLE pg_read_all_settings'], ['read a file', watcher, "SELECT pg_read_file('postgresql.conf')"], ['end a session', watcher, `SELECT pg_terminate_backend(${(await c.query('SELECT pg_backend_pid() AS n')).rows[0].n})`],
  ] as const) if (await tryAs(cl, text) === 'ok') may.push(what);
  result('PRIV.ppg_watch_refused', may.length === 0, may.length ? `ppg_watch may: ${may.join(', ')}` : 'refused: tables, sessions, users, audit trail, writing, password hashes, new roles and tables, settings, reload, SET ROLE, files, ending sessions');
  await app.query("SELECT 'a-secret-in-a-statement'");
  const shown = JSON.stringify([(await watcher.query('SELECT * FROM pg_stat_activity')).rows, (await watcher.query('SELECT * FROM ppg_watch.sessions()')).rows]);
  result('PRIV.no_statement_texts', !shown.includes('a-secret-in-a-statement'), "ppg_watch sees who is connected, not the text of anybody's statements");
  const after = (await c.query("SELECT rolname, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls FROM pg_roles WHERE rolname = 'ppg_app'")).rows[0];
  const members = Number((await c.query("SELECT count(*) AS n FROM pg_auth_members WHERE member = 'ppg_app'::regrole")).rows[0].n);
  const given = (await p.query("SELECT string_agg(relname || ' ' || relacl::text, ', ') AS x FROM pg_class WHERE relnamespace = 'ppg_watch'::regnamespace")).rows[0].x;
  result('PRIV.ppg_app_one_view', JSON.stringify(before) === JSON.stringify(after) && members === 0 && await tryAs(app, 'SELECT ppg_watch.sessions()') !== 'ok' && /^written \{postgres=\w+\/postgres,ppg_app=r\/postgres\}$/.test(given),
    `ppg_app has no new attribute, membership or function, and one new right: to read ppg_watch.written (${given})`);
  // BL-18's open question: could the check run as ppg_app at all?
  await app.query('SET search_path = pg_catalog, pg_temp');
  await w2.query('SET search_path = pg_catalog, pg_temp');
  const diff = W.compare(await W.readDatabase(w2, 'ppg', false), await W.readDatabase(app, 'ppg', false));
  const shared = [];
  for (const t of ['pg_db_role_setting', 'pg_auth_members', 'pg_database', 'pg_roles', 'pg_parameter_acl', 'pg_authid', 'pg_file_settings', 'pg_hba_file_rules']) shared.push(`${t} ${await tryAs(app, `SELECT * FROM pg_catalog.${t}`)}`);
  record('BL18.what_ppg_app_reads', `catalogs inside ppg: ${diff.length ? diff.join('; ') : 'the same as ppg_watch'}. For the whole server: ${shared.join(', ')}`);
  for (const x of [app, watcher, w2]) await x.end();

  mark();
  // ---------------------------------------------------------------- no false alarm
  await rebase();
  const times: number[] = [];
  const quiet = async (id: string, detail: string, rounds = 3) => {
    const found = new Set<string>();
    for (let i = 0; i < rounds; i++) { const t = Date.now(); (await w.check()).findings.forEach((f) => found.add(f)); times.push(Date.now() - t); }
    result(id, found.size === 0, found.size ? [...found].join('; ') : detail);
  };
  await quiet('QUIET.idle', '10 looks at an unchanged server', 10);
  {
    const users = [];
    for (let i = 0; i < 6; i++) { const u = as('ppg_app', appPw, 'ppg'); await u.connect(); users.push(u); }
    const work = Promise.all(users.map(async (u) => { for (let i = 0; i < 60; i++) { await tryAs(u, 'BEGIN'); await tryAs(u, 'SELECT ppg_auth.session_user_id()'); await tryAs(u, 'SELECT * FROM ppg.organizations'); await tryAs(u, 'ROLLBACK'); } }));
    await quiet('QUIET.normal_use', 'ppg_app on 6 connections, 360 transactions');
    await work;
    for (const u of users) await u.end();
  }
  await p.query('VACUUM ANALYZE');
  await c.query('CHECKPOINT');
  await quiet('QUIET.upkeep', 'VACUUM ANALYZE of ppg and a checkpoint');

  mark();
  // ---------------------------------------------------------------- BL-05: a change to each of the 24
  const RUNNING: [string, string][] = [['session_preload_libraries', 'auto_explain'], ['output_plugin_libraries', 'pgoutput'], ['oauth_validator_libraries', 'other'],
    ['dynamic_library_path', 'C:/other'], ['extension_control_path', 'C:/other'], ['log_directory', 'other_log'], ['log_filename', 'other.log'], ['ssl_ciphers', 'HIGH'],
    ['ssl_tls13_ciphers', 'TLS_AES_128_GCM_SHA256'], ['ssl_groups', 'prime256v1'], ['ssl_dh_params_file', 'other.pem'], ['ssl_min_protocol_version', 'TLSv1.1'],
    ['ssl_max_protocol_version', 'TLSv1.3'], ['ssl_passphrase_command', 'echo not-a-real-secret'], ['krb_server_keyfile', 'other'], ['primary_conninfo', 'host=other password=not-a-real-secret']];
  const RESTART: [string, string][] = [['shared_preload_libraries', 'auto_explain'], ['jit_provider', 'other'], ['external_pid_file', join(ROOT, 'other.pid').replaceAll('\\', '/')], ['unix_socket_directories', ROOT.replaceAll('\\', '/')]];
  const set = async (list: [string, string][]) => { for (const [n, v] of list) await c.query(`ALTER SYSTEM SET ${n} = ${pg.escapeLiteral(v)}`); await reload(); };
  const reset = async (list: [string, string][]) => { for (const [n] of list) await c.query(`ALTER SYSTEM RESET ${n}`); await reload(); };
  const missed = (found: string[], list: string[]) => list.filter((n) => !found.some((f) => f.startsWith(`setting|${n}: is `)));
  await rebase();
  await set(RUNNING);
  let r = await w.check();
  let gone = missed(r.findings, RUNNING.map(([n]) => n));
  result('BL05.changed_while_running', gone.length === 0, gone.length ? `not noticed: ${gone.join(', ')}` : 'each of the 16 is reported by name');
  result('BL05.no_secret_in_findings', !JSON.stringify(r.findings).includes('not-a-real-secret') && !readFileSync(join(WATCH, 'record.jsonl'), 'utf8').includes('not-a-real-secret'), 'passwords inside a setting are kept as a fingerprint only');
  await reset(RUNNING);
  await rebase();
  await set(RESTART);
  r = await w.check();
  gone = missed(r.findings, RESTART.map(([n]) => n));
  result('BL05.waiting_for_a_restart', gone.length === 0, gone.length ? `not noticed: ${gone.join(', ')}` : '4 of the 8 are reported before the restart that would apply them');
  // The other four are set by the start command: another settings file, which names other files and another way to the same data.
  symlinkSync(DATA, join(ROOT, 'data-other-way'), 'junction');
  for (const f of ['pg_hba.conf', 'pg_ident.conf', 'postgresql.conf']) copyFileSync(join(DATA, f), join(ROOT, `other-${f}`));
  const slash = (f: string) => join(ROOT, f).replaceAll('\\', '/');
  appendFileSync(join(ROOT, 'other-postgresql.conf'), `\ndata_directory = '${slash('data-other-way')}'\nhba_file = '${slash('other-pg_hba.conf')}'\nident_file = '${slash('other-pg_ident.conf')}'\n`);
  await down();
  pgCtl('stop', '-m', 'fast');
  startedAfter = new Date();
  const other = pgCtl('start', '-l', LOG, '-o', `-c config_file=${slash('other-postgresql.conf')}`);
  if (other === 0) {
    await up();
    r = await w.check();
    gone = missed(r.findings, names.filter((n) => !RUNNING.some(([x]) => x === n)));
    result('BL05.changed_by_a_restart', gone.length === 0, gone.length ? `not noticed: ${gone.join(', ')}. Findings: ${r.findings.filter((f) => f.startsWith('watcher') || f.startsWith('setting')).join('; ')}` : 'each of the 8 is reported by name after the restart');
    await reset(RESTART);
    await down();
    pgCtl('stop', '-m', 'fast');
  } else result('BL05.changed_by_a_restart', false, 'the server did not start with the other files');
  startedAfter = new Date();
  pgDev('start');
  await up();
  if (other !== 0) await reset(RESTART);

  mark();
  // ---------------------------------------------------------------- BL-02: databases nobody registered
  const X = 'ppg_extra';
  const FAKE = 'ppg_test_00000000deadbeef';
  await noticed('BL02.unexpected_name', () => db('create_empty', X), () => db('drop', X), /^database\|ppg_extra: not an expected database/);
  await noticed('BL02.disguised_as_test_database', async () => {
    await db('create_empty', FAKE);
    await c.query(`REVOKE ALL ON DATABASE ${FAKE} FROM PUBLIC`);
    await c.query(`GRANT CONNECT ON DATABASE ${FAKE} TO ppg_app, ppg_migrator, ppg_backup`);
    await db('mark', FAKE, 'a'.repeat(32));
  }, () => db('drop', FAKE), /^database\|ppg_test_00000000deadbeef: not an expected database/);
  await noticed('BL02.made_and_dropped_between_two_looks', async () => { await db('create_empty', X); await db('drop', X); }, async () => {}, /^folder\|\d+: a database/);
  let t = await L.provisionTestDb(c, profile, RUNS, 'template0');
  await noticed('BL02.renamed', () => db('rename', t.database, X), () => db('rename', X, t.database), /^database\|ppg_extra: not an expected database/);
  await dropRegistered(t); // its row was written again by the rename
  t = await L.provisionTestDb(c, profile, RUNS, 'template0');
  await noticed('BL02.deleted_without_the_harness', () => db('drop', t.database), async () => {}, /registered, but it isn't on the server/);
  // The same name again, not made by the harness.
  await db('create_empty', t.database);
  result('BL02.replaced_under_the_same_name', (await w.check()).findings.some((f) => /not the registered one/.test(f)), 'another database under a registered name has another OID');
  await dropRegistered(t);
  await rebase();
  await p.end();
  let copy = '';
  try { await db('copy_ppg', 'ppg_copy'); copy = 'made'; } catch (e) { copy = (e as Error).message; }
  result('BL02.copy_refused_while_watched', /being accessed by other users/.test(copy), `copying ppg while the watcher is connected: ${copy}`);
  await w.close();
  await db('copy_ppg', 'ppg_copy');
  w = W.startWatcher(options);
  r = await w.check();
  result('BL02.copy_of_ppg', r.findings.some((f) => f.startsWith('database|ppg_copy: not an expected')), `made while the watcher was off, noticed when it is back: ${r.findings[0]}`);
  await db('drop', 'ppg_copy');
  p = await L.connect(PORT, superPw, 'ppg');
  r = await w.check();
  result('BL02.finding_stays', r.findings.length > 0, 'the finding stays after the database is gone, until a new baseline is approved');
  await w.close();
  w = W.startWatcher(options);
  result('BL02.finding_survives_a_restart_of_the_watcher', (await w.check()).findings.length > 0, 'the finding is taken from the record');

  mark();
  // ---------------------------------------------------------------- BL-03: rights, in every database
  t = await L.provisionTestDb(c, profile, RUNS, 'template0');
  const rights: [string, () => pg.Client, string, string, RegExp][] = [
    ['everybody_may_connect_to_ppg', inPg, 'GRANT CONNECT ON DATABASE ppg TO PUBLIC', 'REVOKE CONNECT ON DATABASE ppg FROM PUBLIC', /^database\|ppg: is owner postgres, access =c\/postgres/],
    ['right_on_postgres', inPg, 'GRANT CREATE ON DATABASE postgres TO ppg_app', 'REVOKE CREATE ON DATABASE postgres FROM ppg_app', /^database\|postgres: is /],
    ['right_on_template1', inPg, 'GRANT CREATE ON DATABASE template1 TO ppg_backup', 'REVOKE CREATE ON DATABASE template1 FROM ppg_backup', /^database\|template1: is /],
    ['membership', inPg, 'GRANT ppg_owner TO ppg_app', 'REVOKE ppg_owner FROM ppg_app', /^membership\|ppg_app in ppg_owner/],
    ['ignores_row_security', inPg, 'ALTER ROLE ppg_app BYPASSRLS', 'ALTER ROLE ppg_app NOBYPASSRLS', /^role\|ppg_app: is .*bypass rls t/],
    ['new_superuser', inPg, 'CREATE ROLE other_admin SUPERUSER LOGIN', 'DROP ROLE other_admin', /^role\|other_admin: not in/],
    ['setting_for_every_account', inPg, "ALTER ROLE ALL SET statement_timeout = '1h'", 'ALTER ROLE ALL RESET statement_timeout', /^role settings\|every account/],
    ['setting_in_one_database', inPg, "ALTER ROLE ppg_app IN DATABASE ppg SET row_security = 'off'", 'ALTER ROLE ppg_app IN DATABASE ppg RESET row_security', /^database settings\|ppg\|ppg_app/],
    ['right_to_change_a_setting', inPg, 'GRANT SET ON PARAMETER log_statement TO ppg_app', 'REVOKE SET ON PARAMETER log_statement FROM ppg_app', /^right on a setting\|log_statement/],
    ['table_right', inPpg, 'GRANT SELECT ON ppg_identity.users TO ppg_app', 'REVOKE SELECT ON ppg_identity.users FROM ppg_app', /^in ppg\|pg_class\|ppg_identity\.users/],
    ['schema_right', inPpg, 'GRANT USAGE ON SCHEMA ppg_identity TO ppg_app', 'REVOKE USAGE ON SCHEMA ppg_identity FROM ppg_app', /^in ppg\|pg_namespace\|ppg_identity/],
    ['built_in_function_right', inPg, 'GRANT EXECUTE ON FUNCTION pg_read_file(text) TO ppg_app', 'REVOKE EXECUTE ON FUNCTION pg_read_file(text) FROM ppg_app', /^in postgres\|pg_proc\|built in/],
    ['function_in_postgres', inPg, 'CREATE FUNCTION public.planted() RETURNS int LANGUAGE sql AS $$ SELECT 1 $$', 'DROP FUNCTION public.planted()', /^in postgres\|pg_proc\|public\.planted/],
    ['test_database_right', inPg, `GRANT CREATE ON DATABASE ${t.database} TO ppg_app`, `REVOKE CREATE ON DATABASE ${t.database} FROM ppg_app`, /^database\|ppg_test_[0-9a-f]{16}: is /],
  ];
  await rebase();
  for (const [, cl, change] of rights) await cl().query(change);
  const glanced = await w.glance();
  const written = ['accounts', 'memberships', 'databases', 'settings of accounts', 'rights on settings', 'pg_class in ppg', 'pg_namespace in ppg', 'pg_proc in postgres'];
  result('BL03.a_quick_look_sees_that_something_was_written', !glanced.clear && written.every((k) => glanced.unjudged.some((u) => u.startsWith(`written|${k}:`))), `before any complete comparison: ${glanced.unjudged.map((u) => u.split(':')[0]).join(', ') || 'nothing'}`);
  r = await w.check();
  for (const [id, , , , expect] of rights) { const hit = r.findings.find((f) => expect.test(f)); result(`BL03.${id}`, !!hit, hit ?? 'not noticed'); }
  for (const [, cl, , undo] of rights) await cl().query(undo);
  await dropRegistered(t);
  await noticed('BL03.owner_of_ppg', () => db('owner', 'ppg', 'ppg_app'), async () => { await db('owner', 'ppg', 'postgres'); await c.query('GRANT CONNECT ON DATABASE ppg TO ppg_app'); }, /^database\|ppg: is owner ppg_app/);
  t = await L.provisionTestDb(c, profile, RUNS, 'template0');
  await noticed('BL03.owner_of_a_test_database', () => db('owner', t.database, 'ppg_app'), () => dropRegistered(t), /: is owner ppg_app/);

  mark();
  // ---------------------------------------------------------------- BL-18: the 21 changes of T22 that can be rolled back, and what verify misses
  await p.query('SET search_path = pg_catalog, pg_temp');
  const base = await W.readDatabase(p, 'ppg', true);
  const lost: string[] = [];
  const formerly: string[] = [];
  for (const [id, text] of L.T22) {
    await p.query('BEGIN');
    const found = await p.query(text).then(async () => W.compare(base, await W.readDatabase(p, 'ppg', true)), (e) => { lost.push(`${id}: ${e.message}`); return []; });
    await p.query('ROLLBACK');
    if (!found.length) lost.push(id);
    if (['function_body_changed', 'extension_added', 'statistics_target'].includes(id) && found.length) formerly.push(`${id}: ${found[0].slice(0, 90)}`);
  }
  result('BL18.T22_changes', lost.length === 0, lost.length ? `not noticed: ${lost.join('; ')}` : `all ${L.T22.length} noticed`);
  result('BL18.formerly_missed', formerly.length === 3, formerly.join('; '));
  await noticed('BL18.T22_alter_system', async () => { await c.query("ALTER SYSTEM SET log_statement = 'none'"); await reload(); }, async () => { await c.query("ALTER SYSTEM SET log_statement = 'ddl'"); await reload(); }, /^setting\|log_statement: is none/);
  await noticed('BL18.password_changed', sql(inPg, "SET log_statement = 'none'", `ALTER ROLE ppg_app PASSWORD '${L.scram(otherPw)}'`), sql(inPg, `ALTER ROLE ppg_app PASSWORD '${L.scram(appPw)}'`, 'RESET log_statement'), /^role\|ppg_app: reads as approved, but it was written again/);

  mark();
  // ---------------------------------------------------------------- BL-04: connections
  await c.query("SET log_statement = 'none'");
  await c.query(`CREATE ROLE stranger LOGIN PASSWORD '${L.scram(otherPw)}'`);
  await c.query('RESET log_statement');
  const hbaText = readFileSync(HBA, 'utf8');
  writeFileSync(HBA, hbaText.replace('# 3. Explicit', 'host     all   stranger   127.0.0.1/32   scram-sha-256\n# 3. Explicit'));
  await reload();
  const open = new Set<pg.Client>();
  const connect = async (user: string, pw: string, database: string, extra = {}) => { const x = as(user, pw, database, extra); x.on('error', () => {}); await x.connect(); open.add(x); };
  const hangUp = async () => { for (const x of open) await x.end().catch(() => {}); open.clear(); await sleep(300); };
  // The new account and the new rule are in the approved baseline here, so only the connection itself can be the finding.
  await noticed('BL04.unauthorized_connection', () => connect('stranger', otherPw, 'postgres'), hangUp, /^session\|stranger in postgres from 127\.0\.0\.1/);
  await noticed('BL04.replication_connection', () => connect('postgres', superPw, 'ppg', { replication: 'database' }), hangUp, /^session\|postgres in ppg from 127\.0\.0\.1 \(walsender\)/);
  await rebase();
  await connect('ppg_app', appPw, 'ppg');
  r = await w.check();
  result('BL04.authorized_connection', r.findings.length === 0, r.findings.join('; ') || 'ppg_app in ppg raises nothing');
  await connect('postgres', superPw, 'ppg');
  r = await w.check();
  result('BL04.superuser_in_a_window', r.findings.length === 0 && !r.clear && r.maintenance.some((m) => /^maintenance\|postgres in ppg /.test(m)), `expected, and still a reason to stop: ${r.maintenance.at(-1)}`);
  await hangUp();
  await rebase();
  await connect('stranger', otherPw, 'postgres');
  await hangUp();
  r = await w.check();
  record('BL04.opened_and_closed_between_two_looks', r.findings.length === 0 ? 'NOT NOTICED by the watcher' : r.findings.join('; '));
  const size = readFileSync(LOG).length;
  await as('stranger', 'wrong-password', 'postgres').connect().catch(() => {});
  await sleep(300);
  r = await w.check();
  record('BL04.refused_attempt', `${r.findings.length === 0 ? 'NOT NOTICED by the watcher' : r.findings.join('; ')}; the server's own log ${/FATAL:\s+password authentication failed for user "stranger"/.test(readFileSync(LOG).subarray(size).toString()) ? 'holds' : 'does not hold'} the line`);
  await c.query('DROP ROLE stranger');
  writeFileSync(HBA, hbaText);
  await reload();

  mark();
  // ---------------------------------------------------------------- BL-06: test 7c again, with the watcher; its cause; a real change at the same time
  const settingWrites = async () => { await c.query('SELECT pg_stat_force_next_flush()'); await sleep(50); await c.query('SELECT pg_stat_clear_snapshot()'); return Number((await c.query("SELECT n_tup_ins + n_tup_upd + n_tup_del AS n FROM pg_stat_all_tables WHERE relid = 'pg_db_role_setting'::regclass")).rows[0].n); };
  const n0 = await settingWrites();
  t = await L.provisionTestDb(c, profile, RUNS, 'template0');
  const n1 = await settingWrites();
  record('BL06.cause_of_7c', `making one test database wrote ${n1 - n0} row into pg_db_role_setting (its mark). A counter for that table can't say which database the row belongs to; the row itself does`);
  await dropRegistered(t);
  await rebase();
  let looks = 0;
  let busy = true;
  const alarms = new Set<string>();
  const watching = (async () => { while (busy) { (await w.check()).findings.forEach((f) => alarms.add(f)); looks++; } })();
  for (let i = 0; i < 20; i++) { const x = await L.provisionTestDb(c, profile, RUNS, 'template0'); await sleep(100); if (i % 2) await dropRegistered(x); }
  busy = false;
  await watching;
  result('BL06.no_false_alarm', alarms.size === 0 && looks > 5, alarms.size ? [...alarms].join('; ') : `20 test databases made and 10 dropped during ${looks} looks: no finding`);
  const together: [string, string, string, RegExp][] = [
    ['row_security', 'ALTER ROLE ppg_app BYPASSRLS', 'ALTER ROLE ppg_app NOBYPASSRLS', /^role\|ppg_app: is/],
    ['membership', 'GRANT ppg_owner TO ppg_app', 'REVOKE ppg_owner FROM ppg_app', /^membership\|ppg_app in ppg_owner/],
    ['database_right', 'GRANT CONNECT ON DATABASE ppg TO PUBLIC', 'REVOKE CONNECT ON DATABASE ppg FROM PUBLIC', /^database\|ppg: is/],
    ['setting', "ALTER ROLE ALL SET row_security = 'off'", 'ALTER ROLE ALL RESET row_security', /^role settings\|every account/],
  ];
  for (const [id, change, undo, expect] of together) {
    await rebase();
    let x!: L.RunRecord;
    await Promise.all([L.provisionTestDb(c, profile, RUNS, 'template0').then((v) => { x = v; }), p.query(change)]);
    r = await w.check();
    result(`BL06.real_change_while_a_test_database_is_made.${id}`, r.findings.length > 0 && r.findings.every((f) => expect.test(f)), r.findings.join('; ') || 'not noticed');
    await p.query(undo);
    await dropRegistered(x);
  }
  await rebase();
  t = await L.provisionTestDb(c, profile, RUNS, 'template0');
  await db('create_empty', X);
  r = await w.check();
  result('BL06.unexpected_beside_expected', r.findings.length === 1 && /^database\|ppg_extra/.test(r.findings[0]), r.findings.join('; '));
  await db('drop', X);
  await rebase();
  writeFileSync(join(RUNS, `${'b'.repeat(32)}.json`), JSON.stringify({ runId: 'b'.repeat(32), database: 'ppg_test_00000000000000bb', oid: null, createdAt: new Date(Date.now() - 61_000).toISOString() }));
  result('BL06.unfinished_creation_is_reported', (await w.check()).findings.length > 0, 'an announced database that never became ready is reported after 60 seconds');
  renameSync(join(RUNS, `${'b'.repeat(32)}.json`), join(ROOT, 'unfinished.json'));

  mark();
  // ---------------------------------------------------------------- BL-13 (R1): changed and put back between two looks, 10 times each
  await rebase();
  const kinds: [string, RegExp, () => Promise<unknown>][] = [
    ['right_to_ignore_row_security', /^role\|ppg_app:/, sql(inPg, 'ALTER ROLE ppg_app BYPASSRLS', 'ALTER ROLE ppg_app NOBYPASSRLS')],
    ['own_setting_of_an_account', /^role settings\|ppg_backup:/, sql(inPg, "ALTER ROLE ppg_backup SET log_statement = 'none'", "ALTER ROLE ppg_backup SET log_statement = 'all'")],
    ['the_same_inside_a_code_block', /^role settings\|ppg_app:/, sql(inPg, "DO $$ BEGIN ALTER ROLE ppg_app SET statement_timeout = '1h'; ALTER ROLE ppg_app SET statement_timeout = '5s'; END $$")],
    ['right_on_ppg', /^database\|ppg:/, sql(inPg, 'GRANT CONNECT ON DATABASE ppg TO PUBLIC', 'REVOKE CONNECT ON DATABASE ppg FROM PUBLIC')],
    ['change_log_trigger', /^in ppg\|pg_event_trigger\|ppg_ddl_end/, sql(inPpg, 'ALTER EVENT TRIGGER ppg_ddl_end DISABLE', 'ALTER EVENT TRIGGER ppg_ddl_end ENABLE')],
    ['server_setting', /^file\|postgresql\.auto\.conf:/, async () => { await c.query("ALTER SYSTEM SET log_statement = 'none'"); await reload(); await c.query("ALTER SYSTEM SET log_statement = 'ddl'"); await reload(); }],
    ['membership', /membership|ppg_owner/, sql(inPg, 'GRANT ppg_owner TO ppg_app', 'REVOKE ppg_owner FROM ppg_app')],
    ['new_account', /passer_by/, sql(inPg, 'CREATE ROLE passer_by SUPERUSER', 'DROP ROLE passer_by')],
    ['new_setting_for_every_account', /every account/, sql(inPg, "ALTER ROLE ALL SET row_security = 'off'", 'ALTER ROLE ALL RESET row_security')],
  ];
  const hits = kinds.map(() => 0);
  const examples = kinds.map(() => '');
  for (let i = 0; i < 10; i++) {
    await rebase();
    for (const [, , change] of kinds) await change();
    r = await w.check();
    kinds.forEach(([, expect], k) => { const hit = r.findings.find((f) => expect.test(f)); if (hit) { hits[k]++; examples[k] = hit; } });
  }
  kinds.forEach(([what], k) => (k < 6 ? result(`BL13.${what}`, hits[k] === 10, `noticed ${hits[k]} of 10. ${examples[k]}`)
    : record(`BL13.${what}`, `noticed ${hits[k]} of 10: the row is removed again, so nothing is left to compare`)));
  mark();
  // ---------------------------------------------------------------- BL-14 (R2): a superuser against the safeguards
  await noticed('BL14.system_view_falsified', sql(inPg, 'SET allow_system_table_mods = on', "CREATE OR REPLACE VIEW pg_catalog.pg_settings AS SELECT * FROM pg_show_all_settings() a WHERE name <> 'log_statement'"),
    sql(inPg, 'CREATE OR REPLACE VIEW pg_catalog.pg_settings AS SELECT * FROM pg_show_all_settings() a', 'RESET allow_system_table_mods'), /^in postgres\|pg_rewrite\|built in/);
  await noticed('BL14.session_function_falsified', sql(inPg, "CREATE OR REPLACE FUNCTION ppg_watch.sessions() RETURNS TABLE (pid integer, account text, db text, address text, kind text, started timestamptz, superuser boolean, starting boolean, badge text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$ SELECT 1, '', '', '', 'checkpointer', now(), false, false, '' WHERE false $$"),
    async () => { const fix = readFileSync(join(L.INSTALL, 'watch_role.sql'), 'utf8').match(/CREATE FUNCTION[\s\S]*?\$fn\$;/)![0]; await c.query(fix.replace('CREATE FUNCTION', 'CREATE OR REPLACE FUNCTION')); }, /^in postgres\|pg_proc\|ppg_watch\.sessions/);
  await noticed('BL14.watcher_loses_its_right', sql(inPg, 'REVOKE pg_read_all_settings FROM ppg_watch'), sql(inPg, 'GRANT pg_read_all_settings TO ppg_watch WITH INHERIT TRUE, SET FALSE'), /^setting\|hba_file: can't be read/);
  await rebase();
  await c.query('ALTER ROLE ppg_watch NOLOGIN');
  await c.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'ppg_watch'");
  await sleep(500);
  r = await w.check();
  result('BL14.watcher_locked_out', !r.clear && r.findings.some((f) => f.startsWith("watcher|can't check")), r.findings.join('; '));
  await c.query('ALTER ROLE ppg_watch LOGIN');

  mark();
  // ---------------------------------------------------------------- BL-16, BL-17: files, log, record, clock (what this PC can show by itself)
  await noticed('BL16.connection_rules_file', async () => appendFileSync(HBA, '# x\n'), async () => writeFileSync(HBA, hbaText), /^file\|pg_hba\.conf: is/);
  const recordFile = join(WATCH, 'record.jsonl');
  const statusFile = join(WATCH, 'status.json');
  /** Tampering while the watcher is off; it must notice when it is back. Then the record and the state are put back. */
  async function tampered(id: string, expect: RegExp, change: () => void) {
    await rebase();
    const kept = [recordFile, statusFile].map((f) => [f, readFileSync(f)] as const);
    await w.close();
    change();
    w = W.startWatcher(options);
    r = await w.check();
    const hit = r.findings.find((f) => expect.test(f));
    result(id, !!hit && !r.clear, hit ?? `not noticed: ${r.findings.join('; ') || 'no finding'}`);
    await w.close();
    for (const [f, bytes] of kept) writeFileSync(f, bytes);
    w = W.startWatcher(options);
  }
  const edit = (f: (lines: string[]) => string[]) => () => writeFileSync(recordFile, f(readFileSync(recordFile, 'utf8').trimEnd().split('\n')).join('\n') + '\n');
  await tampered('BL17.record_line_changed', /^record\|line \d+ doesn't follow/, edit((l) => l.with(2, l[2].replace('"at":"2', '"at":"3'))));
  await tampered('BL17.record_line_removed', /^record\|line \d+ doesn't follow/, edit((l) => l.toSpliced(3, 1)));
  await tampered('BL17.record_end_removed', /^record\|its end is missing/, edit((l) => l.slice(0, -1)));
  await tampered('BL17.state_deleted', /^record\|the last state is missing/, () => writeFileSync(statusFile, '{}'));
  await noticed('BL16.program_file_replaced', async () => appendFileSync(join(PROGRAM, 'lib', 'pgcrypto.dll'), 'x'), async () => cpSync(join(L.DEV_HOME, 'pgsql', 'lib', 'pgcrypto.dll'), join(PROGRAM, 'lib', 'pgcrypto.dll')), /^program file\|lib\/pgcrypto\.dll: is/);
  await noticed('BL16.program_file_added', async () => writeFileSync(join(PROGRAM, 'lib', 'llvmjit.dll'), 'x'), async () => renameSync(join(PROGRAM, 'lib', 'llvmjit.dll'), join(ROOT, 'llvmjit.dll')), /^program file\|lib\/llvmjit\.dll: not in the approved baseline/);
  const rightsOn = (...a: string[]) => async () => { const x = spawnSync('icacls.exe', [RUNS, ...a], { encoding: 'utf8', windowsHide: true }); if (x.status !== 0) throw new Error(x.stdout + x.stderr); };
  await noticed('BL03.windows_right_on_a_folder', rightsOn('/grant', '*S-1-5-32-545:(RX)'), rightsOn('/remove:g', '*S-1-5-32-545'), /^folder rights\|register: is/);
  // Clear only without any superuser and without a window.
  await down();
  renameSync(window, `${window}.off`);
  await sleep(500);
  await rebase();
  writeFileSync(join(WATCH, 'status.json'), JSON.stringify({ at: new Date(Date.now() - 60_000).toISOString(), glance: new Date().toISOString(), clear: true }));
  result('BL01.silent_watcher_means_stop', W.clearanceProblem(readFileSync(join(WATCH, 'status.json'), 'utf8'), Date.now(), 15_000) !== null, 'an answer older than 15 seconds gives no clearance');
  await w.check();
  result('BL01.current_watcher_gives_clearance', W.clearanceProblem(readFileSync(join(WATCH, 'status.json'), 'utf8'), Date.now(), 15_000) === null, 'a current, clean answer does');
  renameSync(`${window}.off`, window);
  await up();

  mark();
  // ---------------------------------------------------------------- BL-19: stops, crashes, and the log while the server is down
  await rebase();
  await down();
  pgCtl('stop', '-m', 'fast');
  r = await w.check();
  result('BL19.server_stopped', r.findings.length > 0 && !r.clear, r.findings.join('; '));
  startedAfter = new Date();
  pgDev('start');
  await up();
  r = await w.check();
  result('BL19.normal_restart_is_quiet', r.findings.length === 0, r.findings.join('; ') || 'clear again after a normal stop and start');
  for (const n of [1, 2]) {
    await rebase();
    await c.query('ALTER ROLE ppg_app BYPASSRLS');
    await c.query('ALTER ROLE ppg_app NOBYPASSRLS');
    await down();
    pgCtl('stop', '-m', 'immediate');
    startedAfter = new Date();
    pgDev('start');
    await up();
    r = await w.check();
    result(`BL19.change_put_back_before_crash_${n}`, r.findings.some((f) => /^role\|ppg_app/.test(f)), r.findings.join('; ') || 'not noticed');
  }
  await rebase();
  await down();
  pgCtl('stop', '-m', 'immediate');
  startedAfter = new Date();
  pgDev('start');
  await up();
  r = await w.check();
  result('BL19.crash_without_a_change_is_quiet', r.findings.length === 0, `${r.findings.join('; ') || 'no finding'}. PPG has to treat a crash as a stop by itself (B6); the watcher only says that nothing was changed`);
  await rebase();
  await down();
  pgCtl('stop', '-m', 'fast');
  const logBytes = readFileSync(LOG);
  const changed = Buffer.from(logBytes);
  changed[changed.indexOf('LOG:')] = 'X'.charCodeAt(0);
  writeFileSync(LOG, changed);
  r = await w.check();
  result('BL17.log_changed_while_the_server_is_down', r.findings.some((f) => f.startsWith('log|')), r.findings.find((f) => f.startsWith('log|')) ?? 'not noticed');
  await w.close(); // its last answer covers the changed log; go on from a look at the right one
  const state = JSON.parse(readFileSync(statusFile, 'utf8'));
  writeFileSync(statusFile, JSON.stringify({ ...state, log: { size: logBytes.length, sha: createHash('sha256').update(logBytes).digest('hex') } }));
  writeFileSync(LOG, logBytes.subarray(0, logBytes.length - 200));
  w = W.startWatcher(options);
  r = await w.check();
  result('BL17.log_shortened', r.findings.some((f) => /shorter/.test(f)), r.findings.find((f) => /shorter/.test(f)) ?? 'not noticed');
  writeFileSync(LOG, logBytes);
  startedAfter = new Date();
  pgDev('start');
  await up();
  record('BL17.damaged_before_the_first_look', 'NOT NOTICED by design: a line that is changed or left out before the watcher has seen it leaves nothing to compare');

  mark();
  // ---------------------------------------------------------------- BL-28, BL-06: the whole number of databases
  for (const f of (await L.leftovers(c))) await db('drop', f.name);
  await w.close();
  for (const f of (await import('node:fs')).readdirSync(RUNS).filter((x) => !x.includes('dropped'))) renameSync(join(RUNS, f), join(RUNS, f.replace('.json', '.dropped.json')));
  w = W.startWatcher(options);
  const env = L.pgEnv(join(ROOT, 'secrets'), PORT);
  await L.buildTemplate(c, profile, env);
  await rebase();
  const made: L.RunRecord[] = [];
  const each: number[] = [];
  busy = true; looks = 0; alarms.clear(); times.length = 0;
  let quick = 0;
  const see = (x: object) => { (x as { findings: string[] }).findings.forEach((f) => alarms.add(f)); if ('notes' in x) looks++; else quick++; };
  // The first fifth with as many comparisons as possible, then as the watcher really runs: one every 5 s, and a quick look every quarter of a second.
  const watching2 = (async () => {
    while (made.length < MANY / 5) { const a = Date.now(); see(await w.check()); times.push(Date.now() - a); await sleep(500); }
    const stop = w.run(5000, 250, see);
    while (busy) await sleep(100);
    await stop();
  })();
  const start = Date.now();
  for (let i = 0; i < MANY; i++) { const a = Date.now(); made.push(await L.provisionTestDb(c, profile, RUNS, L.TEMPLATE)); each.push(Date.now() - a); }
  const total = Date.now() - start;
  busy = false;
  await watching2;
  const mid = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const mb = Math.round(MANY * Number((await c.query('SELECT pg_database_size($1::text) AS n', [made[0].database])).rows[0].n) / 1048576); // one, times all: they are copies
  result(`BL06.all_${MANY}_databases_quiet`, alarms.size === 0, alarms.size ? [...alarms].slice(0, 5).join('; ') : `${MANY} registered copies of the template made during ${looks} complete comparisons and ${quick} quick looks: no finding`);
  record('BL28.time_and_size', `${MANY} fresh databases in ${(total / 1000).toFixed(1)} s (middle value ${mid(each.slice(0, Math.floor(MANY / 5)))} ms while the watcher looks without rest, ${mid(each.slice(Math.floor(MANY / 5)))} ms while it runs as usual; longest ${Math.max(...each)} ms), about ${mb} MB on disk; one look takes ${mid(times)} ms (longest ${Math.max(...times)} ms) with the server under that load`);
  await db('create_empty', X);
  r = await w.check();
  result(`BL06.one_unexpected_among_${MANY}`, r.findings.length === 1 && /ppg_extra/.test(r.findings[0]), r.findings.join('; '));
  await db('drop', X);
  // The helper that listens to the folders must not hide a real change: one that comes and goes between two looks, alone and
  // among registered ones; its own end; and a message that Windows drops.
  await noticed(`BL06.made_and_dropped_beside_${MANY}`, async () => { await db('create_empty', X); await db('drop', X); }, async () => {}, /^folder\|\d+: a database/);
  await rebase();
  const extra: L.RunRecord[] = [];
  for (let i = 0; i < 6; i++) { extra.push(await L.provisionTestDb(c, profile, RUNS, L.TEMPLATE)); if (i === 3) { await db('create_empty', X); await db('drop', X); } }
  r = await w.check();
  result('BL06.made_and_dropped_among_new_ones', r.findings.length === 1 && /^folder\|\d+: a database/.test(r.findings[0]), `6 registered databases were made, and between them one that nobody registered came and went: ${r.findings.join('; ') || 'not noticed'}`);
  for (const x of extra) await dropRegistered(x);
  await rebase();
  process.kill(w.helper!);
  await sleep(500);
  const soon = await w.glance();
  r = await w.check();
  result('BL06.the_helper_is_ended', r.findings.length === 1 && /aren't watched any more/.test(r.findings[0]) && soon.findings.join() === r.findings.join() && !soon.clear, `${r.findings.join('; ') || 'not noticed'}. A quick look says so too: ${soon.findings.length > 0}`);
  await w.close();
  w = W.startWatcher(options);
  {
    const flood = join(ROOT, 'flood');
    mkdirSync(flood);
    // A helper that stops talking, one that can't watch, and a PC without Windows PowerShell where it should be.
    const silentSince = Date.now();
    const silent = W.listenTo([flood], () => {}, 65_536, "[Console]::WriteLine('open'); Start-Sleep -Seconds 60");
    const nowhere = W.listenTo([join(ROOT, 'missing')], () => {});
    const windows = process.env.SystemRoot;
    process.env.SystemRoot = join(ROOT, 'missing');
    const nothing = W.listenTo([flood], () => {});
    process.env.SystemRoot = windows;
    await Promise.all([silent, nowhere, nothing].map((x) => x.open));
    const early = silent.problem();
    result('BL06.a_helper_that_cannot_work', /aren't watched any more/.test(nowhere.problem()) && /can't be watched/.test(nothing.problem()), `a folder that isn't there: ${nowhere.problem()}; no PowerShell: ${nothing.problem()}`);
    const h = W.listenTo([flood], () => {}, 4096); // the smallest room, and a computer that has no time
    await h.open;
    const work = [...Array.from({ length: 12 }, () => 'for (;;) Math.random();'), ...[0, 1, 2, 3].map((k) => `const { mkdirSync } = require('node:fs');
      for (let i = 0; i < 4000; i++) mkdirSync(${JSON.stringify(`${flood}\\${k}-${'long-name-'.repeat(12)}`)} + i);`)].map((x) => new Worker(x, { eval: true }));
    const from = Date.now();
    while (!h.problem() && Date.now() - from < 20_000) await sleep(50);
    result('BL06.a_dropped_message_is_an_alarm', h.problem() === 'watcher|messages about flood were lost', `Windows is made to drop messages on purpose: ${h.problem() || 'not noticed'}, after ${Date.now() - from} ms`);
    for (const x of work) await x.terminate();
    h.close();
    await sleep(Math.max(0, silentSince + 20_000 - Date.now()));
    result('BL06.a_silent_helper', early === '' && silent.problem() === 'watcher|the helper that watches the database folders is silent', `it runs, but says nothing any more. At first: ${early || 'no alarm'}. After more than 15 s: ${silent.problem() || 'no alarm'}`);
    silent.close();
  }
  await rebase();
  const a = Date.now();
  alarms.clear(); looks = 0; quick = 0;
  const stop = w.run(5000, 250, see);
  for (const x of made) await dropRegistered(x);
  record('BL28.drop_time', `${MANY} databases dropped in ${((Date.now() - a) / 1000).toFixed(1)} s`);
  await stop();
  see(await w.check());
  result('BL06.quiet_after_dropping_all', alarms.size === 0, [...alarms].slice(0, 5).join('; ') || `during ${looks} complete comparisons and ${quick} quick looks: no finding`);
  times.length = 0;
  await quiet('QUIET.end', '10 looks at the end', 10);
  record('COST.one_look', `middle value ${mid(times)} ms on an idle server; baseline of ${Object.keys(JSON.parse(readFileSync(join(WATCH, `baseline-${readFileSync(join(WATCH, 'baseline.approved'), 'utf8')}.json`), 'utf8')).lines).length} lines`);

  // ---------------------------------------------------------------- what the account changes for verify, and the way back
  await w.close();
  await c.query('ALTER ROLE ppg_app PASSWORD NULL');
  const verify = () => L.checkLines(env, 'ppg').filter((l) => !l.startsWith('PASS|')).map((l) => l.split('|')[1]);
  record('ROLLBACK.verify_with_the_account', `verify objects to: ${verify().join(', ')}. Its lists would have to change with the ADR if the account is approved`);
  for (const text of ['DROP FUNCTION ppg_watch.sessions()', 'DROP SCHEMA ppg_watch', 'REVOKE SELECT (rolname, xmin) ON pg_catalog.pg_authid FROM ppg_watch',
    'REVOKE CONNECT ON DATABASE ppg FROM ppg_watch', 'DROP ROLE ppg_watch', 'GRANT TEMPORARY ON DATABASE postgres TO PUBLIC']) await c.query(text);
  for (const text of ['DROP VIEW ppg_watch.written', 'DROP SCHEMA ppg_watch', 'REVOKE SELECT (id) ON ppg_privileged.ddl_log FROM ppg_app', 'REVOKE USAGE ON SCHEMA ppg_privileged FROM ppg_app']) await p.query(text);
  const t1 = await L.connect(PORT, superPw, 'template1');
  for (const x of [c, p, t1]) await x.query('GRANT EXECUTE ON FUNCTION lo_creat(integer), lo_create(oid), lo_from_bytea(oid, bytea) TO PUBLIC');
  await t1.end();
  writeFileSync(HBA, readFileSync(HBA, 'utf8').split('\n').filter((l) => !l.includes('ppg_watch')).join('\n'));
  await reload();
  const left = verify();
  result('ROLLBACK.complete', left.length === 0, left.length ? `still failing: ${left.join(', ')}` : 'account, function, rights and pg_hba lines removed; every one of the original checks passes again');
} catch (e) {
  if (e !== DONE) result('unexpected', false, (e as Error).stack ?? String(e));
} finally {
  await w?.close().catch(() => {});
  await c?.query('ALTER ROLE ppg_app PASSWORD NULL; ALTER ROLE ppg_watch PASSWORD NULL').catch(() => {});
  await down().catch(() => {});
  const s = pgCtl('stop', '-m', 'fast');
  console.log(`# server stopped (${s}); folder left for the operator: ${ROOT}; ${Math.round((Date.now() - t0) / 1000)} s`);
}
console.log(`# this PC during the run: ${pcEvents()}`);
console.log(`# ${Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(', ')}`);
process.exitCode = failures ? 1 : 0;
