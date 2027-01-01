// The test harness's shared database-lifecycle library (ADR-001 §14.1, D-092). Tier P (pg-test-db.ts: the development
// instance) and Tier C (pg-cluster.ts: disposable instances) both use it. Each entry module fixes its own profile in code;
// no configuration file, environment variable or argument can select or relax one. CREATE, DROP and ALTER DATABASE appear
// only in this file and those two modules (test/harness-interlocks.test.ts checks that), and every function here that
// issues one checks the caller's profile first. Synthetic data only; nothing here touches app/.data.
import { spawnSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import pg from 'pg';
import { approvedList } from './approved-list.ts';

export const DEV_PORT = 55432;
export const TEMPLATE = 'ppg_test_template';
export const DEV_HOME = join(homedir(), 'PPG_Dev');
export const BIN = join(DEV_HOME, 'pgsql', 'bin');
export const TIERC_ROOT = join(homedir(), 'PPG_TierC'); // fixed here, never from configuration (§14.1, safeguard 1)
export const EVIDENCE_ROOT = join(homedir(), 'PPG_Dev_Evidence'); // D-090: outside Git, read-only, with a SHA-256 list
export const APP = resolve(import.meta.dirname, '..');
export const REPO = resolve(APP, '..');
export const INSTALL = join(APP, 'db', 'install');
export const MIGRATIONS = join(APP, 'db', 'migrations');
const RESERVED = ['ppg', 'postgres', 'template0', 'template1', TEMPLATE];
const TEST_DB = /^ppg_test_[0-9a-f]{16}$/;
export const RUN_ID = /^[0-9a-f]{32}$/;
const SYSTEM32 = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');

export class Refused extends Error {}
export type Facts = { purpose: string; disposable: string; port: number; serverPort: number; dataDirectory: string; startedAt: Date };
export type Profile = () => Promise<string | null>;
export type RunRecord = { runId: string; database: string; oid: number; createdAt?: string };

// ---------------------------------------------------------------- decisions (pure, so every wrong target can be tested)
const parts = (p: string) => resolve(p).toLowerCase().split(/[\\/]+/).filter(Boolean);
/** a is strictly inside b, compared by path components (so ...\scratch2 is not inside ...\scratch), ignoring case. */
export function isInside(a: string, b: string) {
  const pa = parts(a);
  const pb = parts(b);
  return pa.length > pb.length && pb.every((p, i) => pa[i] === p);
}
export const sameDir = (a: string, b: string) => parts(a).join('\\') === parts(b).join('\\');

/** Tier P: only the development instance (its marker, its port). null means accepted. */
export function tierPProblem(f: Facts): string | null {
  if (f.disposable !== '') return 'the instance carries ppg.disposable_instance';
  if (f.purpose !== 'development') return 'the instance does not carry ppg.instance_purpose = development';
  if (f.port !== DEV_PORT || f.serverPort !== DEV_PORT) return `the port is not the development port ${DEV_PORT}`;
  return null;
}

/** Tier C and Restore: only the disposable instance this run created and started. */
export function tierCProblem(f: Facts, run: { dataDir: string; serverStartedAfter: Date }): string | null {
  if (f.purpose !== '') return 'the instance carries ppg.instance_purpose';
  if (f.disposable !== 'on') return 'the instance does not carry ppg.disposable_instance = on';
  if (f.port === DEV_PORT || f.serverPort === DEV_PORT) return 'this is the development port';
  if (!isInside(run.dataDir, TIERC_ROOT)) return "this run's data directory is not under the Tier C root";
  if (!sameDir(f.dataDirectory, run.dataDir)) return "the server's data directory is not the one this run created";
  if (!(f.startedAt > run.serverStartedAfter)) return 'the server was not started by this run';
  return null;
}

export function nameProblem(name: string): string | null {
  if (RESERVED.includes(name)) return `${name} is never a test database`;
  return TEST_DB.test(name) ? null : `${JSON.stringify(name)} is not ppg_test_ followed by 16 hex digits`;
}

/** Tier P teardown: the database this run created, unchanged, with its evidence exported and verified. */
export function dropProblem(rec: RunRecord, seen: { oid: number | null; marker: string | null; evidence: string | null }) {
  return nameProblem(rec.database)
    ?? (RUN_ID.test(rec.runId) ? null : 'not a run ID')
    ?? (seen.oid === null ? `${rec.database} does not exist` : null)
    ?? (seen.oid !== rec.oid ? `its OID ${seen.oid} is not the OID ${rec.oid} recorded at creation` : null)
    ?? (seen.marker !== rec.runId ? "its ppg.test_run marker is not this run's ID" : null)
    ?? (seen.evidence ? `no verified evidence export: ${seen.evidence}` : null);
}

/** Tier L: only inside the database Tier P provisioned for this run. */
export function tierLProblem(seen: { database: string; marker: string | null }, runId: string) {
  if (seen.database === 'ppg') return 'this is the ppg database';
  return nameProblem(seen.database) ?? (seen.marker === runId ? null : "its ppg.test_run marker is not this run's ID");
}

/** Evidence is rejected, never trimmed, if it holds a secret (§14.1, run evidence item 6). */
export function secretProblem(text: string, secrets: string[]) {
  if (/SCRAM-SHA-256\$/.test(text)) return 'a SCRAM verifier';
  if (/PASSWORD\s+'/i.test(text)) return 'a password statement';
  if (secrets.some((s) => s.length >= 8 && text.includes(s))) return 'a password of this run';
  return null;
}

// ---------------------------------------------------------------- the instance
export const passwordIn = (secrets: string) => readFileSync(join(secrets, 'pgpass.conf'), 'utf8').split(/\r?\n/)[0].split(':').at(-1)!;
export async function connect(port: number, password: string, database: string, user = 'postgres') {
  const c = new pg.Client({ host: '127.0.0.1', port, user, password, database });
  await c.connect();
  return c;
}
export async function facts(c: pg.Client): Promise<Facts> {
  return (await c.query(`SELECT coalesce(current_setting('ppg.instance_purpose', true), '') AS purpose,
    coalesce(current_setting('ppg.disposable_instance', true), '') AS disposable, current_setting('port')::int AS port,
    coalesce(inet_server_port(), -1) AS "serverPort", current_setting('data_directory') AS "dataDirectory",
    pg_postmaster_start_time() AS "startedAt"`)).rows[0];
}
async function refuseUnless(profile: Profile) {
  const p = await profile();
  if (p) throw new Refused(`wrong instance: ${p}`);
}
// As pg-dev.ts: the SCRAM-SHA-256 hash PostgreSQL stores, so the password itself never reaches the server.
export function scram(password: string) {
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  const storedKey = createHash('sha256').update(createHmac('sha256', salted).update('Client Key').digest()).digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();
  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}
export const pgEnv = (secrets: string, port: number) =>
  ({ ...process.env, PGPASSFILE: join(secrets, 'pgpass.conf'), PGHOST: 'localhost', PGPORT: String(port), PGUSER: 'postgres', PGDATABASE: 'postgres' });
export const psql = (env: NodeJS.ProcessEnv, args: string[]) => spawnSync(join(BIN, 'psql.exe'),
  ['-X', '-q', '-At', '-w', '-v', 'ON_ERROR_STOP=1', ...args], { env, encoding: 'utf8', windowsHide: true });
export const lastLine = (s: string) => s.trim().split(/\r?\n/).at(-1) ?? '';

/** The B1 to B4 checks (T1, T2, T3a, T4, T25(7), logging), as pg-dev.ts verify runs them, in database db. */
export function checkLines(env: NodeJS.ProcessEnv, db: string) {
  const lines: string[] = [];
  for (const [file, extra] of [['checks.sql', []], ['checks_schema.sql', ['-1']]] as const) {
    const r = psql(env, [...extra, '-d', db, '-f', join(INSTALL, file)]);
    if (r.status !== 0) return [`FAIL|${file}|psql exit ${r.status}: ${lastLine(r.stderr)}`];
    lines.push(...r.stdout.split(/\r?\n/).filter(Boolean));
  }
  return lines;
}

export const sha256Of = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
/** `disposable`: also those that are approved for disposable installations only. */
export const approvedHashes = (disposable = false) => approvedList(readFileSync(join(MIGRATIONS, 'approved.sha256'), 'utf8'), disposable);

// ---------------------------------------------------------------- databases (each checks the profile first)
export async function observe(c: pg.Client, name: string) {
  const r = (await c.query(`SELECT d.oid::text AS oid, d.datallowconn AS "allowConn",
      (SELECT substr(x, 14) FROM pg_db_role_setting s, unnest(s.setconfig) x
       WHERE s.setdatabase = d.oid AND s.setrole = 0 AND starts_with(x, 'ppg.test_run=')) AS marker
    FROM pg_database d WHERE d.datname = $1::text`, [name])).rows[0];
  return { oid: r ? Number(r.oid) : null, marker: (r?.marker as string | null) ?? null, allowConn: r?.allowConn as boolean | undefined };
}

export async function leftovers(c: pg.Client) {
  return (await c.query(`SELECT d.datname AS name, d.oid::text AS oid, (SELECT string_agg(x, ' ') FROM pg_db_role_setting s,
      unnest(s.setconfig) x WHERE s.setdatabase = d.oid AND s.setrole = 0) AS settings
    FROM pg_database d WHERE d.datname LIKE 'ppg\\_test\\_%' AND d.datname <> $1::text ORDER BY 1`, [TEMPLATE])).rows;
}

/** A test database for this run (§14.1): created, §3.2a re-applied, its run marker set. Returns its OID. */
export async function createTestDb(c: pg.Client, profile: Profile, name: string, template: string, runId: string) {
  await refuseUnless(profile);
  const p = nameProblem(name) ?? (RUN_ID.test(runId) ? null : 'not a run ID')
    ?? ([TEMPLATE, 'template0'].includes(template) ? null : `${template} is not a template this harness uses`);
  if (p) throw new Refused(p);
  await c.query(`CREATE DATABASE ${name} TEMPLATE ${template} OWNER postgres`);
  // A copy gets the default permissions (PUBLIC may connect and create temporary tables) until §3.2a is applied again.
  await c.query(`REVOKE ALL ON DATABASE ${name} FROM PUBLIC`);
  await c.query(`GRANT CONNECT ON DATABASE ${name} TO ppg_app, ppg_login, ppg_migrator, ppg_backup`);
  await c.query(`ALTER DATABASE ${name} SET ppg.test_run = '${runId}'`);
  return (await observe(c, name)).oid!;
}

/** Tier P teardown: drops the database only if dropProblem finds nothing. Never WITH (FORCE). */
export async function dropTestDb(c: pg.Client, profile: Profile, rec: RunRecord) {
  await refuseUnless(profile);
  const seen = await observe(c, rec.database);
  const p = dropProblem(rec, { ...seen, evidence: verifyEvidence(rec.runId, 'tierp', rec.oid) });
  if (p) throw new Refused(p);
  await c.query(`DROP DATABASE ${rec.database}`); // fails if any session remains; the caller reports it
}

/** Tier P rebuild of ppg_test_template (an explicit command, never part of a normal run). */
export async function dropTemplate(c: pg.Client, profile: Profile) {
  await refuseUnless(profile);
  if ((await observe(c, TEMPLATE)).oid !== null) await c.query(`DROP DATABASE ${TEMPLATE}`);
}
export async function createTemplate(c: pg.Client, profile: Profile) {
  await refuseUnless(profile);
  await c.query(`CREATE DATABASE ${TEMPLATE} TEMPLATE template0 OWNER postgres`);
  await c.query(`REVOKE ALL ON DATABASE ${TEMPLATE} FROM PUBLIC`);
  return (await observe(c, TEMPLATE)).oid!;
}
export async function closeTemplate(c: pg.Client, profile: Profile) {
  await refuseUnless(profile);
  await c.query(`ALTER DATABASE ${TEMPLATE} ALLOW_CONNECTIONS false`);
}

/** The template as pg-test-db.ts rebuild-template makes it: 02_ppg.sql, then every approved migration, by its approved SHA-256. */
export async function buildTemplate(c: pg.Client, profile: Profile, env: NodeJS.ProcessEnv, disposable = false) {
  await createTemplate(c, profile);
  const steps = [['-1', '-f', join(INSTALL, '02_ppg.sql')], ...[...approvedHashes(disposable)].sort().map(([name, sha]) => {
    if (sha256Of(join(MIGRATIONS, name)) !== sha) throw new Refused(`${name} is not the approved file`);
    return ['-1', '-v', `name=${name}`, '-v', `sha=${sha}`, '-f', join(INSTALL, 'migrate_before.sql'), '-f', join(MIGRATIONS, name), '-f', join(INSTALL, 'migrate_after.sql')];
  })];
  for (const s of steps) { const x = psql(env, [...s, '-d', TEMPLATE]); if (x.status !== 0) throw new Error(`template: ${lastLine(x.stderr)}`); }
  await closeTemplate(c, profile);
}

/** Never half-written: the watcher may read it at any moment. */
function saveRecord(runs: string, rec: { runId: string; dropping?: string }) {
  const file = join(runs, `${rec.runId}.json`);
  writeFileSync(`${file}.new`, JSON.stringify(rec, null, 2));
  renameSync(`${file}.new`, file);
}
/** Announces the drop, runs it, and closes the record. PostgreSQL shows a database as invalid while it is being dropped. */
export async function dropRegistered(runs: string, rec: RunRecord, drop: () => Promise<unknown>) {
  saveRecord(runs, { ...rec, dropping: new Date().toISOString() });
  await drop();
  renameSync(join(runs, `${rec.runId}.json`), join(runs, `${rec.runId}.dropped.json`));
}

/**
 * A test database with its run record. The record is written before the database exists (oid null) and completed when it
 * is ready, so that the watcher (pg-watch.ts) can tell it from a database nobody registered.
 */
export async function provisionTestDb(c: pg.Client, profile: Profile, runs: string, template: string): Promise<RunRecord> {
  await refuseUnless(profile);
  const runId = randomBytes(16).toString('hex');
  const database = `ppg_test_${randomBytes(8).toString('hex')}`;
  const started = { runId, database, oid: null, createdAt: new Date().toISOString() };
  saveRecord(runs, started);
  try {
    const oid = await createTestDb(c, profile, database, template, runId);
    const version = String((await c.query("SELECT format('%s:%s', oid, xmin) AS v FROM pg_database WHERE datname = $1::text", [database])).rows[0].v);
    const rec = { ...started, oid, version };
    saveRecord(runs, rec);
    return rec;
  } catch (e) {
    if ((await observe(c, database)).oid === null) rmSync(join(runs, `${runId}.json`)); // nothing was made
    throw e;
  }
}

/** What pg-watch-test.ts does to databases on purpose. Only on a disposable instance, whatever the caller's profile says. */
const CHANGES = {
  copy_ppg: (n: string) => `CREATE DATABASE ${n} TEMPLATE ppg`,
  create_empty: (n: string) => `CREATE DATABASE ${n} TEMPLATE template0`,
  drop: (n: string) => `DROP DATABASE ${n}`,
  rename: (n: string, to: string) => `ALTER DATABASE ${n} RENAME TO ${to}`,
  set_work_mem: (n: string) => `ALTER DATABASE ${n} SET work_mem = '8MB'`,
  reset_work_mem: (n: string) => `ALTER DATABASE ${n} RESET work_mem`,
  mark: (n: string, run: string) => `ALTER DATABASE ${n} SET ppg.test_run = '${run}'`,
  owner: (n: string, to: string) => `ALTER DATABASE ${n} OWNER TO ${to}`,
  used: (n: string, group: string) => `ALTER DATABASE ${n} SET ppg.test_used = '${group}'`, // pg-groups.ts: D-091, used once
};
/** The group of tests that has used this database, or null. */
export async function usedBy(c: pg.Client, name: string): Promise<string | null> {
  return (await c.query(`SELECT substr(x, 15) AS used FROM pg_db_role_setting s JOIN pg_database d ON d.oid = s.setdatabase, unnest(s.setconfig) x
    WHERE d.datname = $1::text AND s.setrole = 0 AND starts_with(x, 'ppg.test_used=')`, [name])).rows[0]?.used ?? null;
}
export async function disposableChange(c: pg.Client, profile: Profile, change: keyof typeof CHANGES, name: string, arg = '') {
  await refuseUnless(profile);
  const f = await facts(c);
  if (f.disposable !== 'on' || f.purpose !== '' || f.port === DEV_PORT || f.serverPort === DEV_PORT) throw new Refused('not a disposable instance');
  if (![name, arg].every((x) => /^[a-z0-9_]*$/.test(x)) || !name) throw new Refused('not a plain name');
  await c.query(CHANGES[change](name, arg));
}
/** What the tests try on databases as ppg_watch, an account that may do none of it. Kept here because these commands stand in no other test file. */
export const DATABASE_TRIES = (n: string) => ['CREATE DATABASE ppg_try', `DROP DATABASE ${n}`, `ALTER DATABASE ${n} RENAME TO ppg_try`, `ALTER DATABASE ${n} OWNER TO ppg_watch`,
  `ALTER DATABASE ${n} SET work_mem = '8MB'`, `ALTER DATABASE ${n} CONNECTION LIMIT 1`, `ALTER DATABASE ${n} IS_TEMPLATE true`];
// T22 (§14.2): the changes the drift check must catch. Each runs in a transaction that is rolled back.
export const T22: [string, string][] = [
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
  ['every_account_setting', "ALTER ROLE ALL SET row_security = 'off'"],
  ['statistics_target', 'ALTER TABLE ppg.units ALTER COLUMN name SET STATISTICS 500'],
  ['extended_statistics', 'CREATE STATISTICS ppg.t22_units ON organization_id, code FROM ppg.units'],
  ['third_event_trigger', 'CREATE EVENT TRIGGER t22_extra ON ddl_command_start EXECUTE FUNCTION ppg_privileged.log_ddl()'],
  ['log_ddl_owner', 'ALTER FUNCTION ppg_privileged.log_ddl() OWNER TO postgres'],
  ['ddl_logger_login', 'ALTER ROLE ppg_ddl_logger LOGIN'],
  ['ddl_logger_grant', 'GRANT SELECT ON ppg_privileged.ddl_log TO ppg_ddl_logger'],
];

/** The T3a lines for a provisioned test database (§14.1, "Database-level settings after provisioning"). */
export async function databaseChecks(c: pg.Client, name: string, runId: string) {
  const r = await c.query(`
    WITH d AS (SELECT * FROM pg_database WHERE datname = $1::text),
    role AS (SELECT rolname AS name FROM pg_roles WHERE rolname LIKE 'ppg\\_%')
    SELECT 'T3a.test_database' AS id,
           d.datdba = 'postgres'::regrole AND NOT d.datistemplate AND d.datallowconn AND d.datacl IS NOT NULL
           AND NOT EXISTS (SELECT FROM aclexplode(d.datacl) a WHERE a.grantee = 0) AS ok,
           format('owner %s, template %s, connections allowed %s, access %s', d.datdba::regrole, d.datistemplate,
                  d.datallowconn, d.datacl) AS detail
    FROM d
    UNION ALL
    SELECT 'T3a.test_database.settings',
           coalesce((SELECT array_agg(x ORDER BY x) FROM pg_db_role_setting s, unnest(s.setconfig) x
                     WHERE s.setdatabase = d.oid AND s.setrole = 0), '{}') = ARRAY['ppg.test_run=' || $2::text]
           AND NOT EXISTS (SELECT FROM pg_db_role_setting s WHERE s.setdatabase = d.oid AND s.setrole <> 0),
           coalesce((SELECT string_agg(format('%s: %s', s.setrole::regrole, array_to_string(s.setconfig, ', ')), '; ')
                     FROM pg_db_role_setting s WHERE s.setdatabase = d.oid), 'none')
    FROM d
    UNION ALL
    SELECT 'T3a.test_database.' || r.name,
           has_database_privilege(r.name, $1::text, 'CONNECT') = (r.name IN ('ppg_app', 'ppg_login', 'ppg_migrator', 'ppg_backup'))
           AND NOT has_database_privilege(r.name, $1::text, 'CREATE') AND NOT has_database_privilege(r.name, $1::text, 'TEMPORARY'),
           format('connect %s, create %s, temporary %s', has_database_privilege(r.name, $1::text, 'CONNECT'),
                  has_database_privilege(r.name, $1::text, 'CREATE'), has_database_privilege(r.name, $1::text, 'TEMPORARY'))
    FROM role r
    ORDER BY 1`, [name, runId]);
  return r.rows.map((x) => `${x.ok === true ? 'PASS' : 'FAIL'}|${x.id}|${x.detail}`);
}

// ---------------------------------------------------------------- run evidence (§14.1, D-090)
const me = () => `${process.env.USERDOMAIN}\\${process.env.USERNAME}`.toLowerCase();
export function aclProblem(dir: string) {
  const r = spawnSync(join(SYSTEM32, 'icacls.exe'), [dir], { encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) return 'its access rights could not be read';
  const aces = r.stdout.replace(dir, '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.includes(':('));
  const others = aces.filter((a) => a.slice(0, a.indexOf(':(')).toLowerCase() !== me());
  return aces.length && !others.length ? null : `others have access to it: ${others.join(', ') || 'no entries'}`;
}

/** The evidence folder: outside every test target and every folder that is cleaned automatically; this user only. */
export function evidenceRootProblem() {
  const root = EVIDENCE_ROOT;
  const outside = [tmpdir(), process.env.TEMP, process.env.TMP, TIERC_ROOT, DEV_HOME, REPO, process.env.OneDrive]
    .filter((x): x is string => !!x);
  if (outside.some((x) => sameDir(root, x) || isInside(root, x) || isInside(x, root))) return `${root} is inside or around a test or temporary folder`;
  if (!existsSync(root)) {
    mkdirSync(root);
    spawnSync(join(SYSTEM32, 'icacls.exe'), [root, '/inheritance:r', '/grant:r', `${process.env.USERDOMAIN}\\${process.env.USERNAME}:(OI)(CI)F`],
      { encoding: 'utf8', windowsHide: true });
  }
  for (let p = root; dirname(p) !== p; p = dirname(p)) if (lstatSync(p).isSymbolicLink()) return `${p} is a link or junction`;
  const acl = aclProblem(root);
  return acl ? `${root}: ${acl}` : null;
}

function sourceCommit() {
  const git = join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Git', 'cmd', 'git.exe');
  const head = spawnSync(git, ['-C', REPO, 'rev-parse', 'HEAD'], { encoding: 'utf8', windowsHide: true });
  const dirty = spawnSync(git, ['-C', REPO, 'status', '--porcelain', '--', 'app'], { encoding: 'utf8', windowsHide: true });
  if (head.status !== 0) return 'unknown';
  return `${head.stdout.trim()}${dirty.stdout.trim() ? ' with uncommitted changes in app/' : ''}`;
}

export type Evidence = {
  runId: string; tier: 'P' | 'C' | 'Restore'; label: string; database: string; oid: number; started: string;
  results: string[]; catalog: string[]; logs: string[]; secrets: string[]; extra: Record<string, unknown>;
};

/** Exports the run's evidence from database e.database (c is connected to it), verifies it and makes it read-only. */
export async function exportEvidence(c: pg.Client, e: Evidence) {
  const root = evidenceRootProblem();
  if (root) throw new Refused(root);
  const rowCounts: Record<string, number> = {};
  const tables: Record<string, unknown> = {};
  let head: { database: string; oid: string; version: string };
  // One read-only REPEATABLE READ snapshot: every count and every row from the same moment (item 4).
  await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  try {
    head = (await c.query(`SELECT current_database() AS database, (SELECT oid::text FROM pg_database
      WHERE datname = current_database()) AS oid, version()`)).rows[0];
    if (head.database !== e.database || Number(head.oid) !== e.oid) throw new Refused("connected to another database than the run's");
    const registry = (await c.query("SELECT to_regclass('ppg_meta.table_classification') IS NOT NULL AS ok")).rows[0].ok
      ? (await c.query('SELECT relation, class FROM ppg_meta.table_classification ORDER BY relation')).rows : [];
    for (const { relation, class: cls } of registry as { relation: string; class: string }[]) {
      if (!/^ppg[a-z_]*\.[a-z][a-z0-9_]*$/.test(relation)) throw new Refused(`unexpected table name ${relation}`);
      rowCounts[relation] = Number((await c.query(`SELECT count(*) AS n FROM ${relation}`)).rows[0].n);
      // identity_restricted tables (password and token hashes) only as counts (item 6).
      if (cls === 'audit_restricted' || cls === 'privileged') {
        const rows = (await c.query(`SELECT * FROM ${relation} ORDER BY 1`)).rows;
        if (rows.length !== rowCounts[relation]) throw new Refused(`${relation}: ${rows.length} rows exported, ${rowCounts[relation]} counted`);
        tables[relation] = rows;
      }
    }
    tables['ppg_audit.denial_counters'] = (await c.query("SELECT to_regclass('ppg_audit.denial_counters') IS NOT NULL AS ok")).rows[0].ok
      ? (await c.query('SELECT * FROM ppg_audit.denial_counters ORDER BY 1')).rows : 'not built: D-078 and D5 are OPEN';
  } finally {
    await c.query('COMMIT');
  }
  const prefix = `${e.runId}.${e.label}`;
  const title = `# PPG run evidence: run ${e.runId}, ${e.label}, tier ${e.tier}, database ${e.database} (OID ${e.oid})\n`;
  const adr = join(REPO, '03_ARCHITECTURE_DECISIONS', 'ADR-001_DATABASE_AND_TENANT_ISOLATION.md');
  const files: [string, string][] = [
    [`${prefix}.metadata.json`, JSON.stringify({
      runId: e.runId, tier: e.tier, label: e.label, database: e.database, oid: e.oid, version: head.version,
      sourceCommit: sourceCommit(), adr: `ADR-001 revision 14 (file SHA-256 ${sha256Of(adr)})`,
      started: e.started, ended: new Date().toISOString(), rowCounts, ...e.extra,
    }, null, 2)],
    [`${prefix}.audit_and_ddl_log.json`, JSON.stringify({ runId: e.runId, oid: e.oid, tables }, null, 2)],
    [`${prefix}.results.txt`, title + e.results.join('\n') + '\n'],
    [`${prefix}.catalog.txt`, title + e.catalog.join('\n') + '\n'],
    ...e.logs.map((f) => [`${prefix}.${basename(f)}`, title + readFileSync(f, 'utf8')] as [string, string]),
  ];
  for (const [name, text] of files) {
    const s = secretProblem(text, e.secrets);
    if (s) throw new Refused(`${name} would hold ${s}; nothing was exported`);
  }
  const dir = join(EVIDENCE_ROOT, e.runId);
  const manifest = join(dir, `${prefix}.manifest.sha256`);
  if ([manifest, ...files.map(([name]) => join(dir, name))].some((f) => existsSync(f))) {
    throw new Refused(`this run's ${e.label} evidence is already in ${dir}; evidence is never overwritten`);
  }
  if (!existsSync(dir)) mkdirSync(dir);
  // Never overwrite: 'wx' also fails if a file appeared meanwhile (item 5).
  for (const [name, text] of files) writeFileSync(join(dir, name), text, { flag: 'wx' });
  writeFileSync(manifest, files.map(([name]) => `${sha256Of(join(dir, name))}  ${name}\n`).join(''), { flag: 'wx' });
  const problem = verifyEvidence(e.runId, e.label, e.oid);
  if (problem) throw new Refused(`the export did not verify: ${problem}`);
  for (const [name] of files) chmodSync(join(dir, name), 0o444);
  chmodSync(manifest, 0o444);
  return dir;
}

/** null if this run's export for this label and database is complete and unchanged. */
export function verifyEvidence(runId: string, label: string, oid: number): string | null {
  if (!RUN_ID.test(runId)) return 'not a run ID';
  const dir = join(EVIDENCE_ROOT, runId);
  const manifest = join(dir, `${runId}.${label}.manifest.sha256`);
  if (!existsSync(manifest)) return 'no evidence export for this run';
  const lines = readFileSync(manifest, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('  '));
  const want = ['metadata.json', 'audit_and_ddl_log.json', 'results.txt', 'catalog.txt'].map((f) => `${runId}.${label}.${f}`);
  if (!want.every((w) => lines.some(([, name]) => name === w))) return 'the export is incomplete';
  for (const [hash, name] of lines) {
    if (!name?.startsWith(`${runId}.${label}.`)) return `the manifest lists a file of another run: ${name}`;
    if (!existsSync(join(dir, name))) return `${name} is missing`;
    if (sha256Of(join(dir, name)) !== hash) return `${name} has changed`;
  }
  const meta = JSON.parse(readFileSync(join(dir, `${runId}.${label}.metadata.json`), 'utf8'));
  return meta.runId === runId && meta.oid === oid ? null : 'the export is for another run or database';
}
