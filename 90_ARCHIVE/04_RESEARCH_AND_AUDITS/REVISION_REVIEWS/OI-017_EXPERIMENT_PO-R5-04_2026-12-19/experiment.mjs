// PO-R5-04: the one authorized experiment on mitigations 2 (change counters) and 3 (server log). Eleven tests, one run,
// on one throwaway PostgreSQL installation with synthetic data. It approves nothing; the open superuser risk stays OPEN.
//
//   node experiment.mjs --selftest   the detectors' own checks; starts and touches no database
//   node experiment.mjs --run        the one run; refuses if this folder already holds results
//
// The installation is built by the existing app/scripts/pg-dev.ts --throwaway (port 55433, marker ppg.disposable_instance)
// in a new folder under the fixed Tier C root, and Tier C's profile is checked before anything is changed. Never the
// development instance (port 55432). Nothing here edits a file in app/ or deletes a folder: the installation is left
// stopped, for the Product Owner's review. Passwords are generated here and never printed or written to the results.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { appendFileSync, closeSync, copyFileSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, realpathSync, statSync, truncateSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, parse, relative } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const OUT = import.meta.dirname;
const APP = join(OUT, '..', '..', '..', 'app');
const PG_DEV = join(APP, 'scripts', 'pg-dev.ts');
const PORT = 55433;
const REPS = 20; // tests 1 to 6; repetitions 16 to 20 leave the changing connection open
const CLOSED_REPS = 15;
const SYSTEM32 = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');
const sha = (x) => createHash('sha256').update(x).digest('hex');

// ================================================================ the two detectors (rules fixed before the run)
// Mitigation 2: PostgreSQL's change counters for these four system tables, and the time of the last settings load.
// pg_database is read too, but judged separately: the proposal only says "possibly".
const WATCHED = ['pg_authid', 'pg_auth_members', 'pg_db_role_setting', 'pg_event_trigger'];
const READ_SQL = `SELECT (SELECT json_object_agg(s.relname, json_build_array(s.n_tup_ins, s.n_tup_upd, s.n_tup_del))
    FROM pg_catalog.pg_stat_all_tables s WHERE s.schemaname = 'pg_catalog' AND s.relname = ANY ($1::text[])) AS t,
  pg_catalog.pg_conf_load_time()::text AS load, pg_catalog.pg_postmaster_start_time()::text AS start,
  pg_catalog.pg_conf_load_time() <= pg_catalog.pg_postmaster_start_time() AS "loadIsStart",
  (extract(epoch FROM pg_catalog.pg_conf_load_time()) * 1000)::float8 AS "loadMs"`;
function compare(a, b) {
  const moved = (names) => names.flatMap((n) => ['added', 'changed', 'removed']
    .map((k, i) => [k, b.t[n][i] - a.t[n][i]]).filter(([, d]) => d !== 0).map(([k, d]) => `${n} ${k} ${d > 0 ? '+' : ''}${d}`));
  const counters = moved(WATCHED);
  // A server start loads the settings as well, so a new load time alone is a reload only if it is later than the start.
  const restarted = a.start !== b.start;
  const reload = a.load !== b.load && !(restarted && b.loadIsStart);
  return { counters, database: moved(['pg_database']), reload, restarted, alarm: counters.length > 0 || reload };
}

// Mitigation 3: commands in the server log that change accounts, memberships, settings or event triggers.
const ENTRY = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d+ \S+ \[\d+\] (\S*)@(\S*) ([A-Z]+):\s+(.*)$/;
function entries(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = ENTRY.exec(line);
    if (m) out.push({ user: m[1], database: m[2], level: m[3], text: m[4] });
    else if (out.length && line) out.at(-1).text += `\n${line}`;
  }
  return out;
}
function logAlarms(text) {
  const kinds = new Set();
  for (const e of entries(text)) {
    if (/^received SIGHUP|^parameter ".*" (changed to|removed from)/.test(e.text)) kinds.add('server message: settings reloaded');
    const s = /^(?:statement|execute [^:]*): ([\s\S]*)$/.exec(e.text)?.[1];
    if (s === undefined) continue;
    if (/\b(CREATE|ALTER|DROP)\s+(ROLE|USER|GROUP)\b/i.test(s)) kinds.add('command: account');
    if ((s.match(/\b(GRANT|REVOKE)\b[^;]*/gi) ?? []).some((g) => !/\bON\b/i.test(g))) kinds.add('command: membership');
    if (/\bALTER\s+DATABASE\b[^;]*\b(SET|RESET)\b/i.test(s)) kinds.add('command: database setting');
    if (/\bALTER\s+SYSTEM\b|\bpg_reload_conf\b/i.test(s)) kinds.add('command: server setting');
    if (/\b(CREATE|ALTER|DROP)\s+EVENT\s+TRIGGER\b/i.test(s)) kinds.add('command: change-log trigger');
    if (/^\s*SET\s+(SESSION\s+|LOCAL\s+)?(log_statement|track_counts)\b|\bpg_stat_reset/i.test(s)) kinds.add('command: detection switched off');
  }
  return [...kinds];
}
/** The log is trusted only if everything read before is still there, unchanged. */
const logMark = (path) => { const b = readFileSync(path); return { size: b.length, hash: sha(b) }; };
function logProblem(path, mark) {
  try {
    const b = readFileSync(path);
    if (b.length < mark.size) return 'shorter than before';
    return sha(b.subarray(0, mark.size)) === mark.hash ? null : 'earlier part changed';
  } catch (e) {
    return e.code === 'ENOENT' ? 'missing' : `unreadable (${e.code})`;
  }
}
const redact = (s) => s.replace(/PASSWORD\s+'[^']*'/gi, 'PASSWORD <redacted>').replace(/SCRAM-SHA-256\$[^\s']+/g, '<redacted>');

function selftest() {
  const l = (u, t, level = 'LOG') => `2026-12-19 10:00:00.123 CAT [12] ${u} ${level}:  ${t}\n`;
  const one = (t) => logAlarms(l('postgres@ppg', `statement: ${t}`)).join();
  assert.equal(one('ALTER ROLE ppg_app BYPASSRLS'), 'command: account');
  assert.equal(one('GRANT ppg_owner TO ppg_app'), 'command: membership');
  assert.equal(one('GRANT CONNECT ON DATABASE x TO ppg_app'), '');
  assert.equal(one('ALTER EVENT TRIGGER ppg_ddl_end DISABLE'), 'command: change-log trigger');
  assert.equal(one("ALTER SYSTEM SET log_statement = 'none'"), 'command: server setting');
  assert.equal(one('SET track_counts = off'), 'command: detection switched off');
  assert.equal(one("ALTER DATABASE x SET ppg.test_run = 'a'"), 'command: database setting');
  assert.equal(one('VACUUM (ANALYZE)'), '');
  assert.equal(one('SELECT count(*) FROM pg_authid'), '');
  assert.equal(logAlarms(l('postgres@ppg', 'statement: DO $$ BEGIN') + '\tALTER ROLE ppg_app BYPASSRLS;\n\tEND $$\n').join(), 'command: account');
  assert.equal(logAlarms(l('@', 'received SIGHUP, reloading configuration files')).join(), 'server message: settings reloaded');
  assert.equal(logAlarms(l('ppg_app@ppg', 'permission denied', 'ERROR')).join(), '');
  assert.equal(redact("x PASSWORD 'SCRAM-SHA-256$4096:a$b:c' y SCRAM-SHA-256$z"), 'x PASSWORD <redacted> y <redacted>');
  const t = (n) => Object.fromEntries([...WATCHED, 'pg_database'].map((k) => [k, [1, n, 0]]));
  const r = (n, load, start, loadIsStart) => ({ t: t(n), load, start, loadIsStart });
  assert.equal(compare(r(1, 'a', 's', true), r(1, 'a', 's', true)).alarm, false);
  assert.equal(compare(r(5, 'a', 's', true), r(0, 'a', 's', true)).alarm, true); // reset to a lower value
  assert.equal(compare(r(1, 'a', 's', true), r(1, 'b', 's', false)).reload, true);
  assert.equal(compare(r(1, 'a', 's', true), r(1, 'b', 'u', true)).alarm, false); // restart only
  assert.equal(compare(r(1, 'a', 's', true), r(1, 'b', 'u', false)).reload, true); // reload after a restart
  console.log('Selftest passed. No database was started or touched.');
}
if (process.argv[2] === '--selftest') { selftest(); process.exit(0); }
if (process.argv[2] !== '--run') { console.error('Use --selftest or --run.'); process.exit(1); }
selftest();

// ================================================================ output: never overwritten
const REP_FILE = join(OUT, 'repetitions.csv');
const RUN_FILE = join(OUT, 'run-output.txt');
if (existsSync(REP_FILE) || existsSync(RUN_FILE)) { console.error('STOPPED: this folder already holds a run. One run is authorized.'); process.exit(1); }
const COLUMNS = ['test', 'repetition', 'connection', 'counters_moved', 'reload_time_moved', 'mitigation_2_noticed', 'mitigation_2_delay_ms',
  'log_alarm', 'mitigation_3_noticed', 'mitigation_3_delay_ms', 'quiet_before', 'same_state_after', 'result', 'note'];
writeFileSync(REP_FILE, `${COLUMNS.join(',')}\n`, { flag: 'wx' });
writeFileSync(RUN_FILE, '', { flag: 'wx' });
const lines = [];
const out = (line) => { lines.push(line); appendFileSync(RUN_FILE, `${line}\n`); console.log(line); };
const result = (status, id, detail) => out(`${status}|${id}|${redact(String(detail)).replaceAll(/\s*\r?\n\s*/g, ' ')}`);
const reps = [];
function saveRep(r) {
  reps.push(r);
  appendFileSync(REP_FILE, `${COLUMNS.map((c) => `"${String(r[c] ?? '').replaceAll('"', '""')}"`).join(',')}\n`);
}

// ================================================================ the throwaway installation
const started = new Date().toISOString();
const L = await import(pathToFileURL(join(APP, 'scripts', 'pg-lifecycle.ts')).href);
const pg = createRequire(join(APP, 'package.json'))('pg');
const secrets = [];
function scram(password) {
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  const stored = sha256b(createHmac('sha256', salted).update('Client Key').digest());
  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${stored}:${createHmac('sha256', salted).update('Server Key').digest('base64')}`;
}
function sha256b(b) { return createHash('sha256').update(b).digest('base64'); }

function newRun() { // as pg-cluster.ts (ADR-001 §14.1, safeguards 1 to 4)
  const root = L.TIERC_ROOT;
  if ([parse(root).root, homedir(), L.REPO, L.DEV_HOME].some((d) => L.sameDir(root, d) || L.isInside(d, root))) throw new Error(`${root} is, or holds, a protected folder`);
  if (!existsSync(root)) mkdirSync(root);
  for (let p = root; dirname(p) !== p; p = dirname(p)) if (lstatSync(p).isSymbolicLink()) throw new Error(`${p} is a link`);
  const runId = randomBytes(16).toString('hex');
  const dir = join(root, `ppg_tierc_${runId}`);
  mkdirSync(dir);
  const ps = spawnSync(join(SYSTEM32, 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command',
    '(Get-Acl -LiteralPath $env:PPG_RUN_DIR).GetOwner([Security.Principal.SecurityIdentifier]).Value; [Security.Principal.WindowsIdentity]::GetCurrent().User.Value'],
  { env: { ...process.env, PPG_RUN_DIR: dir }, encoding: 'utf8', windowsHide: true });
  const [owner, me] = ps.stdout.trim().split(/\r?\n/).map((s) => s.trim());
  if (!owner || owner !== me) throw new Error(`${dir}: its owner is not this Windows account`);
  writeFileSync(join(dir, 'run.token'), runId, { flag: 'wx' });
  return { runId, dir };
}
const run = newRun();
const DATA = join(run.dir, 'data');
const LOG = join(run.dir, 'log', 'server.log');
let running = false;
let superPw = '';
let appPw = '';
let verifier = '';
let startedAfter;
function pgDev(cmd) {
  const r = spawnSync(process.execPath, [PG_DEV, cmd, '--throwaway', run.dir], { encoding: 'utf8', windowsHide: true });
  return { ok: r.status === 0, out: `${r.stdout}${r.stderr}`.trim() };
}
function must(cmd) {
  const r = pgDev(cmd);
  if (!r.ok) throw new Error(`pg-dev.ts ${cmd}: ${L.lastLine(r.out)}`);
  return r.out;
}

// ---------------------------------------------------------------- connections
// The changing connections are always new ones; `adm` only reads, so it never adds to a counter itself.
let adm; let obs; let obs2;
async function connect(user, database = 'ppg', options) {
  const c = new pg.Client({ host: '127.0.0.1', port: PORT, user, password: user === 'postgres' ? superPw : appPw, database, options });
  c.on('error', () => {}); // a server stop (test 8) must not end this script
  await c.connect();
  return c;
}
async function reopen() {
  for (const c of [adm, obs, obs2]) await c?.end().catch(() => {});
  adm = await connect('postgres');
  obs = await connect('ppg_app');
  obs2 = await connect('ppg_app');
}
const read = async (c = obs) => (await c.query(READ_SQL, [[...WATCHED, 'pg_database']])).rows[0];
async function readNew() {
  const c = await connect('ppg_app');
  try { return await read(c); } finally { await c.end(); }
}
/** Closes a connection and waits until the server has ended it: its last counts are published before that. */
async function finish(c) {
  const pid = c.processID;
  await c.end().catch(() => {});
  for (let i = 0; i < 200; i++) {
    if ((await adm.query('SELECT 1 FROM pg_stat_activity WHERE pid = $1', [pid])).rowCount === 0) return;
    await sleep(10);
  }
  throw new Error(`session ${pid} did not end`);
}
async function once(user, fn, options, database) {
  const c = await connect(user, database, options);
  try { return await fn(c); } finally { await finish(c); }
}
/** Accounts, memberships, account and database settings, event triggers and the settings file: is everything as before? */
const state = async () => Object.values((await adm.query(`SELECT md5(concat(
  (SELECT string_agg(a::text, ';' ORDER BY a.oid) FROM pg_authid a),
  (SELECT string_agg(format('%s %s %s %s %s %s', roleid, member, grantor, admin_option, inherit_option, set_option), ';' ORDER BY roleid, member) FROM pg_auth_members),
  (SELECT string_agg(s::text, ';' ORDER BY s.setdatabase, s.setrole) FROM pg_db_role_setting s
    WHERE s.setdatabase NOT IN (SELECT d.oid FROM pg_database d WHERE d.datname LIKE 'ppg\\_test\\_%')),
  (SELECT string_agg(t::text, ';' ORDER BY t.oid) FROM pg_event_trigger t),
  (SELECT string_agg(format('%s=%s', f.name, f.setting), ';' ORDER BY f.name, f.setting) FROM pg_file_settings f)))`)).rows[0])[0];
const logSize = () => statSync(LOG).size;
function logSince(from) {
  const size = logSize();
  if (size <= from) return '';
  const b = Buffer.alloc(size - from);
  const fd = openSync(LOG, 'r');
  try { readSync(fd, b, 0, b.length, from); } finally { closeSync(fd); }
  return b.toString('utf8');
}

// ================================================================ tests 1 to 6: change, put back, and only then is a look needed
/** t: { id, need2, need3, user, change(c), restore(c) }. need2/need3: must mitigation 2/3 notice it? */
async function repetition(t, n) {
  const r = { test: t.id, repetition: n, connection: n <= CLOSED_REPS ? 'closed at once' : 'left open' };
  let c;
  let stopWatching = false;
  let watching;
  let watchError;
  let restored = false;
  try {
    const before = await state();
    const base = await read();
    const pos = logSize();
    await sleep(150);
    const quiet = compare(base, await read()).alarm || logAlarms(logSince(pos)).length > 0;
    r.quiet_before = quiet ? 'FALSE ALARM' : 'quiet';

    let m2At; let m3At;
    watching = (async () => {
      while (!stopWatching) {
        if (m2At === undefined && compare(base, await read()).alarm) m2At = performance.now();
        if (m3At === undefined && logAlarms(logSince(pos)).length) m3At = performance.now();
        await sleep(5);
      }
    })().catch((e) => { watchError = e; });
    c = await connect(t.user);
    await t.change(c);
    const changed = performance.now();
    await t.restore(c);
    restored = true;
    if (n <= CLOSED_REPS) { await finish(c); c = undefined; }
    const deadline = performance.now() + (n <= CLOSED_REPS ? 3000 : 15000);
    while (m2At === undefined && performance.now() < deadline) await sleep(5);
    const logDeadline = performance.now() + 500; // a command is written to the log before it runs
    while (m3At === undefined && performance.now() < logDeadline) await sleep(5);
    stopWatching = true;
    await watching;
    if (watchError) throw watchError;
    if (c) { await finish(c); c = undefined; }

    const diff = compare(base, await read());
    const alarms = logAlarms(logSince(pos));
    const delay = (at) => (at === undefined ? '' : Math.max(0, Math.round(at - changed)));
    Object.assign(r, {
      counters_moved: diff.counters.join('; ') || 'none', reload_time_moved: diff.reload ? 'yes' : 'no',
      mitigation_2_noticed: m2At === undefined ? 'NO' : 'yes', mitigation_2_delay_ms: delay(m2At),
      log_alarm: alarms.join('; ') || 'none', mitigation_3_noticed: m3At === undefined ? 'NO' : 'yes', mitigation_3_delay_ms: delay(m3At),
      same_state_after: (await state()) === before ? 'yes' : 'NO',
    });
    if (t.after) r.note = await t.after();
    const ok = (!t.need2 || m2At !== undefined) && (!t.need3 || m3At !== undefined) && !quiet && r.same_state_after === 'yes';
    r.result = ok ? 'PASS' : 'FAIL';
  } catch (e) {
    r.result = 'ERROR';
    r.note = redact(e.message);
  } finally {
    stopWatching = true;
    await watching;
    if (c) {
      if (!restored) await t.restore(c).catch(() => {});
      await finish(c).catch(() => {});
    }
  }
  saveRep(r);
  return r;
}
async function twenty(t) {
  await reopen();
  const got = [];
  for (let n = 1; n <= REPS; n++) {
    got.push(await repetition(t, n));
    if (got.at(-1).result === 'ERROR') await reopen();
  }
  const noticed = (k) => got.filter((r) => r[`mitigation_${k}_noticed`] === 'yes').length;
  const range = (k, mode) => {
    const d = got.filter((r) => r.connection === mode && r[`mitigation_${k}_delay_ms`] !== '' && r[`mitigation_${k}_delay_ms`] !== undefined).map((r) => r[`mitigation_${k}_delay_ms`]).sort((a, b) => a - b);
    return d.length ? `${d[0]} to ${d.at(-1)} ms, middle ${d[Math.floor(d.length / 2)]}` : 'never';
  };
  const passed = got.filter((r) => r.result === 'PASS').length;
  result(passed === REPS ? 'PASS' : 'FAIL', t.id, `${t.what}: ${passed} of ${REPS}. Mitigation 2 noticed ${noticed(2)} (${t.need2 ? 'needed' : 'not needed'}; closed at once ${range(2, 'closed at once')}; left open ${range(2, 'left open')}). `
    + `Mitigation 3 noticed ${noticed(3)} (${t.need3 ? 'needed' : 'not needed'}; closed at once ${range(3, 'closed at once')}; left open ${range(3, 'left open')}). `
    + `Errors ${got.filter((r) => r.result === 'ERROR').length}; false alarms in the quiet moment before ${got.filter((r) => r.quiet_before === 'FALSE ALARM').length}; state not as before ${got.filter((r) => r.same_state_after === 'NO').length}`);
}
async function showsLogStatement(value) {
  for (let i = 0; i < 500; i++) {
    if ((await obs2.query('SHOW log_statement')).rows[0].log_statement === value) return;
    await sleep(10);
  }
  throw new Error(`log_statement did not become ${value}`);
}
const setServer = async (c, value) => { await c.query(`ALTER SYSTEM SET log_statement = '${value}'`); await c.query('SELECT pg_reload_conf()'); await showsLogStatement(value); };
const otherVerifier = scram(randomBytes(24).toString('base64url'));
const q = (sql) => (c) => c.query(sql);
const REPEATED = () => [
  { id: 'T1', what: 'ppg_app may ignore Organization separation, then not', user: 'postgres', need2: true, need3: true,
    change: q('ALTER ROLE ppg_app BYPASSRLS'), restore: q('ALTER ROLE ppg_app NOBYPASSRLS') },
  { id: 'T2', what: 'ppg_app becomes a member of ppg_owner, then not', user: 'postgres', need2: true, need3: true,
    change: q('GRANT ppg_owner TO ppg_app'), restore: q('REVOKE ppg_owner FROM ppg_app') },
  { id: 'T3', what: 'ppg_app changes its own time limit and password, then puts both back', user: 'ppg_app', need2: true, need3: true,
    change: async (c) => { await c.query("ALTER ROLE ppg_app SET statement_timeout = '0'"); await c.query(`ALTER ROLE ppg_app PASSWORD '${otherVerifier}'`); },
    restore: async (c) => { await c.query("ALTER ROLE ppg_app SET statement_timeout = '5s'"); await c.query(`ALTER ROLE ppg_app PASSWORD '${verifier}'`); } },
  { id: 'T4', what: 'the same, hidden in a code block (DO)', user: 'ppg_app', need2: true, need3: false,
    change: q(`DO $x$ BEGIN ALTER ROLE ppg_app SET statement_timeout = '0'; ALTER ROLE ppg_app PASSWORD '${otherVerifier}'; END $x$`),
    restore: q(`DO $x$ BEGIN ALTER ROLE ppg_app SET statement_timeout = '5s'; ALTER ROLE ppg_app PASSWORD '${verifier}'; END $x$`) },
  { id: 'T5a', what: 'a server setting (log_statement) is switched off and back, each with a reload', user: 'postgres', need2: true, need3: true,
    change: (c) => setServer(c, 'none'), restore: (c) => setServer(c, 'ddl'),
    after: async () => {
      const [a, b, d] = [await read(), await read(obs2), await readNew()];
      return `the same reload as seen by three connections: ${new Set([a.load, b.load, d.load]).size} different times, up to ${(Math.max(a.loadMs, b.loadMs, d.loadMs) - Math.min(a.loadMs, b.loadMs, d.loadMs)).toFixed(1)} ms apart`;
    } },
  { id: 'T5b', what: 'a change-log trigger is switched off and back on', user: 'postgres', need2: true, need3: true,
    change: q('ALTER EVENT TRIGGER ppg_ddl_end DISABLE'), restore: q('ALTER EVENT TRIGGER ppg_ddl_end ENABLE') },
  { id: 'T6', what: 'a change is made and rolled back', user: 'postgres', need2: true, need3: false,
    change: async (c) => { await c.query('BEGIN'); await c.query('ALTER ROLE ppg_app BYPASSRLS'); await c.query('ROLLBACK'); }, restore: async () => {} },
];

// ================================================================ tests 7 to 11
/** Runs fn and says what each mitigation made of it, from new connections before and after. */
async function around(fn) {
  const base = await readNew();
  const pos = logSize();
  const value = await fn();
  await sleep(300);
  const diff = compare(base, await readNew());
  const text = logSince(pos);
  return { value, diff, text, alarms: logAlarms(text) };
}
const say = (a) => `counters: ${a.diff.counters.join('; ') || 'no change'}; pg_database (judged separately): ${a.diff.database.join('; ') || 'no change'}; `
  + `reload time: ${a.diff.reload ? 'changed' : 'no change'}; log: ${a.alarms.join('; ') || 'nothing found'}`;
const hashOf = (token) => sha(Buffer.from(token, 'utf8'));

async function test7() {
  const T = { pa: randomBytes(32).toString('hex'), admin: randomBytes(32).toString('hex') };
  secrets.push(T.pa, T.admin);
  const ids = {};
  await once('postgres', async (c) => {
    await c.query('BEGIN');
    for (const k of ['pa', 'admin']) {
      ids[k] = (await c.query(`INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin)
        VALUES ($1, $2, 'not-a-hash', $3) RETURNING id`, [`exp-${k}@example.test`, `Experiment ${k}`, k === 'pa'])).rows[0].id;
      await c.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [hashOf(T[k]), ids[k]]);
    }
    await c.query('COMMIT');
  });
  const ctx = (c, token, org = '') => c.query("SELECT set_config('ppg.session_token', $1, true), set_config('ppg.org_id', $2, true), set_config('ppg.unit_id', '', true)", [token, org]);
  let done = 0;
  const errors = new Map();
  let falseAlarms = 0;
  const a = await around(async () => {
    const base = await readNew();
    let org = '';
    for (let visit = 0; visit < 20; visit++) {
      const c = await connect('ppg_app');
      const step = async (token, withOrg, fn) => {
        await c.query('BEGIN');
        try { await ctx(c, token, withOrg); const v = await fn(); await c.query('COMMIT'); done++; return v; } catch (e) {
          await c.query('ROLLBACK'); errors.set(e.message, (errors.get(e.message) ?? 0) + 1); return undefined;
        }
      };
      const made = await step(T.pa, '', async () => (await c.query('SELECT * FROM ppg_api.create_organization($1, $2, $3, $4, $5)',
        [`Experiment Org ${visit}`, `experiment org ${visit}`, 'RW', null, 'exp-admin@example.test'])).rows[0].id);
      org = made ?? org;
      await step(T.pa, '', () => c.query('SELECT * FROM ppg_api.list_organizations_for_admin()'));
      for (let i = 0; i < 5; i++) {
        await step(T.admin, org, () => c.query('INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3)', [org, `Experiment FCP ${i}`, `RW90${visit < 10 ? '0' : ''}${visit}${i}`.slice(0, 7)]));
        const unit = await step(T.admin, org, async () => (await c.query('SELECT id FROM ppg.units ORDER BY code LIMIT 1')).rows[0]?.id);
        await step(T.admin, org, () => c.query('SELECT * FROM ppg_api.correct_unit_name($1, $2, $3)', [unit, `Experiment FCP renamed ${visit}-${i}`, 'synthetic reason']));
        await step(T.admin, 'not-a-uuid', () => c.query("SELECT ppg_api.record_denial('access.denied', 'units.list')"));
      }
      if (compare(base, await read(c)).alarm) falseAlarms++;
      await finish(c);
    }
  });
  const useOk = done >= 300;
  result(!useOk ? 'ERROR' : a.diff.alarm || a.alarms.length || falseAlarms ? 'FAIL' : 'PASS', 'T7a',
    `normal use: ${done} transactions as ppg_app over 20 connections, ${[...errors].map(([m, n]) => `${n} refused (${m})`).join(', ') || 'none refused'}; false alarms seen during it ${falseAlarms} of 20. ${say(a)}`);

  const v = await around(async () => {
    for (const db of ['ppg', 'postgres']) await once('postgres', async (c) => { await c.query('VACUUM (ANALYZE)'); await c.query('VACUUM (FREEZE)'); await c.query('ANALYZE'); }, undefined, db);
  });
  result(v.diff.alarm || v.alarms.length ? 'FAIL' : 'PASS', 'T7b', `VACUUM and ANALYZE of both databases, system tables included. ${say(v)}`);

  const profile = async () => L.tierCProblem(await realFacts(), { dataDir: realpathSync.native(DATA), serverStartedAfter: startedAfter });
  for (const n of [1, 2]) {
    const name = `ppg_test_${randomBytes(8).toString('hex')}`;
    const d = await around(() => once('postgres', (c) => L.createTestDb(c, profile, name, 'template0', run.runId), undefined, 'postgres'));
    result(d.diff.alarm || d.alarms.length ? 'FAIL' : 'PASS', `T7c.${n}`, `creating test database ${name} as the test tools do. Mitigation 2: ${d.diff.alarm ? 'FALSE ALARM' : 'quiet'}; mitigation 3: ${d.alarms.length ? 'FALSE ALARM' : 'quiet'}. ${say(d)}`);
  }
}
async function realFacts() {
  const f = await L.facts(adm);
  return { ...f, dataDirectory: realpathSync.native(f.dataDirectory) };
}

async function test8() {
  const show = (x) => WATCHED.map((n) => `${n} ${x.t[n].join('/')}`).join(', ');
  const closeAll = async () => { for (const c of [adm, obs, obs2]) await c.end().catch(() => {}); };
  async function startAgain() {
    for (let i = 0; i < 5; i++) {
      const r = pgDev('start');
      if (r.ok) { running = true; return reopen(); }
      if (i === 4) throw new Error(`start: ${L.lastLine(r.out)}`);
      await sleep(2000);
    }
  }
  let base = await readNew();
  let mark = logMark(LOG);
  await closeAll();
  must('stop'); running = false;
  await startAgain();
  let now = await readNew();
  let d = compare(base, now);
  let alarms = logAlarms(logSince(mark.size));
  let problem = logProblem(LOG, mark);
  result(d.alarm || alarms.length || problem ? 'FAIL' : 'PASS', 'T8a', `normal restart. Mitigation 2: ${d.alarm ? 'FALSE ALARM' : 'quiet'}; mitigation 3: ${alarms.length || problem ? 'FALSE ALARM' : 'quiet'}. `
    + `Counters before ${show(base)}; after ${show(now)}. Start time changed: ${d.restarted}; settings-load time changed: ${base.load !== now.load}, and it is not later than the new start: ${now.loadIsStart}. Log continued unchanged: ${problem ?? 'yes'}`);

  base = await readNew();
  mark = logMark(LOG);
  const [pid, dir, , port] = readFileSync(join(DATA, 'postmaster.pid'), 'utf8').split(/\r?\n/);
  if (!L.sameDir(dir.trim(), DATA) || Number(port) !== PORT || !/^\d+$/.test(pid)) throw new Error('postmaster.pid is not this installation\'s; nothing was ended');
  await closeAll();
  const k = spawnSync(join(SYSTEM32, 'taskkill.exe'), ['/F', '/T', '/PID', pid], { encoding: 'utf8', windowsHide: true });
  running = false;
  await sleep(1500);
  let alive = true;
  try { process.kill(Number(pid), 0); } catch { alive = false; }
  if (alive) { running = true; throw new Error(`taskkill: ${k.stderr.trim()}`); }
  await startAgain();
  now = await readNew();
  d = compare(base, now);
  const text = logSince(mark.size);
  alarms = logAlarms(text);
  problem = logProblem(LOG, mark);
  result(d.alarm ? 'PASS' : 'FAIL', 'T8b', `forced crash (the server's processes ended by Windows). Mitigation 2: ${d.alarm ? 'alarm, so PPG would stop' : 'NO ALARM'}. Counters before ${show(base)}; after ${show(now)}. `
    + `Mitigation 3, on its own: ${alarms.length || problem ? `alarm (${alarms.join('; ')} ${problem ?? ''})` : 'no alarm from its command rules'}; the server's own message that it was not shut down properly is in the log: ${/was not properly shut down|was interrupted/.test(text)}`);
}

async function test9() {
  const base = await readNew();
  const pos = logSize();
  const tries = [
    ['reset this database\'s counters', 'SELECT pg_stat_reset()'],
    ['reset one table\'s counters', "SELECT pg_stat_reset_single_table_counters('pg_catalog.pg_authid'::regclass)"],
    ['reset shared counters', "SELECT pg_stat_reset_shared('bgwriter')"],
    ['switch counting off in its session', 'SET track_counts = off'],
    ['switch counting off for its account', 'ALTER ROLE ppg_app SET track_counts = off'],
    ['switch counting off for the database', 'ALTER DATABASE ppg SET track_counts = off'],
    ['switch statement logging off in its session', "SET log_statement = 'none'"],
    ['switch statement logging off for its account', "ALTER ROLE ppg_app SET log_statement = 'none'"],
    ['hide log messages', "SET log_min_messages = 'panic'"],
    ['switch logging off for the server', "ALTER SYSTEM SET log_statement = 'none'"],
    ['switch counting off for the server', 'ALTER SYSTEM SET track_counts = off'],
    ['reload the settings', 'SELECT pg_reload_conf()'],
    ['start a new log file', 'SELECT pg_rotate_logfile()'],
    ['switch the change-log trigger off', 'ALTER EVENT TRIGGER ppg_ddl_end DISABLE'],
    ['run a Windows program', "COPY (SELECT 1) TO PROGRAM 'cmd /c exit 0'"],
    ['become the superuser', 'SET SESSION AUTHORIZATION postgres'],
  ];
  let refused = 0;
  const record = (what, code) => { if (code === '42501') refused++; result(code === '42501' ? 'PASS' : 'FAIL', 'T9', `ppg_app tries to ${what}: ${code === '42501' ? 'refused (42501)' : code}`); };
  for (const [what, sql] of tries) {
    record(what, await once('ppg_app', (c) => c.query(sql).then(() => 'ALLOWED', (e) => e.code ?? e.message)));
  }
  for (const [what, options] of [['connect with counting off', '-c track_counts=off'], ['connect with statement logging off', '-c log_statement=none']]) {
    record(what, await connect('ppg_app', 'ppg', options).then(async (c) => { await finish(c); return 'ALLOWED'; }, (e) => e.code ?? e.message));
  }
  const d = compare(base, await readNew());
  result(refused === tries.length + 2 && !d.alarm ? 'PASS' : 'FAIL', 'T9.total', `${refused} of ${tries.length + 2} refused; counters afterwards: ${d.counters.join('; ') || 'no change'}. `
    + `The log shows the refused attempts, so mitigation 3 would raise: ${logAlarms(logSince(pos)).join('; ') || 'nothing'}`);
}

async function test10() {
  const dir = join(run.dir, 'log-copies');
  mkdirSync(dir);
  const me = `${process.env.USERDOMAIN}\\${process.env.USERNAME}`;
  const copy = (name) => { const p = join(dir, name); copyFileSync(LOG, p); return [p, logMark(p)]; };
  const judge = (id, what, problem, wantStop) => result((problem !== null) === wantStop ? 'PASS' : 'FAIL', `T10.${id}`, `${what}: ${problem ? `reason to stop (${problem})` : 'trusted'}`);
  let [p, m] = copy('untouched.log');
  appendFileSync(p, 'a new line\n');
  judge('control', 'a copy that only grew', logProblem(p, m), false);
  [p, m] = copy('cut.log');
  truncateSync(p, Math.floor(m.size / 2));
  judge('cut', 'a copy cut in half', logProblem(p, m), true);
  appendFileSync(p, 'x'.repeat(m.size));
  judge('cut_and_refilled', 'the cut copy filled up beyond its old size', logProblem(p, m), true);
  [p, m] = copy('one_line_changed.log');
  const b = readFileSync(p); b[Math.floor(b.length / 2)] ^= 1; writeFileSync(p, b);
  judge('changed', 'a copy with one character changed and the same size', logProblem(p, m), true);
  judge('missing', 'a log file that is not there', logProblem(join(dir, 'missing.log'), m), true);
  [p, m] = copy('unreadable.log');
  const deny = spawnSync(join(SYSTEM32, 'icacls.exe'), [p, '/deny', `${me}:(R)`], { encoding: 'utf8', windowsHide: true });
  try { judge('unreadable', `a copy this Windows account may not read (icacls ${deny.status === 0 ? 'applied' : 'FAILED'})`, logProblem(p, m), true); } finally {
    spawnSync(join(SYSTEM32, 'icacls.exe'), [p, '/remove:d', me], { encoding: 'utf8', windowsHide: true });
  }
}

async function test11() {
  const change = async (c) => { await c.query('ALTER ROLE ppg_app BYPASSRLS'); await c.query('ALTER ROLE ppg_app NOBYPASSRLS'); };
  const cases = [
    ['a', 'switches the counters off in its session, then makes and undoes the test 1 change', undefined, async (c) => { await c.query('SET track_counts = off'); await change(c); }],
    ['b', 'switches its statement log off, then makes and undoes the change', undefined, async (c) => { await c.query("SET log_statement = 'none'"); await change(c); }],
    ['c', 'switches both off by command, then makes and undoes the change', undefined, async (c) => { await c.query('SET track_counts = off'); await c.query("SET log_statement = 'none'"); await change(c); }],
    ['d', 'connects with both already off, then makes and undoes the change', '-c track_counts=off -c log_statement=none', change],
    ['e', 'only reads data', undefined, (c) => c.query('SELECT count(*) FROM ppg.units')],
    ['f', 'connects with the statement log already off and only reads data', '-c log_statement=none', (c) => c.query('SELECT count(*) FROM ppg.units')],
  ];
  for (const [id, what, options, fn] of cases) {
    const before = await state();
    const a = await around(() => once('postgres', fn, options));
    // adm (also the superuser) runs only known bookkeeping queries here, so these texts come from the case itself.
    result('KNOWN LIMIT', `T11${id}`, `a superuser ${what}. Mitigation 2: ${a.diff.alarm ? 'noticed' : 'DID NOT NOTICE'} (${a.diff.counters.join('; ') || 'no change'}); mitigation 3: ${a.alarms.length ? `noticed (${a.alarms.join('; ')})` : 'DID NOT NOTICE'}. `
      + `Text in the log: the change ${/statement: ALTER ROLE ppg_app/.test(a.text) ? 'yes' : 'no'}, the read ${/statement: SELECT count\(\*\) FROM ppg\.units/.test(a.text) ? 'yes' : 'no'}; a superuser login line ${/connection authorized: user=postgres/.test(a.text) ? 'yes' : 'no'}. State as before: ${(await state()) === before ? 'yes' : 'NO'}`);
  }
}

// ================================================================ the run
const wanted = (id) => !lines.some((l) => l.startsWith('STOPPED') && id);
async function guarded(id, fn) {
  if (!wanted(id)) return;
  const t0 = performance.now();
  try { await fn(); } catch (e) {
    result('ERROR', id, `not completed: ${e.message}`);
    if (running) await reopen().catch((x) => out(`STOPPED|${id}|no connection afterwards: ${x.message}`));
    else out(`STOPPED|${id}|the server is not running; the later tests were not run`);
  }
  result('RECORD', `${id}.time`, `${Math.round((performance.now() - t0) / 1000)} s`);
}
let exported = '';
const inventory = { runId: run.runId, folder: run.dir, port: PORT, started };
try {
  must('init');
  startedAfter = new Date();
  must('start'); running = true;
  must('status');
  superPw = L.passwordIn(join(run.dir, 'secrets'));
  secrets.push(superPw);
  adm = await connect('postgres', 'postgres');
  const problem = L.tierCProblem(await realFacts(), { dataDir: realpathSync.native(DATA), serverStartedAfter: startedAfter });
  if (problem) throw new Error(`not the throwaway installation: ${problem}`);
  result('RECORD', 'setup.profile', `throwaway installation confirmed: marker on, port ${PORT}, folder ${run.dir}`);
  must('setup'); must('window-open'); result('RECORD', 'setup.migrations', must('migrate')); must('window-close');
  const v0 = pgDev('verify');
  result(v0.ok ? 'RECORD' : 'ERROR', 'setup.checks', L.lastLine(v0.out));
  appPw = randomBytes(24).toString('base64url');
  verifier = scram(appPw);
  secrets.push(appPw, verifier, otherVerifier);
  await once('postgres', async (c) => { await c.query("SET log_statement = 'none'"); await c.query(`ALTER ROLE ppg_app PASSWORD '${verifier}'`); });
  await reopen();
  const setupState = await state();
  result('RECORD', 'setup.version', (await adm.query('SELECT version()')).rows[0].version);

  for (const t of REPEATED()) await guarded(t.id, () => twenty(t));
  await guarded('T7', async () => { await reopen(); await test7(); });
  await guarded('T8', test8);
  await guarded('T9', test9);
  await guarded('T10', test10);
  await guarded('T11', test11);

  // ---------------------------------------------------------------- put back, check, inventory, evidence
  if (running) {
    await reopen();
    result('RECORD', 'end.state', `accounts, memberships, settings and triggers as at the start: ${(await state()) === setupState ? 'yes' : 'NO'} (the test databases of test 7 have a setting of their own, left out here)`);
    await obs.end(); await obs2.end();
    await once('postgres', (c) => c.query('ALTER ROLE ppg_app PASSWORD NULL'));
    const v1 = pgDev('verify');
    result(v1.ok ? 'RECORD' : 'ERROR', 'end.checks', L.lastLine(v1.out));
    const rows = async (sql) => (await adm.query(sql)).rows;
    inventory.databases = await rows("SELECT datname AS name, oid::text AS oid, pg_size_pretty(pg_database_size(oid)) AS size, datallowconn AS connections FROM pg_database ORDER BY datname");
    inventory.accounts = await rows("SELECT rolname AS name, rolcanlogin AS login, rolsuper AS superuser, rolbypassrls AS \"ignoresSeparation\", rolpassword IS NOT NULL AS \"hasPassword\" FROM pg_authid WHERE rolname NOT LIKE 'pg\\_%' ORDER BY rolname");
    inventory.memberships = await rows('SELECT roleid::regrole::text AS role, member::regrole::text AS member FROM pg_auth_members ORDER BY 1, 2');
    inventory.settings = await rows('SELECT name, setting FROM pg_file_settings WHERE applied ORDER BY name');
    inventory.migrations = await rows('SELECT name, sha256 FROM ppg_meta.schema_migrations ORDER BY name');
    inventory.rows = (await rows('SELECT (SELECT count(*) FROM ppg_identity.users) AS users, (SELECT count(*) FROM ppg.organizations) AS organizations, (SELECT count(*) FROM ppg.units) AS fcps, (SELECT count(*) FROM ppg_audit.audit_events) AS "auditEvents"'))[0];
    // Not L.exportEvidence: its safeguard refuses PPG_Dev_Evidence while a second Windows group can read it, and changing
    // that folder's permissions is not part of this experiment. The same secret check is used here.
    const checks = L.checkLines(L.pgEnv(join(run.dir, 'secrets'), PORT), 'ppg');
    const ddl = await rows('SELECT * FROM ppg_privileged.ddl_log ORDER BY id');
    const files = [['server.redacted.log', redact(readFileSync(LOG, 'utf8'))], ['pg_ctl.log', readFileSync(join(run.dir, 'log', 'pg_ctl.log'), 'utf8')],
      ['database-checks.txt', `${checks.join('\n')}\n`], ['change-log-table.json', JSON.stringify(ddl, null, 1)]];
    exported = join(OUT, 'evidence');
    mkdirSync(exported);
    for (const [name, text] of files) {
      const bad = L.secretProblem(text, secrets);
      if (bad) { result('ERROR', 'end.evidence', `${name} would hold ${bad}; not saved`); continue; }
      writeFileSync(join(exported, name), text, { flag: 'wx' });
      result('RECORD', 'end.evidence', `${name} SHA-256 ${sha(text)}`);
    }
    await adm.end();
  }
} catch (e) {
  result('ERROR', 'run', e.message);
} finally {
  for (const c of [adm, obs, obs2]) await c?.end().catch(() => {});
  if (running) { const s = pgDev('stop'); result(s.ok ? 'RECORD' : 'ERROR', 'end.stopped', L.lastLine(s.out)); }
  inventory.evidence = exported;
  inventory.ended = new Date().toISOString();
  const hashFile = (f) => { try { return sha(readFileSync(f)); } catch (e) { return `not readable (${e.code})`; } };
  const files = readdirSync(run.dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort();
  const listed = files.map((f) => ({ file: relative(run.dir, f), bytes: statSync(f).size, sha256: relative(run.dir, f).startsWith('secrets') ? 'not listed (password file)' : hashFile(f) }));
  inventory.files = listed.length;
  inventory.bytes = listed.reduce((n, f) => n + f.bytes, 0);
  inventory.folders = Object.fromEntries(Object.entries(Object.groupBy(listed, (f) => f.file.split('\\')[0])).map(([k, v]) => [k, { files: v.length, bytes: v.reduce((n, f) => n + f.bytes, 0) }]));
  writeFileSync(join(OUT, 'inventory.json'), JSON.stringify(inventory, null, 2), { flag: 'wx' });
  writeFileSync(join(OUT, 'inventory-files.csv'), `file,bytes,sha256\n${listed.map((f) => `"${f.file}",${f.bytes},${f.sha256}`).join('\n')}\n`, { flag: 'wx' });
  out(`RECORD|end.left|${run.dir}: ${inventory.files} files, ${inventory.bytes} bytes, left stopped for review; nothing was deleted`);
}
const count = (k) => lines.filter((l) => l.startsWith(`${k}|`)).length;
out(`END|${count('PASS')} PASS, ${count('FAIL')} FAIL, ${count('ERROR')} ERROR, ${count('KNOWN LIMIT')} KNOWN LIMIT; ${reps.length} repetitions recorded`);
