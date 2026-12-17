// Tier C (ADR-001 §14.1; node --run check:cluster): the tests that change the cluster, or need ppg_migrator or ppg_backup
// to log in, on disposable instances built for this run under the fixed Tier C root. Never the development instance.
//
//   node scripts/pg-cluster.ts
//
// 1. A new run folder <root>\ppg_tierc_<run id> (exclusive create; identity recorded; run.token). pg-dev.ts --throwaway
//    builds the instance in it: initdb, B1 setup, migrations 0001 to 0004 through a real change window.
// 2. The Tier C profile (this run's data directory, the markers, the port, the start time) before every lifecycle step.
//    Tier P's profile must refuse the instance.
// 3. One ppg_test_<16 hex> from template0 with §3.2a re-applied, its T3a lines, and the Tier L check.
// 4. T3b: pg_hba through real connection attempts. T22, database half: each change is made, the B1 to B4 checks run, the
//    change is rolled back (the application half waits for B6's drift check). T24: dump, restore into a second
//    disposable instance, compare.
// 5. The run evidence is exported and verified before each instance stops (D-090). The run folders are then listed for
//    the operator: automatic deletion stays off until §18 item 63 is shown (§14.1). Nothing here deletes a folder.
// Passwords are generated for this run, set as SCRAM hashes with statement logging off, removed at the end, never printed.
// Synthetic data only.
import { spawnSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, parse } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import * as L from './pg-lifecycle.ts';

const PORT = 55433; // pg-dev.ts --throwaway
const PG_DEV = join(import.meta.dirname, 'pg-dev.ts');
const SYSTEM32 = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');
const PPG_ROLES = ['ppg_owner', 'ppg_security', 'ppg_provisioner', 'ppg_audit_writer', 'ppg_ddl_logger', 'ppg_app', 'ppg_migrator', 'ppg_backup'];
const started = new Date().toISOString();

const lines: string[] = [];
let failures = 0;
const out = (line: string) => { lines.push(line); console.log(line); };
const result = (id: string, ok: boolean, detail: string) => { if (!ok) failures++; out(`${ok ? 'PASS' : 'FAIL'}|${id}|${detail}`); };
const note = (id: string, detail: string) => out(`RECORD|${id}|${detail}`);
function stop(message: string): never {
  console.error(`STOPPED: ${message}`);
  process.exit(1);
}
// As pg-dev.ts: the SCRAM-SHA-256 hash PostgreSQL stores, so the password itself never reaches the server.
function scram(password: string) {
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  const storedKey = createHash('sha256').update(createHmac('sha256', salted).update('Client Key').digest()).digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();
  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

// ---------------------------------------------------------------- the Tier C root and run folders (§14.1 safeguards 1 to 4)
function rootProblem() {
  const root = L.TIERC_ROOT;
  const protectedDirs = [parse(root).root, homedir(), L.REPO, L.DEV_HOME, join(L.DEV_HOME, 'data')];
  if (protectedDirs.some((d) => L.sameDir(root, d) || L.isInside(d, root))) return `${root} is, or holds, a protected folder`;
  if (!existsSync(root)) mkdirSync(root);
  for (let p = root; dirname(p) !== p; p = dirname(p)) if (lstatSync(p).isSymbolicLink()) return `${p} is a link or junction`;
  return statSync(root).isDirectory() ? null : `${root} is not a folder`;
}

type Run = { runId: string; dir: string; identity: Record<string, string> };
function newRun(): Run {
  const runId = randomBytes(16).toString('hex'); // 128-bit
  const dir = join(L.TIERC_ROOT, `ppg_tierc_${runId}`);
  mkdirSync(dir); // exclusive: fails if anything is already there, so a folder is never reused
  const st = statSync(dir, { bigint: true });
  const ps = spawnSync(join(SYSTEM32, 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command',
    '(Get-Acl -LiteralPath $env:PPG_RUN_DIR).GetOwner([Security.Principal.SecurityIdentifier]).Value; [Security.Principal.WindowsIdentity]::GetCurrent().User.Value'],
  { env: { ...process.env, PPG_RUN_DIR: dir }, encoding: 'utf8', windowsHide: true });
  const [owner, me] = ps.stdout.trim().split(/\r?\n/).map((s) => s.trim());
  if (ps.status !== 0 || !owner || owner !== me) stop(`${dir}: its owner (${owner ?? 'unreadable'}) is not this account. It is left for the operator.`);
  writeFileSync(join(dir, 'run.token'), runId, { flag: 'wx' });
  return { runId, dir, identity: { path: realpathSync.native(dir), volumeSerial: String(st.dev), fileId: String(st.ino), created: st.birthtime.toISOString(), ownerSid: owner } };
}

// ---------------------------------------------------------------- one instance at a time, on port 55433
const pgDev = (dir: string, cmd: string) => {
  const r = spawnSync(process.execPath, [PG_DEV, cmd, '--throwaway', dir], { encoding: 'utf8', windowsHide: true });
  return { ok: r.status === 0, out: `${r.stdout}${r.stderr}`.trim() };
};
function must(dir: string, cmd: string) {
  const r = pgDev(dir, cmd);
  if (!r.ok) throw new Error(`pg-dev.ts ${cmd}: ${L.lastLine(r.out)}`);
  return r.out;
}
const real = (p: string) => (existsSync(p) ? realpathSync.native(p) : p);
const secrets: string[] = [];
let c: pg.Client | undefined; // superuser, maintenance database postgres
let p: pg.Client | undefined; // superuser, ppg
let running: Run | undefined;
let startedAfter = new Date();
let password = '';
let appPassword = false;

const profile = (run: Run): L.Profile => async () => {
  const f = await L.facts(c!);
  return L.tierCProblem({ ...f, dataDirectory: real(f.dataDirectory) }, { dataDir: real(join(run.dir, 'data')), serverStartedAfter: startedAfter });
};
const envOf = (run: Run) => L.pgEnv(join(run.dir, 'secrets'), PORT);
async function connectAll(withPpg: boolean) {
  c = await L.connect(PORT, password, 'postgres');
  p = withPpg ? await L.connect(PORT, password, 'ppg') : undefined;
}
async function closeAll() {
  await p?.end().catch(() => {});
  await c?.end().catch(() => {});
  p = c = undefined;
}
async function up(run: Run) {
  must(run.dir, 'init');
  startedAfter = new Date();
  must(run.dir, 'start');
  running = run;
  must(run.dir, 'status');
  password = L.passwordIn(join(run.dir, 'secrets'));
  secrets.push(password);
  await connectAll(false);
  const problem = await profile(run)();
  if (problem) throw new L.Refused(`Tier C refused the new instance: ${problem}`);
}
async function restart(run: Run, checkStatus: boolean) {
  await closeAll();
  must(run.dir, 'stop');
  must(run.dir, 'start');
  if (checkStatus) must(run.dir, 'status');
  await connectAll(true);
  const problem = await profile(run)();
  if (problem) throw new L.Refused(`Tier C refused the restarted instance: ${problem}`);
}
async function down(run: Run) {
  if (c) {
    if (appPassword) await c.query('ALTER ROLE ppg_app PASSWORD NULL; ALTER ROLE ppg_backup PASSWORD NULL').catch(() => {});
    appPassword = false;
    if ((await c.query("SELECT rolcanlogin FROM pg_roles WHERE rolname = 'ppg_migrator'").catch(() => ({ rows: [{}] }))).rows[0]?.rolcanlogin) pgDev(run.dir, 'window-close');
  }
  await closeAll();
  const r = pgDev(run.dir, 'stop');
  running = undefined;
  return r;
}
const val = async (cl: pg.Client, sql: string, params: unknown[] = []) => Object.values((await cl.query(sql, params)).rows[0] ?? {})[0];

// ---------------------------------------------------------------- the B1 to B4 checks, inside the caller's transaction
const CHECKS = readFileSync(join(L.INSTALL, 'checks.sql'), 'utf8');
const CHECKS_BODY = CHECKS.replace(/^BEGIN TRANSACTION READ ONLY;\r?$/m, '').replace(/^COMMIT;\r?$/m, '');
if (CHECKS_BODY.length !== CHECKS.length - 'BEGIN TRANSACTION READ ONLY;'.length - 'COMMIT;'.length) stop('checks.sql no longer has its own BEGIN and COMMIT lines.');
const CHECKS_SCHEMA = readFileSync(join(L.INSTALL, 'checks_schema.sql'), 'utf8');
/** The lines that do not pass. */
async function detect(cl: pg.Client) {
  const found: string[] = [];
  for (const text of [CHECKS_BODY, CHECKS_SCHEMA]) found.push(...(await cl.query({ text, rowMode: 'array' })).rows.map((r) => String(r[0])));
  return found.filter((l) => !l.startsWith('PASS|'));
}

// T22 (§14.2): the changes the drift check must catch. Each runs in a transaction that is rolled back.
const T22: [string, string][] = [
  ['role_attribute', 'ALTER ROLE ppg_app CREATEDB'],
  ['membership', 'GRANT ppg_owner TO ppg_app'],
  ['database_permission', 'GRANT CREATE ON DATABASE ppg TO ppg_app'],
  ['database_setting', "ALTER DATABASE ppg SET work_mem = '8MB'"],
  ['event_trigger_disabled', 'ALTER EVENT TRIGGER ppg_ddl_end DISABLE'],
  ['truncate_guard_disabled', 'ALTER TABLE ppg.units DISABLE TRIGGER units_deny_truncate'],
  ['truncate_guard_dropped', 'DROP TRIGGER units_deny_truncate ON ppg.units'],
  ['on_unit_insert_disabled', 'ALTER TABLE ppg.units DISABLE TRIGGER on_unit_insert'],
  ['on_unit_insert_dropped', 'DROP TRIGGER on_unit_insert ON ppg.units'],
  ['policy_changed', 'ALTER POLICY tenant_guard ON ppg.units USING (true) WITH CHECK (true)'],
  ['function_body_changed', 'CREATE OR REPLACE FUNCTION ppg_privileged.deny_truncate() RETURNS trigger LANGUAGE plpgsql '
    + 'SET search_path = pg_catalog, pg_temp AS $fn$ BEGIN RETURN NULL; END $fn$'],
  ['extension_added', 'CREATE EXTENSION pgcrypto SCHEMA public'],
  ['column_grant', 'GRANT UPDATE (name) ON ppg.units TO ppg_app'],
  ['truncate_grant', 'GRANT TRUNCATE ON ppg.units TO ppg_app'],
  ['app_isolation_default', "ALTER ROLE ppg_app SET default_transaction_isolation = 'serializable'"],
  ['statistics_target', 'ALTER TABLE ppg.units ALTER COLUMN name SET STATISTICS 500'],
  ['extended_statistics', 'CREATE STATISTICS ppg.t22_units ON organization_id, code FROM ppg.units'],
  ['third_event_trigger', 'CREATE EVENT TRIGGER t22_extra ON ddl_command_start EXECUTE FUNCTION ppg_privileged.log_ddl()'],
  ['log_ddl_owner', 'ALTER FUNCTION ppg_privileged.log_ddl() OWNER TO postgres'],
  ['ddl_logger_login', 'ALTER ROLE ppg_ddl_logger LOGIN'],
  ['ddl_logger_grant', 'GRANT SELECT ON ppg_privileged.ddl_log TO ppg_ddl_logger'],
];
async function t22(prefix: string, cl: pg.Client) {
  const base = await detect(cl);
  result(`${prefix}.baseline`, base.length === 0, base.length ? base.join('; ') : 'every check passes before the changes');
  const judge = (id: string, sql: string, outcome: string) => {
    if (outcome.startsWith('caught')) result(`${prefix}.${id}`, true, `${sql.slice(0, 90)}: ${outcome}`);
    else if (outcome === 'not caught') note(`${prefix}.${id}`, `${sql.slice(0, 90)}: not caught by the B1 to B4 checks; B6's drift check (§8.4) must catch it`);
    else result(`${prefix}.${id}`, false, `${sql.slice(0, 90)}: ${outcome}`);
  };
  const caught = (found: string[]) => (found.length ? `caught by ${found.map((l) => l.split('|')[1]).join(', ')}` : 'not caught');
  for (const [id, sql] of T22) {
    let outcome: string;
    await cl.query('BEGIN');
    try {
      await cl.query(sql);
      outcome = caught(await detect(cl));
    } catch (e) {
      outcome = `the change failed: ${(e as Error).message}`;
    } finally {
      await cl.query('ROLLBACK');
    }
    judge(id, sql, outcome);
  }
  // ALTER SYSTEM cannot run in a transaction: change it, reload, check, put the 01_cluster.sql value back, reload.
  let outcome: string;
  try {
    await cl.query("ALTER SYSTEM SET log_statement = 'none'");
    await cl.query('SELECT pg_reload_conf()');
    await sleep(500);
    outcome = caught(await detect(cl));
  } catch (e) {
    outcome = `the change failed: ${(e as Error).message}`;
  } finally {
    await cl.query("ALTER SYSTEM SET log_statement = 'ddl'");
    await cl.query('SELECT pg_reload_conf()');
    await sleep(500);
  }
  judge('alter_system_reload', "ALTER SYSTEM SET log_statement = 'none' and reload", outcome);
  const after = await detect(cl);
  result(`${prefix}.undone`, after.length === 0, after.length ? after.join('; ') : 'every check passes again after each change was undone');
}

/** T24's comparison: the FCPs, their unit.created events, the audit count, log_ddl and the event triggers. */
async function snapshot(cl: pg.Client) {
  const q = async (sql: string) => JSON.stringify((await cl.query(sql)).rows);
  return {
    fcps: await q('SELECT id, organization_id, code, name FROM ppg.units ORDER BY id'),
    unitCreated: await q("SELECT id, organization_id, target_type, target_id FROM ppg_audit.audit_events WHERE action = 'unit.created' ORDER BY id"),
    auditRows: await q('SELECT count(*)::int AS n FROM ppg_audit.audit_events'),
    logDdl: await q(`SELECT proowner::regrole::text AS owner, prosecdef, proacl::text AS acl, proconfig FROM pg_proc
      WHERE oid = 'ppg_privileged.log_ddl()'::regprocedure`),
    eventTriggers: await q('SELECT evtname, evtevent, evtenabled, evtowner::regrole::text AS owner, evtfoid::regprocedure::text AS fn FROM pg_event_trigger ORDER BY evtname'),
  };
}

async function exportFor(run: Run, tier: 'C' | 'Restore', label: string, extra: Record<string, unknown>) {
  try {
    const oid = Number(await val(c!, "SELECT oid::text FROM pg_database WHERE datname = 'ppg'"));
    const dir = await L.exportEvidence(p!, {
      runId: run.runId, tier, label, database: 'ppg', oid, started, results: [...lines], catalog: L.checkLines(envOf(run), 'ppg'),
      logs: [join(run.dir, 'log', 'server.log'), join(run.dir, 'log', 'pg_ctl.log')], secrets, extra: { runDirectory: run.identity, ...extra },
    });
    result(`${label}.evidence`, true, `exported, verified and read-only: ${dir}`);
  } catch (e) {
    result(`${label}.evidence`, false, `not exported: ${(e as Error).message}`);
  }
}

// ================================================================ the run
const rp = rootProblem();
if (rp) stop(`Tier C refused its scratch root: ${rp}.`);
const runs: Run[] = [];

try {
  // ---------------------------------------------------------------- the source instance
  const src = newRun();
  runs.push(src);
  await up(src);
  result('TierC.profile', true, "this run's data directory, ppg.disposable_instance = on, no ppg.instance_purpose, port 55433, started by this run");
  const tp = L.tierPProblem(await L.facts(c!));
  result('TierC.tier_p_refuses', tp !== null, `Tier P's profile on this instance: ${tp}`);
  must(src.dir, 'setup');
  must(src.dir, 'window-open');
  const m1 = must(src.dir, 'migrate');
  const m2 = must(src.dir, 'migrate');
  must(src.dir, 'window-close');
  result('TierC.migrations', m1.includes('0004_application_functions.sql') && m2.includes('Nothing to apply.'), `${m1.replaceAll(/\r?\n/g, ' ')} Again: ${m2}`);
  p = await L.connect(PORT, password, 'ppg');
  const base = L.checkLines(envOf(src), 'ppg');
  result('TierC.checks', base.length > 100 && base.every((l) => l.startsWith('PASS|')), `${base.filter((l) => l.startsWith('PASS|')).length} of ${base.length} pass`);

  // ---------------------------------------------------------------- one test database, through the shared library
  const testDb = `ppg_test_${randomBytes(8).toString('hex')}`;
  const testOid = await L.createTestDb(c!, profile(src), testDb, 'template0', src.runId);
  for (const l of await L.databaseChecks(c!, testDb, src.runId)) {
    const [s, id, ...d] = l.split('|');
    result(id, s === 'PASS', d.join('|'));
  }
  const seenIn = async (db: string) => {
    const t = await L.connect(PORT, password, db);
    try {
      return (await t.query("SELECT current_database() AS database, current_setting('ppg.test_run', true) AS marker")).rows[0];
    } finally {
      await t.end();
    }
  };
  const other = 'f'.repeat(32);
  result('TierL.refuses_ppg', L.tierLProblem(await seenIn('ppg'), src.runId) !== null, `ppg: ${L.tierLProblem(await seenIn('ppg'), src.runId)}`);
  result('TierL.accepts_this_run', L.tierLProblem(await seenIn(testDb), src.runId) === null, `${testDb} carries this run's marker`);
  result('TierL.refuses_other_run', L.tierLProblem(await seenIn(testDb), other) !== null, `for another run ID: ${L.tierLProblem(await seenIn(testDb), other)}`);

  // ---------------------------------------------------------------- T3b: pg_hba through real connection attempts
  const appPw = randomBytes(24).toString('base64url');
  const backupPw = randomBytes(24).toString('base64url');
  secrets.push(appPw, backupPw);
  await c!.query("SET log_statement = 'none'");
  await c!.query(`ALTER ROLE ppg_app PASSWORD '${scram(appPw)}'`);
  await c!.query(`ALTER ROLE ppg_backup PASSWORD '${scram(backupPw)}'`);
  await c!.query('RESET log_statement');
  appPassword = true;
  must(src.dir, 'window-open');
  const migPw = readFileSync(join(src.dir, 'secrets', 'migrator.pgpass'), 'utf8').split(/\r?\n/)[0].split(':').at(-1)!;
  secrets.push(migPw);
  const pw: Record<string, string> = { ppg_app: appPw, ppg_migrator: migPw, ppg_backup: backupPw, postgres: password };
  async function attempt(user: string, database: string, extra: Record<string, unknown> = {}) {
    const cl = new pg.Client({ host: '127.0.0.1', port: PORT, user, password: pw[user] ?? 'not-a-password', database, connectionTimeoutMillis: 10000, ...extra });
    try {
      await cl.connect();
      await cl.end();
      return 'connected';
    } catch (e) {
      return (e as Error).message;
    }
  }
  const hbaRejects = (m: string) => m.startsWith('pg_hba.conf rejects');
  for (const role of ['ppg_app', 'ppg_migrator', 'ppg_backup']) {
    for (const db of ['ppg', testDb]) {
      const got = await attempt(role, db);
      const wantIn = !(role === 'ppg_backup' && db !== 'ppg');
      result(`T3b.${role}.${db === 'ppg' ? 'ppg' : 'ppg_test'}`, wantIn ? got === 'connected' : hbaRejects(got), got);
    }
  }
  for (const role of PPG_ROLES) {
    const got: string[] = [];
    for (const db of ['postgres', 'template1', 'ppg_other', 'ppg_test_x', 'ppg_test_template']) got.push(`${db}: ${await attempt(role, db)}`);
    result(`T3b.${role}.elsewhere`, got.every((g) => hbaRejects(g.slice(g.indexOf(': ') + 2))), got.map((g) => g.slice(0, g.indexOf(': ') + 2 + 40)).join('; '));
  }
  for (const role of ['postgres', 'ppg_app', 'ppg_migrator', 'ppg_backup']) {
    const got = await attempt(role, 'ppg', { replication: 'true' });
    result(`T3b.replication.physical.${role}`, got.startsWith('pg_hba.conf rejects replication connection'), got);
  }
  for (const role of ['ppg_app', 'ppg_backup']) {
    const got = await attempt(role, 'ppg', { replication: 'database' });
    result(`T3b.replication.logical.${role}`, got !== 'connected', got);
  }
  note('T3b.replication.logical.postgres', `the superuser's logical replication connection to ppg: ${await attempt('postgres', 'ppg', { replication: 'database' })}`);
  for (const [user, db] of [['ppg_nosuch', 'ppg'], ['nosuch', 'postgres']]) {
    const got = await attempt(user, db);
    result(`T3b.unknown_role.${user}`, hbaRejects(got), got);
  }
  await c!.query('BEGIN');
  try {
    await c!.query('CREATE ROLE t3b_fresh LOGIN');
    const fresh = await val(c!, "SELECT format('ppg %s, %s %s', has_database_privilege('t3b_fresh', 'ppg', 'CONNECT')::text, $1::text, has_database_privilege('t3b_fresh', $1::text, 'CONNECT')::text)", [testDb]);
    result('T3b.fresh_role_no_connect', String(fresh) === `ppg false, ${testDb} false`, `a new role's CONNECT: ${fresh}`);
  } finally {
    await c!.query('ROLLBACK');
  }

  // First match decides (§3.2c): a broad line after section 3 changes nothing; before section 2 it lets a PPG role in.
  const HBA = join(src.dir, 'data', 'pg_hba.conf');
  const original = readFileSync(HBA, 'utf8');
  const hba = original.split('\n');
  const afterSection3 = hba.findIndex((l) => /^local\s+all\s+ppg_app,ppg_migrator,ppg_backup\s+reject/.test(l)) + 1;
  const beforeSection2 = hba.findIndex((l) => /^host\s+ppg,/.test(l));
  if (afterSection3 < 1 || beforeSection2 < 0) throw new Error("pg_hba.conf doesn't have the §3.2c sections");
  const broad = 'host     all                         all                                127.0.0.1/32   scram-sha-256';
  async function withBroadLine(at: number) {
    const edited = [...hba];
    edited.splice(at, 0, broad);
    writeFileSync(HBA, edited.join('\n'));
    await c!.query('SELECT pg_reload_conf()');
    await sleep(1500);
    const errors = Number(await val(c!, 'SELECT count(*) FROM pg_hba_file_rules WHERE error IS NOT NULL'));
    return `${errors} rule errors; ppg_app to postgres: ${await attempt('ppg_app', 'postgres')}`;
  }
  try {
    const late = await withBroadLine(afterSection3);
    result('T3b.first_match.broad_line_after_section_3', late.startsWith('0 rule errors') && late.includes('pg_hba.conf rejects'), late);
    const early = await withBroadLine(beforeSection2);
    result('T3b.first_match.broad_line_before_section_2', early.startsWith('0 rule errors') && early.endsWith('connected'), early);
  } finally {
    writeFileSync(HBA, original);
    await c!.query('SELECT pg_reload_conf()');
    await sleep(1500);
  }
  const restored = await attempt('ppg_app', 'postgres');
  result('T3b.first_match.restored', readFileSync(HBA, 'utf8') === original && hbaRejects(restored), `the §3.2c file again; ppg_app to postgres: ${restored}`);

  // A non-loopback client, simulated with a second loopback address the 127.0.0.1/32 lines don't cover (needs a restart).
  await c!.query("ALTER SYSTEM SET listen_addresses = 'localhost,127.0.0.2'");
  await restart(src, false);
  const second = await attempt('postgres', 'postgres', { host: '127.0.0.2' });
  if (second.includes('rejects connection for host "127.0.0.2"')) result('T3b.non_loopback', true, second);
  else note('T3b.non_loopback', `not simulated this way: ${second}`);
  await c!.query('ALTER SYSTEM RESET listen_addresses');
  await restart(src, true);
  result('T3b.listen_addresses_restored', true, 'localhost only again; pg-dev.ts status passes');
  must(src.dir, 'window-close');
  await c!.query('ALTER ROLE ppg_app PASSWORD NULL; ALTER ROLE ppg_backup PASSWORD NULL');
  appPassword = false;

  // ---------------------------------------------------------------- T22, database half
  await t22('T22', p!);

  // ---------------------------------------------------------------- T24: a committed synthetic fixture, dumped and restored
  const token = randomBytes(32).toString('hex');
  await p!.query('BEGIN');
  const pa = await val(p!, `INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin)
    VALUES ('t24-pa@example.test', 'T24 test platform admin', 'not-a-hash', true) RETURNING id`);
  const adm = await val(p!, `INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin)
    VALUES ('t24-admin@example.test', 'T24 test admin', 'not-a-hash', false) RETURNING id`);
  await p!.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')",
    [createHash('sha256').update(token, 'utf8').digest('hex'), adm]);
  const org = await val(p!, `INSERT INTO ppg.organizations (name, name_key, country, created_by)
    VALUES ('T24 Synthetic Org', 't24 synthetic org', 'RW', $1) RETURNING id`, [pa]);
  await p!.query("INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'org_admin', $3)", [adm, org, pa]);
  await p!.query("SELECT set_config('ppg.session_token', $1, true)", [token]);
  for (const [name, code] of [['T24 FCP one', 'RW9301'], ['T24 FCP two', 'RW9302']]) {
    await p!.query('INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3)', [org, name, code]);
  }
  await p!.query('COMMIT');
  const before = await snapshot(p!);
  result('T24.fixture', JSON.parse(before.fcps).length === 2 && JSON.parse(before.unitCreated).length === 2, `2 FCPs and their 2 unit.created events in the source`);
  const dump = join(src.dir, 'ppg.dump');
  const d = spawnSync(join(L.BIN, 'pg_dump.exe'), ['-Fc', '-f', dump, '-d', 'ppg'], { env: envOf(src), encoding: 'utf8', windowsHide: true });
  result('T24.dump', d.status === 0, d.status === 0 ? `pg_dump -Fc of ppg, by the superuser (backup controls D9 are OPEN): ${statSync(dump).size} bytes` : L.lastLine(d.stderr));
  await exportFor(src, 'C', 'tierc', { testDatabase: { name: testDb, oid: testOid } });
  const s1 = await down(src);
  result('TierC.stopped', s1.ok, s1.out);

  // ---------------------------------------------------------------- the restore instance (same interlocks as Tier C)
  const dst = newRun();
  runs.push(dst);
  await up(dst);
  result('T24.profile', true, 'a second disposable instance: its own run folder, data directory, markers and start time');
  const inst = L.psql(envOf(dst), ['-d', 'postgres', '-f', join(L.INSTALL, '01_cluster.sql')]);
  if (inst.status !== 0) throw new Error(`01_cluster.sql: ${L.lastLine(inst.stderr)}`);
  const r = spawnSync(join(L.BIN, 'pg_restore.exe'), ['--exit-on-error', '--single-transaction', '-d', 'ppg', dump], { env: envOf(dst), encoding: 'utf8', windowsHide: true });
  result('T24.restore', r.status === 0, r.status === 0 ? 'roles and settings by 01_cluster.sql, then pg_restore of the dump in one transaction' : L.lastLine(r.stderr));
  p = await L.connect(PORT, password, 'ppg');
  const vr = pgDev(dst.dir, 'verify');
  result('T24.checks', vr.ok, L.lastLine(vr.out));
  const sessions = Number(await val(c!, "SELECT count(*) FROM pg_stat_activity WHERE backend_type = 'client backend' AND pid NOT IN (pg_backend_pid(), $1)", [Number(await val(p, 'SELECT pg_backend_pid()'))]));
  result('T24.no_sessions', sessions === 0, `${sessions} other client sessions after the restore`);
  const after = await snapshot(p);
  for (const k of Object.keys(before) as (keyof typeof before)[]) result(`T24.same.${k}`, after[k] === before[k], after[k] === before[k] ? `as in the source: ${after[k].slice(0, 120)}` : `source ${before[k].slice(0, 120)}; restored ${after[k].slice(0, 120)}`);
  await t22('T24.T22', p);
  await exportFor(dst, 'Restore', 'restore', { restoredFrom: src.runId });
  const s2 = await down(dst);
  result('T24.stopped', s2.ok, s2.out);
} catch (e) {
  result('TierC.unexpected', false, (e as Error).message);
} finally {
  if (running) {
    const r = await down(running);
    note('TierC.stopped_after_error', r.out);
  }
  // §14.1: deletion stays off until §18 item 63 is shown, so every run folder is left and listed.
  for (const run of runs) note('TierC.left_for_operator', `${run.dir} ${JSON.stringify(run.identity)}`);
}
const counts = ['PASS', 'FAIL', 'RECORD'].map((k) => `${lines.filter((l) => l.startsWith(`${k}|`)).length} ${k}`).join(', ');
console.log(failures ? `${counts}. ${failures} Tier C checks failed.` : `${counts}. All Tier C checks passed.`);
process.exitCode = failures ? 1 : 0;
