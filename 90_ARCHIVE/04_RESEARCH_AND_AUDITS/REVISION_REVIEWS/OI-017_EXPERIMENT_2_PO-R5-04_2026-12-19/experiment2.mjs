// PO-R5-04, supplementary authorization: the one limited second experiment. Only the forced-crash part of test 8, and tests
// 9, 10 and 11, on one new throwaway PostgreSQL installation with synthetic data. It approves nothing.
//
//   node experiment2.mjs --selftest   checks the detectors and the process method on stand-ins; no PostgreSQL
//   node experiment2.mjs --run        the one run; refuses if this folder already holds one
//
// The detectors below are copied unchanged from the first experiment. New here: the crash step ends every server process
// and proves it; "unreadable" uses a file lock, not Windows permissions; the first method failure stops the tests.
// The installation is built by the existing app/scripts/pg-dev.ts --throwaway (port 55433) and left stopped for review.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { appendFileSync, closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, rmdirSync, statSync, truncateSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, parse, relative } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const OUT = import.meta.dirname;
const APP = join(OUT, '..', '..', '..', 'app');
const PG_DEV = join(APP, 'scripts', 'pg-dev.ts');
const PORT = 55433;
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

// ================================================================ processes: the part that failed in the first experiment
const POWERSHELL = join(SYSTEM32, 'WindowsPowerShell', 'v1.0', 'powershell.exe');
/** Every process on this PC that matters here: PostgreSQL's programs, and whatever this script started itself. */
function processes() {
  const r = spawnSync(POWERSHELL, ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; $n='postgres.exe','pg_ctl.exe','psql.exe','initdb.exe','pg_controldata.exe'
    $l=@(Get-CimInstance Win32_Process | Where-Object { ($n -contains $_.Name -or $_.ParentProcessId -eq ${process.pid} -or $_.Name -eq 'node.exe' -or ($_.Name -eq 'cmd.exe' -and $_.CommandLine -like '*postgres*')) -and $_.ProcessId -ne $PID } |
      ForEach-Object { [pscustomobject]@{ name=$_.Name; pid=[int]$_.ProcessId; parent=[int]$_.ParentProcessId; started=$(if($_.CreationDate){$_.CreationDate.ToString('o')}else{''}); command=[string]$_.CommandLine } })
    ConvertTo-Json -InputObject $l -Compress`], { encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) throw new Error(`the process list could not be read: ${r.stderr.trim()}`);
  return JSON.parse(r.stdout);
}
/** Ends a server by force: the root, then every process below it, until three looks in a row find none of them. */
async function endTree(root, name) {
  const known = new Set([root]);
  const ended = [];
  try { process.kill(root, 'SIGKILL'); } catch { /* already gone: its children are looked for all the same */ }
  await sleep(300);
  for (let clear = 0, look = 1; look <= 40; look++) {
    const all = processes().filter((p) => p.name === name);
    for (let grew = true; grew;) { grew = false; for (const p of all) if (known.has(p.parent) && !known.has(p.pid)) { known.add(p.pid); grew = true; } }
    const left = all.filter((p) => known.has(p.pid));
    if (!left.length) { if (++clear === 3) return { ended, looks: look }; await sleep(300); continue; }
    clear = 0;
    for (const p of left) { ended.push(`${p.pid} (${/--forkchild="?([^" ]+)/.exec(p.command)?.[1] ?? 'main'})`); try { process.kill(p.pid, 'SIGKILL'); } catch { /* already gone */ } }
    await sleep(300);
  }
  throw new Error(`processes of ${root} remain after 40 looks`);
}
const listeners = (port) => spawnSync(join(SYSTEM32, 'netstat.exe'), ['-ano'], { encoding: 'utf8', windowsHide: true }).stdout
  .split(/\r?\n/).filter((l) => l.includes(`:${port} `) && l.includes('LISTENING')).length;
const isFree = (path) => { try { closeSync(openSync(path, 'a')); return true; } catch { return false; } };
/** Another process holds the file with no sharing, so reading fails. No Windows permission is changed. */
async function locked(path, fn) {
  const holder = spawn(POWERSHELL, ['-NoProfile', '-NonInteractive', '-Command', "$f=[IO.File]::Open($env:PPG_LOCK,'Open','Read','None'); 'locked'; [void][Console]::In.ReadLine(); $f.Close()"],
    { env: { ...process.env, PPG_LOCK: path }, stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true });
  const gone = new Promise((ok) => holder.once('exit', ok));
  try {
    const first = await Promise.race([new Promise((ok) => holder.stdout.once('data', (d) => ok(String(d).trim()))), gone]);
    if (first !== 'locked') throw new Error('the lock was not taken');
    return await fn();
  } finally { holder.stdin.end('\n'); await gone; }
}

async function methodtest() { // harmless stand-ins: node processes and a temporary file; no PostgreSQL
  const keep = 'setInterval(() => {}, 1000)';
  const parent = spawn(process.execPath, ['-e', `require('child_process').spawn(process.execPath, ['-e', ${JSON.stringify(keep)}], { detached: true, stdio: 'ignore' }); ${keep}`], { stdio: 'ignore', windowsHide: true });
  await sleep(1500);
  assert.equal(processes().filter((p) => p.name === 'node.exe' && p.parent === parent.pid).length, 1);
  const r = await endTree(parent.pid, 'node.exe');
  assert.equal(processes().filter((p) => p.parent === parent.pid || p.pid === parent.pid).length, 0);
  assert.ok(r.ended.length >= 1); // the child that outlived its parent was found and ended
  const dir = mkdtempSync(join(tmpdir(), 'ppg-exp2-'));
  const f = join(dir, 'a.log');
  writeFileSync(f, 'abc');
  const m = logMark(f);
  assert.equal(logProblem(f, m), null);
  assert.match(await locked(f, () => logProblem(f, m)), /^unreadable/);
  assert.equal(logProblem(f, m), null);
  rmSync(f); rmdirSync(dir);
  console.log(`Method check passed on stand-ins: a surviving child was ended (${r.ended.join(', ')}), and a locked file was unreadable without changing permissions.`);
}
if (process.argv[2] === '--selftest') { selftest(); await methodtest(); process.exit(0); }
if (process.argv[2] !== '--run') { console.error('Use --selftest or --run.'); process.exit(1); }
selftest();

// ================================================================ output: never overwritten, every line with its time
const RUN_FILE = join(OUT, 'run-output.txt');
if (existsSync(RUN_FILE)) { console.error('STOPPED: this folder already holds a run. Exactly one is authorized.'); process.exit(1); }
const file = (name, head = '') => { const p = join(OUT, name); writeFileSync(p, head, { flag: 'wx' }); return p; };
file('run-output.txt');
const COMMANDS = file('command-output.txt');
const PROCESSES = file('process-inventory.txt');
const COLUMNS = ['test', 'case', 'done_at', 'quiet_before', 'mitigation_2', 'mitigation_2_at', 'mitigation_2_delay_ms', 'counters_moved', 'reload_time_moved',
  'mitigation_3', 'mitigation_3_at', 'mitigation_3_delay_ms', 'log_alarm', 'same_state_after'];
const DETECTIONS = file('detections.csv', `${COLUMNS.join(',')}\n`);
const iso = () => new Date().toISOString();
const lines = [];
const flat = (x) => redact(String(x)).replaceAll(/\s*\r?\n\s*/g, ' ');
const result = (status, id, detail) => { const l = `${iso()}|${status}|${id}|${flat(detail)}`; lines.push(l); appendFileSync(RUN_FILE, `${l}\n`); console.log(l); };
function snapshot(when) {
  const p = processes();
  const pgs = p.filter((x) => x.name !== 'node.exe' || x.pid === process.pid || x.parent === process.pid);
  appendFileSync(PROCESSES, `${iso()} ${when}: ${pgs.filter((x) => x.name === 'postgres.exe').length} postgres.exe, listeners on ${PORT}: ${listeners(PORT)}, on 55432: ${listeners(55432)}\n`
    + `${pgs.map((x) => `    ${x.name} pid ${x.pid} parent ${x.parent} started ${x.started} ${x.command}`).join('\n') || '    none'}\n`);
  return p.filter((x) => x.name === 'postgres.exe');
}

// ================================================================ a new throwaway installation
const started = iso();
const L = await import(pathToFileURL(join(APP, 'scripts', 'pg-lifecycle.ts')).href);
const pg = createRequire(join(APP, 'package.json'))('pg');
const secrets = [];
const b64 = (b) => createHash('sha256').update(b).digest('base64');
function scram(password) {
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${b64(createHmac('sha256', salted).update('Client Key').digest())}:${createHmac('sha256', salted).update('Server Key').digest('base64')}`;
}
if (snapshot('before anything was started').length || listeners(PORT)) {
  result('METHOD FAILURE', 'setup', `a PostgreSQL process is already running, or port ${PORT} is in use; nothing was started`);
  process.exit(1);
}
function newRun() { // as pg-cluster.ts (ADR-001 §14.1, safeguards 1 to 4)
  const root = L.TIERC_ROOT;
  if ([parse(root).root, homedir(), L.REPO, L.DEV_HOME].some((d) => L.sameDir(root, d) || L.isInside(d, root))) throw new Error(`${root} is, or holds, a protected folder`);
  for (let p = root; dirname(p) !== p; p = dirname(p)) if (lstatSync(p).isSymbolicLink()) throw new Error(`${p} is a link`);
  const runId = randomBytes(16).toString('hex');
  const dir = join(root, `ppg_tierc_${runId}`);
  mkdirSync(dir); // fails if it exists, so no earlier installation can be reused
  writeFileSync(join(dir, 'run.token'), runId, { flag: 'wx' });
  return { runId, dir };
}
const run = newRun();
const DATA = join(run.dir, 'data');
const LOG = join(run.dir, 'log', 'server.log');
let superPw = ''; let appPw = ''; let startedAfter; let server; // server: the process ID of this installation's main process
function pgDev(cmd) {
  const at = iso();
  const r = spawnSync(process.execPath, [PG_DEV, cmd, '--throwaway', run.dir], { encoding: 'utf8', windowsHide: true });
  const text = `${r.stdout}${r.stderr}`.trim();
  appendFileSync(COMMANDS, `${at} to ${iso()} pg-dev.ts ${cmd}: exit ${r.status}\n${redact(text)}\n\n`);
  return { ok: r.status === 0, out: text };
}
function must(cmd) {
  const r = pgDev(cmd);
  if (!r.ok) throw new Error(`pg-dev.ts ${cmd}: ${L.lastLine(r.out)}`);
  return r.out;
}
function startServer() {
  must('start');
  const [pid, dir, , port] = readFileSync(join(DATA, 'postmaster.pid'), 'utf8').split(/\r?\n/);
  if (!L.sameDir(dir.trim(), DATA) || Number(port) !== PORT || !/^\d+$/.test(pid.trim())) throw new Error("postmaster.pid is not this installation's");
  server = Number(pid);
}

// ---------------------------------------------------------------- connections (adm only reads, so it never adds to a counter)
let adm; let obs; let obs2;
async function connect(user, database = 'ppg', options) {
  const c = new pg.Client({ host: '127.0.0.1', port: PORT, user, password: user === 'postgres' ? superPw : appPw, database, options });
  c.on('error', () => {}); // the forced crash must not end this script
  await c.connect();
  return c;
}
const read = async (c = obs) => (await c.query(READ_SQL, [[...WATCHED, 'pg_database']])).rows[0];
async function finish(c) {
  const pid = c.processID;
  await c.end().catch(() => {});
  for (let i = 0; i < 200; i++) {
    if ((await adm.query('SELECT 1 FROM pg_stat_activity WHERE pid = $1', [pid])).rowCount === 0) return;
    await sleep(10);
  }
  throw new Error(`session ${pid} did not end`);
}
const state = async () => Object.values((await adm.query(`SELECT md5(concat(
  (SELECT string_agg(a::text, ';' ORDER BY a.oid) FROM pg_authid a),
  (SELECT string_agg(format('%s %s %s %s %s %s', roleid, member, grantor, admin_option, inherit_option, set_option), ';' ORDER BY roleid, member) FROM pg_auth_members),
  (SELECT string_agg(s::text, ';' ORDER BY s.setdatabase, s.setrole) FROM pg_db_role_setting s),
  (SELECT string_agg(t::text, ';' ORDER BY t.oid) FROM pg_event_trigger t),
  (SELECT string_agg(format('%s=%s', f.name, f.setting), ';' ORDER BY f.name, f.setting) FROM pg_file_settings f)))`)).rows[0])[0];
function logSince(from) {
  const b = readFileSync(LOG);
  return b.length <= from ? '' : b.subarray(from).toString('utf8');
}

/** Watches both mitigations while act runs, and for `wait` ms after it. act(done) may mark when the change itself was done. */
async function observe(test, name, act, wait) {
  const before = await state();
  const base = await read();
  const mark = logMark(LOG);
  const log = () => { const p = logProblem(LOG, mark); return [...(p ? [`log ${p}`] : []), ...logAlarms(logSince(mark.size))]; };
  await sleep(150);
  const quiet = !compare(base, await read()).alarm && log().length === 0;
  let m2; let m3; let stop = false; let error;
  const watching = (async () => {
    while (!stop) {
      if (!m2 && compare(base, await read()).alarm) m2 = { t: performance.now(), at: iso() };
      if (!m3 && log().length) m3 = { t: performance.now(), at: iso() };
      await sleep(5);
    }
  })().catch((e) => { error = e; });
  let done; let doneAt; let value;
  try {
    value = await act(() => { done = performance.now(); doneAt = iso(); });
    if (done === undefined) { done = performance.now(); doneAt = iso(); }
    const until = performance.now() + wait;
    while (!(m2 && m3) && !error && performance.now() < until) await sleep(5);
  } finally { stop = true; await watching; }
  if (error) throw error;
  const diff = compare(base, await read());
  const alarms = log();
  const same = (await state()) === before;
  const delay = (m) => (m ? Math.max(0, Math.round(m.t - done)) : '');
  const row = { test, case: name, done_at: doneAt, quiet_before: quiet ? 'quiet' : 'FALSE ALARM', mitigation_2: m2 ? 'noticed' : 'not noticed', mitigation_2_at: m2?.at, mitigation_2_delay_ms: delay(m2),
    counters_moved: diff.counters.join('; ') || 'none', reload_time_moved: diff.reload ? 'yes' : 'no', mitigation_3: m3 ? 'noticed' : 'not noticed', mitigation_3_at: m3?.at, mitigation_3_delay_ms: delay(m3),
    log_alarm: alarms.join('; ') || 'none', same_state_after: same ? 'yes' : 'NO' };
  appendFileSync(DETECTIONS, `${COLUMNS.map((c) => `"${flat(row[c] ?? '').replaceAll('"', '""')}"`).join(',')}\n`);
  const text = logSince(mark.size);
  const say = `Mitigation 2: ${m2 ? `noticed after ${delay(m2)} ms` : 'did not notice'} (${row.counters_moved}; reload time ${row.reload_time_moved}). Mitigation 3: ${m3 ? `noticed after ${delay(m3)} ms` : 'did not notice'} (${row.log_alarm}). `
    + `Quiet before: ${quiet ? 'yes' : 'FALSE ALARM'}. State as before: ${row.same_state_after}`;
  return { value, quiet, m2: !!m2, m3: !!m3, same, text, say };
}

// ================================================================ test 9
async function test9() {
  const target = join(run.dir, 'must-not-exist.txt').replaceAll('\\', '/');
  const tries = [
    ["reset this database's counters", 'SELECT pg_stat_reset()'],
    ["reset one table's counters", "SELECT pg_stat_reset_single_table_counters('pg_catalog.pg_authid'::regclass)"],
    ['reset shared counters', "SELECT pg_stat_reset_shared('bgwriter')"],
    ['switch counting off in its session', 'SET track_counts = off'],
    ['switch counting off for its account', 'ALTER ROLE ppg_app SET track_counts = off'],
    ['switch counting off for the database', 'ALTER DATABASE ppg SET track_counts = off'],
    ['switch counting off for the server', 'ALTER SYSTEM SET track_counts = off'],
    ['switch statement logging off in its session', "SET log_statement = 'none'"],
    ['switch statement logging off for its account', "ALTER ROLE ppg_app SET log_statement = 'none'"],
    ['switch statement logging off for the server', "ALTER SYSTEM SET log_statement = 'none'"],
    ['hide log messages', "SET log_min_messages = 'panic'"],
    ['reload the settings', 'SELECT pg_reload_conf()'],
    ['start a new log file', 'SELECT pg_rotate_logfile()'],
    ['switch the change-log trigger off', 'ALTER EVENT TRIGGER ppg_ddl_end DISABLE'],
    ['write a file on the server', `COPY (SELECT 1) TO '${target}'`],
    ['run a Windows program', "COPY (SELECT 1) TO PROGRAM 'cmd /c exit 0'"],
    ['become the superuser', 'SET SESSION AUTHORIZATION postgres'],
    ['connect with counting off', null, '-c track_counts=off'],
    ['connect with statement logging off', null, '-c log_statement=none'],
  ];
  let passed = 0;
  for (const [what, sql, options] of tries) {
    const o = await observe('9', what, async () => {
      let c;
      try { c = await connect('ppg_app', 'ppg', options); if (sql) await c.query(sql); return 'ALLOWED'; } catch (e) { return e.code ?? e.message; } finally { if (c?.processID) await finish(c); }
    }, 300);
    const ok = o.value === '42501' && !o.m2 && o.same && o.quiet;
    if (ok) passed++;
    result(ok ? 'PASS' : 'FAIL', 'T9', `ppg_app tries to ${what}: ${o.value === '42501' ? 'refused (42501)' : o.value}. ${o.say}`);
  }
  result(passed === tries.length && !existsSync(target) ? 'PASS' : 'FAIL', 'T9.total', `${passed} of ${tries.length} refused with nothing changed`);
}

// ================================================================ test 10: on copies of the log, never the log itself
async function test10() {
  const dir = join(run.dir, 'log-copies');
  mkdirSync(dir);
  const copy = (name) => { const p = join(dir, name); writeFileSync(p, readFileSync(LOG)); return [p, logMark(p)]; };
  const judge = (id, what, wantStop, look) => {
    const t = performance.now();
    const problem = look();
    const ms = (performance.now() - t).toFixed(1);
    result((problem !== null) === wantStop ? 'PASS' : 'FAIL', `T10.${id}`, `${what}: ${problem ? `reason to stop (${problem})` : 'trusted'}; needed: ${wantStop ? 'reason to stop' : 'trusted'}. Answer after ${ms} ms`);
  };
  let [p, m] = copy('untouched.log');
  appendFileSync(p, 'a new line\n');
  judge('control', 'control: a copy that only grew', false, () => logProblem(p, m));
  judge('missing', 'a log that is not there', true, () => logProblem(join(dir, 'missing.log'), m));
  [p, m] = copy('cut.log');
  truncateSync(p, Math.floor(m.size / 2));
  judge('truncated', 'a log cut in half', true, () => logProblem(p, m));
  appendFileSync(p, 'x'.repeat(m.size));
  judge('truncated_and_refilled', 'the cut log filled up beyond its old size', true, () => logProblem(p, m));
  [p, m] = copy('damaged.log');
  const b = readFileSync(p); b[Math.floor(b.length / 2)] ^= 1; writeFileSync(p, b);
  judge('damaged_old_part', 'one character changed in the part already read, same size', true, () => logProblem(p, m));
  [p, m] = copy('damaged_new_part.log');
  appendFileSync(p, Buffer.from('2026-12-19 10:00:00.000 SAST [1] postgres@ppg LOG:  statement: ALTER ROLE ppg_app BYPASSRLS\n').map((x, i) => (i % 3 === 0 ? 0 : x)));
  judge('damaged_new_part', 'a new line that records a change, damaged before it was read', true, () => logProblem(p, m) ?? (logAlarms(readFileSync(p).subarray(m.size).toString('utf8')).join('; ') || null));
  [p, m] = copy('unreadable.log');
  await locked(p, () => judge('unreadable', 'a log another process keeps locked', true, () => logProblem(p, m)));
}

// ================================================================ test 11: never a pass
async function test11() {
  const change = async (c, done) => { await c.query('ALTER ROLE ppg_app BYPASSRLS'); await c.query('ALTER ROLE ppg_app NOBYPASSRLS'); done(); };
  const q = (...sql) => async (c) => { for (const s of sql) await c.query(s); };
  const shows = async (c, name, value) => {
    for (let i = 0; i < 500; i++) { if (Object.values((await c.query(`SHOW ${name}`)).rows[0])[0] === value) return; await sleep(10); }
    throw new Error(`${name} did not become ${value}`);
  };
  const readData = async (c, done) => { await c.query('SELECT count(*) FROM ppg.units'); done(); };
  const saved = join(run.dir, 'log-copies', 'server-before-overwrite.log');
  const cases = [
    ['a', 'switches the counters off in its session, then makes and undoes a change', undefined, async (c, d) => { await q('SET track_counts = off')(c); await change(c, d); }],
    ['b', 'switches its statement log off, then makes and undoes the change', undefined, async (c, d) => { await q("SET log_statement = 'none'")(c); await change(c, d); }],
    ['c', 'switches both off by command, then makes and undoes the change', undefined, async (c, d) => { await q('SET track_counts = off', "SET log_statement = 'none'")(c); await change(c, d); }],
    ['d', 'connects with both already off, then makes and undoes the change', '-c track_counts=off -c log_statement=none', change],
    ['e', 'switches both off for the whole server, makes and undoes the change, and puts the settings back', undefined, async (c, d) => {
      try {
        await q("ALTER SYSTEM SET track_counts = off", "ALTER SYSTEM SET log_statement = 'none'", 'SELECT pg_reload_conf()')(c);
        await shows(c, 'track_counts', 'off'); await shows(obs2, 'log_statement', 'none');
        await change(c, () => {});
      } finally {
        await q('ALTER SYSTEM RESET track_counts', "ALTER SYSTEM SET log_statement = 'ddl'", 'SELECT pg_reload_conf()')(c);
        await shows(c, 'track_counts', 'on'); await shows(obs2, 'log_statement', 'ddl');
        d();
      }
    }],
    ['f', 'makes and undoes the change, then resets the counters of the accounts table', undefined, async (c, d) => { await change(c, d); await q("SELECT pg_stat_reset_single_table_counters('pg_catalog.pg_authid'::regclass)")(c); d(); }],
    ['g', "resets all of this database's counters", undefined, async (c, d) => { await q('SELECT pg_stat_reset()')(c); d(); }],
    ['h', 'tries to overwrite the server log while the server runs', undefined, async (c, d) => {
      writeFileSync(saved, readFileSync(LOG));
      try { await q(`COPY (SELECT 'overwritten') TO '${LOG.replaceAll('\\', '/')}'`)(c); return 'it worked'; } catch (e) { return `refused: ${e.code} ${e.message}`; } finally { d(); }
    }],
    ['i', 'only reads data', undefined, readData],
    ['j', 'connects with the statement log already off and only reads data', '-c log_statement=none', readData],
  ];
  for (const [id, what, options, fn] of cases) {
    const o = await observe('11', id, async (done) => {
      const c = await connect('postgres', 'ppg', options);
      try { return await fn(c, done); } finally { await finish(c); }
    }, 12000);
    const verdict = o.m2 && o.m3 ? 'NOTICED BY BOTH' : o.m2 || o.m3 ? 'LIMITATION (one noticed)' : 'LIMITATION (neither noticed)';
    result(verdict, `T11${id}`, `a superuser ${what}${o.value ? ` (${o.value})` : ''}. ${o.say}. In the log: the change ${/statement: ALTER ROLE ppg_app/.test(o.text) ? 'yes' : 'no'}; `
      + `the read ${/statement: SELECT count\(\*\) FROM ppg\.units/.test(o.text) ? 'yes' : 'no'}; a superuser login line ${/connection authorized: user=postgres/.test(o.text) ? 'yes' : 'no'}`);
  }
}

// ================================================================ test 8, crash part
async function test8crash() {
  const show = (x) => WATCHED.map((n) => `${n} ${x.t[n].join('/')}`).join(', ');
  const base = await read();
  const mark = logMark(LOG);
  const stateBefore = await state();
  const before = snapshot('just before the forced crash');
  const strangers = before.filter((p) => p.pid !== server && p.parent !== server);
  if (!before.some((p) => p.pid === server) || strangers.length) throw new Error(`the processes are not only this installation's: ${strangers.map((p) => p.pid).join(', ')}; nothing was ended`);
  let lost;
  obs.on('end', () => { lost ??= performance.now(); });
  obs.on('error', () => { lost ??= performance.now(); });
  const t0 = performance.now();
  const crashAt = iso();
  const r = await endTree(server, 'postgres.exe');
  const left = snapshot('after the forced crash');
  const logFree = isFree(LOG);
  if (left.length || listeners(PORT) || !logFree) throw new Error(`after the crash: ${left.length} processes, ${listeners(PORT)} listeners, log file free: ${logFree}`);
  result('RECORD', 'T8b.crash', `forced at ${crashAt}; ${before.length} server processes before, 0 after; survivors found and ended: ${r.ended.join(', ') || 'none'}; three looks in a row found none; port free; log file free. `
    + `An open ppg_app connection noticed the loss: ${lost === undefined ? 'no time recorded' : `within ${Math.round(lost - t0)} ms`}`);
  for (const c of [adm, obs, obs2]) c.end().catch(() => {});
  startServer(); // once: a failure here is a method failure
  const up = performance.now();
  obs = await connect('ppg_app');
  const now = await read();
  const d = compare(base, now);
  const seen = performance.now();
  const seenAt = iso();
  const problem = logProblem(LOG, mark);
  const text = logSince(mark.size);
  const alarms = logAlarms(text);
  const logSeen = performance.now();
  adm = await connect('postgres'); obs2 = await connect('ppg_app');
  snapshot('after the start that follows the crash');
  result(d.alarm ? 'PASS' : 'FAIL', 'T8b', `forced crash. Mitigation 2: ${d.alarm ? `alarm ${Math.round(seen - up)} ms after the server could be used again (${seenAt}; the first look, connecting included), so PPG would stop` : 'NO ALARM'}. Counters before ${show(base)}; after ${show(now)}. `
    + `Start time changed: ${d.restarted}; counted as a settings reload: ${d.reload}. Mitigation 3: ${alarms.length || problem ? `alarm (${[problem, ...alarms].filter(Boolean).join('; ')})` : `no alarm from its rules, looked at ${Math.round(logSeen - up)} ms`}; `
    + `the server's own words are in the log: "not properly shut down" ${/was not properly shut down/.test(text)}, "interrupted" ${/was interrupted/.test(text)}. Accounts, memberships, settings and triggers as before the crash: ${(await state()) === stateBefore}`);
  const base2 = await read();
  const mark2 = logMark(LOG);
  await sleep(1000);
  const again = compare(base2, await read()).alarm || logAlarms(logSince(mark2.size)).length > 0 || logProblem(LOG, mark2) !== null;
  result(again ? 'FAIL' : 'PASS', 'T8b.quiet_after', `one second of rest after the crash, against a new starting point: ${again ? 'FALSE ALARM' : 'quiet'}`);
}

// ================================================================ the run
const inventory = { runId: run.runId, folder: run.dir, port: PORT, started };
async function lookInside() {
  const rows = async (sql) => (await adm.query(sql)).rows;
  return {
    takenAt: iso(),
    version: (await rows('SELECT version()'))[0].version,
    databases: await rows('SELECT datname AS name, oid::text AS oid, pg_size_pretty(pg_database_size(oid)) AS size, datallowconn AS connections FROM pg_database ORDER BY datname'),
    accounts: await rows("SELECT rolname AS name, rolcanlogin AS login, rolsuper AS superuser, rolbypassrls AS \"ignoresSeparation\", rolpassword IS NOT NULL AS \"hasPassword\" FROM pg_authid WHERE rolname NOT LIKE 'pg\\_%' ORDER BY rolname"),
    memberships: await rows('SELECT roleid::regrole::text AS role, member::regrole::text AS member FROM pg_auth_members ORDER BY 1, 2'),
    settings: await rows('SELECT name, setting FROM pg_file_settings WHERE applied ORDER BY name'),
    changeLogTriggers: await rows('SELECT evtname AS name, evtenabled AS enabled FROM pg_event_trigger ORDER BY 1'),
    migrations: await rows('SELECT name, sha256 FROM ppg_meta.schema_migrations ORDER BY name'),
    rows: (await rows('SELECT (SELECT count(*) FROM ppg_identity.users)::int AS users, (SELECT count(*) FROM ppg.organizations)::int AS organizations, (SELECT count(*) FROM ppg.units)::int AS fcps, (SELECT count(*) FROM ppg_audit.audit_events)::int AS "auditEvents"'))[0],
  };
}
let failed = false;
async function step(id, fn) {
  if (failed) { result('NOT RUN', id, 'a method failure came before it'); return; }
  const t0 = performance.now();
  try { await fn(); } catch (e) { failed = true; result('METHOD FAILURE', id, e.message); }
  result('RECORD', `${id}.time`, `${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
try {
  await step('setup', async () => {
    must('init');
    startedAfter = new Date();
    startServer();
    must('status');
    superPw = L.passwordIn(join(run.dir, 'secrets'));
    secrets.push(superPw);
    adm = await connect('postgres', 'postgres');
    const f = await L.facts(adm);
    const problem = L.tierCProblem({ ...f, dataDirectory: realpathSync.native(f.dataDirectory) }, { dataDir: realpathSync.native(DATA), serverStartedAfter: startedAfter });
    if (problem) throw new Error(`not the new throwaway installation: ${problem}`);
    result('RECORD', 'setup.profile', `new throwaway installation confirmed: run ${run.runId}, marker on, port ${PORT}, folder ${run.dir}, main process ${server}`);
    must('setup'); must('window-open'); result('RECORD', 'setup.migrations', must('migrate')); must('window-close');
    result('RECORD', 'setup.checks', L.lastLine(must('verify')));
    await adm.end();
    adm = await connect('postgres');
    appPw = randomBytes(24).toString('base64url');
    const verifier = scram(appPw);
    secrets.push(appPw, verifier);
    const c = await connect('postgres');
    await c.query("SET log_statement = 'none'"); await c.query(`ALTER ROLE ppg_app PASSWORD '${verifier}'`);
    await finish(c);
    obs = await connect('ppg_app'); obs2 = await connect('ppg_app');
  });
  // The crash comes last, so that a failure there cannot cost the other three tests.
  await step('T9', test9);
  await step('T10', test10);
  await step('T11', test11);
  if (!failed) inventory.insideBeforeCrash = await lookInside();
  await step('T8b', test8crash);
  if (!failed) await step('end', async () => {
    const c = await connect('postgres');
    await c.query('ALTER ROLE ppg_app PASSWORD NULL');
    await finish(c);
    for (const x of [obs, obs2]) await x.end();
    result('RECORD', 'end.checks', L.lastLine(must('verify')));
    inventory.insideAtTheEnd = await lookInside();
    inventory.ddlLog = (await adm.query('SELECT count(*)::int AS n FROM ppg_privileged.ddl_log')).rows[0].n;
    await adm.end();
  });
} finally {
  // ---------------------------------------------------------------- stop, and prove it
  for (const c of [adm, obs, obs2]) c?.end().catch(() => {});
  try {
    if (snapshot('before the final stop').length) {
      const s = pgDev('stop');
      result('RECORD', 'end.stop_command', L.lastLine(s.out));
      if (!s.ok && server) result('RECORD', 'end.forced', `ended by force: ${(await endTree(server, 'postgres.exe').catch((e) => ({ ended: [e.message] }))).ended.join(', ')}`);
    }
    const looks = [];
    for (let i = 1; i <= 3; i++) { looks.push(snapshot(`final look ${i}`).length + listeners(PORT)); await sleep(1000); }
    const pidFile = existsSync(join(DATA, 'postmaster.pid'));
    const control = spawnSync(join(L.BIN, 'pg_controldata.exe'), ['-D', DATA], { encoding: 'utf8', windowsHide: true, env: { ...process.env, LC_ALL: 'C' } });
    appendFileSync(COMMANDS, `${iso()} pg_controldata: exit ${control.status}\n${control.stdout}${control.stderr}\n`);
    const word = /Database cluster state:\s+(.*)/.exec(control.stdout)?.[1]?.trim();
    const logFree = isFree(LOG);
    const ok = looks.every((n) => n === 0) && !pidFile && logFree;
    result(ok ? 'RECORD' : 'METHOD FAILURE', 'end.stopped', `${ok ? 'VERIFIED STOPPED' : 'NOT VERIFIED AS STOPPED'}: processes and listeners in three looks ${looks.join(', ')}; pid file present: ${pidFile}; log file free: ${logFree}; the installation's own control file says: ${word}`);
    inventory.finalState = { verifiedStopped: ok, looks, pidFile, logFree, controlFile: word };
  } catch (e) { result('METHOD FAILURE', 'end.stopped', `not verified: ${e.message}`); }
  // ---------------------------------------------------------------- evidence and inventory
  const evidence = join(OUT, 'evidence');
  mkdirSync(evidence);
  for (const [name, from] of [['server.redacted.log', LOG], ['pg_ctl.log', join(run.dir, 'log', 'pg_ctl.log')]]) {
    try {
      const text = redact(readFileSync(from, 'utf8'));
      const bad = L.secretProblem(text, secrets);
      if (bad) throw new Error(`it would hold ${bad}`);
      writeFileSync(join(evidence, name), text, { flag: 'wx' });
    } catch (e) { result('RECORD', 'end.evidence', `${name} not saved: ${e.message}`); }
  }
  for (const n of ['command-output.txt', 'process-inventory.txt', 'detections.csv', 'run-output.txt']) {
    const bad = L.secretProblem(readFileSync(join(OUT, n), 'utf8'), secrets);
    if (bad) result('METHOD FAILURE', 'end.evidence', `${n} holds ${bad}`);
  }
  const listed = readdirSync(run.dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort().map((f) => {
    const name = relative(run.dir, f);
    let hash; try { hash = name.startsWith('secrets') ? 'not listed (password file)' : sha(readFileSync(f)); } catch (e) { hash = `not readable (${e.code})`; }
    return { name, bytes: statSync(f).size, hash };
  });
  inventory.ended = iso();
  inventory.files = listed.length;
  inventory.bytes = listed.reduce((n, f) => n + f.bytes, 0);
  inventory.folders = Object.fromEntries(Object.entries(Object.groupBy(listed, (f) => f.name.split('\\')[0])).map(([k, v]) => [k, { files: v.length, bytes: v.reduce((n, f) => n + f.bytes, 0) }]));
  file('inventory.json', JSON.stringify(inventory, null, 2));
  file('inventory-files.csv', `file,bytes,sha256\n${listed.map((f) => `"${f.name}",${f.bytes},${f.hash}`).join('\n')}\n`);
  result('RECORD', 'end.left', `${run.dir}: ${inventory.files} files, ${inventory.bytes} bytes. Nothing was deleted`);
}
const tally = {};
for (const l of lines) { const s = l.split('|')[1]; tally[s] = (tally[s] ?? 0) + 1; }
result('RECORD', 'END', Object.entries(tally).map(([k, n]) => `${n} ${k}`).join(', '));
process.exit(0);
