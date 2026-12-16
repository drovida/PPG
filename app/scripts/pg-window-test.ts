// B2 tests on a throwaway instance (ADR-001 §8.5, §14.2): the change window, the migration runner, and what a
// real ppg_migrator login can and can't do. Covers T28 (a), (c), (d), (e), (g); T25 (5), (8); T21 (h);
// and T3b for ppg_migrator.
//
//   node scripts/pg-window-test.ts --throwaway <folder>
//
// The instance must be running, with B1 applied and no window open. It refuses the development instance.
// It leaves ddl_log rows and the migration registry with its rows; everything else is undone.
// T28 (b) and (f) are left out: they cover options M1 and M3, which weren't chosen (D-082).
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import pg from 'pg';

const args = process.argv.slice(2);
const folder = args.includes('--throwaway') ? args[args.indexOf('--throwaway') + 1] : undefined;
if (!folder) stop('Give the throwaway folder with --throwaway <folder>.');
const ROOT = resolve(folder);
const PORT = 55433;
const PG_DEV = join(import.meta.dirname, 'pg-dev.ts');
const REAL_MIGRATIONS = join(import.meta.dirname, '..', 'db', 'migrations');
const TEST_MIGRATIONS = join(ROOT, 'migrations-test');
const SERVER_LOG = join(ROOT, 'log', 'server.log');
const MIGRATOR_PGPASS = join(ROOT, 'secrets', 'migrator.pgpass');
const FUNCTION_OWNERS = ['ppg_owner', 'ppg_security', 'ppg_provisioner', 'ppg_audit_writer'];

function stop(message: string): never {
  console.error(`STOPPED: ${message}`);
  process.exit(1);
}

let failures = 0;
function result(id: string, ok: boolean, detail: string) {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}|${id}|${detail}`);
}
const record = (id: string, detail: string) => console.log(`RECORD|${id}|${detail}`);

const passwordIn = (file: string) => readFileSync(file, 'utf8').split(/\r?\n/)[0].split(':').at(-1)!;
const sha256Of = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

function pgDev(command: string, ...extra: string[]) {
  const r = spawnSync(process.execPath, [PG_DEV, command, '--throwaway', ROOT, ...extra], { encoding: 'utf8', windowsHide: true });
  return { status: r.status, out: `${r.stdout}${r.stderr}`.trim() };
}

async function connect(user: string, password: string, database = 'ppg') {
  const c = new pg.Client({ host: '127.0.0.1', port: PORT, user, password, database });
  c.on('error', () => {}); // a session the server ends must not crash the test
  await c.connect();
  return c;
}

async function codeOf(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
    return 'none';
  } catch (e) {
    return (e as { code?: string }).code ?? (e as Error).message;
  }
}

const loginCode = (user: string, password: string, database = 'ppg') =>
  codeOf(async () => (await connect(user, password, database)).end());

/** Runs one statement under a role in a transaction that is always rolled back; returns its SQLSTATE. */
async function attempt(c: pg.Client, role: string | null, sql: string) {
  await c.query('BEGIN');
  try {
    if (role) {
      const set = await codeOf(() => c.query(`SET LOCAL ROLE ${role}`));
      if (set !== 'none') return `SET ROLE failed ${set}`;
    }
    return await codeOf(() => c.query(sql));
  } finally {
    await c.query('ROLLBACK');
  }
}

const sup = await connect('postgres', passwordIn(join(ROOT, 'secrets', 'pgpass.conf')));
const one = async (sql: string, params: unknown[] = []) => Object.values((await sup.query(sql, params)).rows[0] ?? {})[0];

// ---------------------------------------------------------------- refuse anything but a throwaway instance
const marker = await one("SELECT current_setting('ppg.disposable_instance', true) = 'on' AND current_setting('port') <> '55432'");
if (marker !== true) stop('This is not a throwaway instance.');
if (await one("SELECT rolcanlogin OR EXISTS (SELECT FROM pg_auth_members WHERE member = r.oid) FROM pg_roles r WHERE rolname = 'ppg_migrator'")) {
  stop('A window is open. Close it first (pg-dev.ts window-close).');
}
if (existsSync(TEST_MIGRATIONS)) stop(`${TEST_MIGRATIONS} already exists; use a new throwaway instance.`);
const startMark = Number(await one('SELECT coalesce(max(id), 0) FROM ppg_privileged.ddl_log'));
const passwords: string[] = [];

try {
  // ---------------------------------------------------------------- between windows (M2)
  const closedLogin = await loginCode('ppg_migrator', 'not-the-password');
  result('T28.closed.login_refused', closedLogin !== 'none', `code ${closedLogin}`);

  await sup.query('BEGIN');
  const asMigrator = await codeOf(() => sup.query('SET LOCAL ROLE ppg_migrator'));
  const reach = asMigrator === 'none'
    ? (await sup.query("SELECT current_user AS u, has_schema_privilege('ppg', 'USAGE') AS ppg, has_schema_privilege('ppg_admin', 'USAGE') AS admin, "
        + "has_schema_privilege('ppg_identity', 'USAGE') AS identity")).rows[0]
    : undefined;
  await sup.query('ROLLBACK');
  result('T28.c.superuser_can_act_as_migrator', asMigrator === 'none' && reach?.u === 'ppg_migrator',
    `SET ROLE ${asMigrator}; as ppg_migrator: USAGE on ppg ${reach?.ppg}, ppg_identity ${reach?.identity}, ppg_admin ${reach?.admin}`);
  result('T28.c.no_data_authority_between_windows', reach?.ppg === false && reach?.identity === false,
    'without its memberships the migrator reaches no PPG data schema');

  // ---------------------------------------------------------------- open a window
  const opened = pgDev('window-open');
  result('B2.window_open', opened.status === 0, opened.out);
  const pw = passwordIn(MIGRATOR_PGPASS);
  passwords.push(pw);
  const members = (await sup.query(`SELECT m.roleid::regrole::text AS role, m.inherit_option, m.set_option, m.admin_option
    FROM pg_auth_members m WHERE m.member = 'ppg_migrator'::regrole ORDER BY 1`)).rows;
  result('B2.window_memberships', members.length === 4 && members.every((m) => FUNCTION_OWNERS.includes(m.role)
      && !m.inherit_option && m.set_option && !m.admin_option),
    members.map((m) => `${m.role} (inherit ${m.inherit_option}, set ${m.set_option}, admin ${m.admin_option})`).join(', '));
  result('B2.window_password_is_scram', await one(
    "SELECT rolpassword LIKE 'SCRAM-SHA-256$4096:%' FROM pg_authid WHERE rolname = 'ppg_migrator'") === true, 'stored as a SCRAM hash');

  // ---------------------------------------------------------------- T3b for ppg_migrator
  result('T3b.migrator_to_ppg', await loginCode('ppg_migrator', pw) === 'none', 'login with the window password');
  for (const db of ['postgres', 'template1']) {
    const code = await loginCode('ppg_migrator', pw, db);
    result(`T3b.migrator_to_${db}`, code === '28000', `code ${code} (pg_hba rejects)`);
  }

  // ---------------------------------------------------------------- T25 (5) and T21 (h): a real migrator login
  const m = await connect('ppg_migrator', pw);
  const cases: [string, string][] = [
    ['replace_log_ddl', 'CREATE OR REPLACE FUNCTION ppg_privileged.log_ddl() RETURNS event_trigger LANGUAGE plpgsql AS $$BEGIN END$$'],
    ['alter_log_ddl', 'ALTER FUNCTION ppg_privileged.log_ddl() SECURITY INVOKER'],
    ['drop_log_ddl', 'DROP FUNCTION ppg_privileged.log_ddl()'],
    ['call_log_ddl', 'SELECT ppg_privileged.log_ddl()'],
    ['read_ddl_log', 'SELECT count(*) FROM ppg_privileged.ddl_log'],
    ['insert_ddl_log', "INSERT INTO ppg_privileged.ddl_log (event, login_role, set_role, txid) VALUES ('x', 'x', 'x', pg_current_xact_id())"],
    ['update_ddl_log', "UPDATE ppg_privileged.ddl_log SET event = 'x'"],
    ['delete_ddl_log', 'DELETE FROM ppg_privileged.ddl_log'],
    ['truncate_ddl_log', 'TRUNCATE ppg_privileged.ddl_log'],
    ['disable_event_trigger', 'ALTER EVENT TRIGGER ppg_ddl_end DISABLE'],
    ['drop_event_trigger', 'DROP EVENT TRIGGER ppg_ddl_drop'],
    ['become_ddl_logger', 'SET LOCAL ROLE ppg_ddl_logger'],
    ['become_app', 'SET LOCAL ROLE ppg_app'],
    ['become_backup', 'SET LOCAL ROLE ppg_backup'],
    ['become_postgres', 'SET LOCAL ROLE postgres'],
    ['create_role', 'CREATE ROLE t21_probe'],
    ['grant_membership', 'GRANT ppg_owner TO ppg_app'],
    ['alter_database', "ALTER DATABASE ppg SET work_mem = '8MB'"],
    ['alter_role_setting', "ALTER ROLE ppg_app SET work_mem = '8MB'"],
    ['own_log_statement', "SET LOCAL log_statement = 'none'"],
  ];
  for (const [id, sql] of cases) {
    const codes: string[] = [];
    for (const role of [null, ...FUNCTION_OWNERS]) codes.push(`${role ?? 'itself'} ${await attempt(m, role, sql)}`);
    result(`T25.5.${id}`, codes.every((c) => c.endsWith(' 42501')), codes.join(', '));
  }
  const alterSystem = await codeOf(() => m.query("ALTER SYSTEM SET work_mem = '8MB'"));
  result('T21.h.alter_system', alterSystem === '42501', `itself ${alterSystem}`);

  // ---------------------------------------------------------------- the migration runner
  mkdirSync(TEST_MIGRATIONS);
  copyFileSync(join(REAL_MIGRATIONS, '0001_migration_registry.sql'), join(TEST_MIGRATIONS, '0001_migration_registry.sql'));
  const write = (name: string, sql: string) => writeFileSync(join(TEST_MIGRATIONS, name), sql);
  write('0002_b2_probe_create.sql', 'SET LOCAL ROLE ppg_owner;\nCREATE TABLE ppg.b2_probe (id integer PRIMARY KEY);\nRESET ROLE;\n');
  write('0003_b2_probe_drop.sql', 'SET LOCAL ROLE ppg_owner;\nDROP TABLE ppg.b2_probe;\nRESET ROLE;\n');
  const approve = (...names: string[]) => writeFileSync(join(TEST_MIGRATIONS, 'approved.sha256'),
    names.map((n) => `${sha256Of(join(TEST_MIGRATIONS, n))}  ${n}\n`).join(''));
  const migrate = () => pgDev('migrate', '--migrations', TEST_MIGRATIONS);
  const registry = async () => (await sup.query('SELECT name, sha256, applied_by FROM ppg_meta.schema_migrations ORDER BY name')).rows;
  const exists = async (name: string) => (await one('SELECT to_regclass($1) IS NOT NULL', [name])) === true;
  const base = ['0001_migration_registry.sql', '0002_b2_probe_create.sql', '0003_b2_probe_drop.sql'];

  approve(...base);
  const mark = Number(await one('SELECT coalesce(max(id), 0) FROM ppg_privileged.ddl_log'));
  const first = migrate();
  const rows = first.status === 0 ? await registry() : [];
  result('B2.migrate.applies_and_records', first.status === 0 && rows.length === 3
      && rows.every((r, i) => r.name === base[i] && r.sha256 === sha256Of(join(TEST_MIGRATIONS, base[i])) && r.applied_by === 'ppg_migrator'),
    first.out.replaceAll(/\r?\n/g, ' '));
  const created = (await sup.query(`SELECT login_role, set_role FROM ppg_privileged.ddl_log
    WHERE id > $1 AND event = 'ddl_command_end' AND command_tag = 'CREATE TABLE' AND object_identity = 'ppg.b2_probe'`, [mark])).rows;
  result('T25.8.identity_create', created.length === 1 && created[0].login_role === 'ppg_migrator' && created[0].set_role === 'ppg_owner',
    created.map((r) => `login ${r.login_role}, role ${r.set_role}`).join('; ') || 'no row');
  const dropped = (await sup.query(`SELECT login_role, set_role FROM ppg_privileged.ddl_log
    WHERE id > $1 AND event = 'sql_drop' AND object_type = 'table' AND object_identity = 'ppg.b2_probe'`, [mark])).rows;
  result('T25.8.identity_drop', dropped.length === 1 && dropped[0].login_role === 'ppg_migrator' && dropped[0].set_role === 'ppg_owner',
    dropped.map((r) => `login ${r.login_role}, role ${r.set_role}`).join('; ') || 'no row');

  const again = migrate();
  result('B2.migrate.never_twice', again.status === 0 && again.out.includes('Nothing to apply') && (await registry()).length === 3, again.out);

  write('0004_b2_extra.sql', 'SET LOCAL ROLE ppg_owner;\nCREATE TABLE ppg.b2_unlisted (id integer);\nRESET ROLE;\n');
  const unlisted = migrate();
  result('B2.migrate.refuses_unapproved', unlisted.status === 1 && unlisted.out.includes('Not on the approved list')
    && !(await exists('ppg.b2_unlisted')) && (await registry()).length === 3, unlisted.out);

  write('0004_b2_extra.sql', 'SET LOCAL ROLE ppg_owner;\nCREATE TABLE ppg.b2_fail (id integer);\nSELECT 1 / 0;\nRESET ROLE;\n');
  approve(...base, '0004_b2_extra.sql');
  const failing = migrate();
  const failLogged = Number(await one("SELECT count(*) FROM ppg_privileged.ddl_log WHERE object_identity = 'ppg.b2_fail'"));
  result('B2.migrate.failure_undone', failing.status === 1 && failing.out.includes('failed and was undone')
    && !(await exists('ppg.b2_fail')) && failLogged === 0 && (await registry()).length === 3,
    `${failing.out}; ddl_log rows for it: ${failLogged}`);
  rmSync(join(TEST_MIGRATIONS, '0004_b2_extra.sql'));
  approve(...base);

  const original = readFileSync(join(TEST_MIGRATIONS, base[1]));
  appendFileSync(join(TEST_MIGRATIONS, base[1]), '-- changed after it was applied\n');
  const tampered = migrate();
  result('B2.migrate.refuses_changed', tampered.status === 1 && tampered.out.includes('has changed since it was applied'), tampered.out);
  writeFileSync(join(TEST_MIGRATIONS, base[1]), original);

  write('0000_b2_early.sql', 'SELECT 1;\n');
  approve(...base, '0000_b2_early.sql');
  const early = migrate();
  result('B2.migrate.refuses_out_of_order', early.status === 1 && early.out.includes('Older than the last applied'), early.out);
  rmSync(join(TEST_MIGRATIONS, '0000_b2_early.sql'));
  approve(...base);
  const settled = migrate();
  result('B2.migrate.settled', settled.status === 0 && settled.out.includes('Nothing to apply'), settled.out);

  // ---------------------------------------------------------------- T28 (a) and (d): closing the window
  await sup.query('ALTER ROLE ppg_migrator NOLOGIN');
  const newLogin = await loginCode('ppg_migrator', pw);
  result('T28.a.new_login_refused', newLogin === '28000', `code ${newLogin}`);
  const held = await codeOf(() => m.query('SELECT 1'));
  record('T28.a.open_session_after_nologin', held === 'none' ? 'continues' : `ended (${held})`);
  const closed = pgDev('window-close');
  result('B2.window_close', closed.status === 0, closed.out);
  const afterClose = await codeOf(() => m.query('SELECT 1'));
  result('T28.d.session_ended', afterClose !== 'none', `the open session now fails: ${afterClose}`);
  result('T28.d.none_left', Number(await one("SELECT count(*) FROM pg_stat_activity WHERE usename = 'ppg_migrator'")) === 0,
    'no ppg_migrator session is left');
  const state = (await sup.query(`SELECT r.rolcanlogin, a.rolpassword IS NULL AS no_password,
    (SELECT count(*) FROM pg_auth_members WHERE member = r.oid)::int AS memberships
    FROM pg_roles r JOIN pg_authid a ON a.oid = r.oid WHERE r.rolname = 'ppg_migrator'`)).rows[0];
  result('T28.d.closed_state', !state.rolcanlogin && state.no_password && state.memberships === 0 && !existsSync(MIGRATOR_PGPASS),
    `login ${state.rolcanlogin}, password removed ${state.no_password}, memberships ${state.memberships}, password file removed ${!existsSync(MIGRATOR_PGPASS)}`);

  // ---------------------------------------------------------------- T28 (e): memberships gone, login re-enabled
  const reopened = pgDev('window-open');
  if (reopened.status !== 0) {
    result('T28.e.no_set_role_without_memberships', false, `the window didn't open: ${reopened.out}`);
  } else {
    const pw2 = passwordIn(MIGRATOR_PGPASS);
    passwords.push(pw2);
    await sup.query(`REVOKE ${FUNCTION_OWNERS.join(', ')} FROM ppg_migrator`);
    const m2 = await connect('ppg_migrator', pw2);
    const setCodes: string[] = [];
    for (const role of FUNCTION_OWNERS) {
      setCodes.push(`${role} ${await codeOf(async () => { await m2.query('BEGIN'); try { await m2.query(`SET LOCAL ROLE ${role}`); } finally { await m2.query('ROLLBACK'); } })}`);
    }
    result('T28.e.no_set_role_without_memberships', setCodes.every((c) => c.endsWith(' 42501')), setCodes.join(', '));
    await m2.end();
  }
  const closedAgain = pgDev('window-close');
  result('B2.window_close_again', closedAgain.status === 0, closedAgain.out);

  // ---------------------------------------------------------------- T28 (g) and the logs
  const roleRows = Number(await one(`SELECT count(*) FROM ppg_privileged.ddl_log WHERE id > $1
    AND command_tag IN ('GRANT ROLE', 'REVOKE ROLE', 'ALTER ROLE', 'CREATE ROLE', 'DROP ROLE')`, [startMark]));
  result('T28.g.not_in_ddl_log', roleRows === 0, `${roleRows} role or membership rows in ddl_log`);
  const log = readFileSync(SERVER_LOG, 'utf8');
  const logged = ['statement: GRANT ppg_owner, ppg_security, ppg_provisioner, ppg_audit_writer TO ppg_migrator',
    'statement: REVOKE ppg_owner, ppg_security, ppg_provisioner, ppg_audit_writer FROM ppg_migrator',
    'statement: ALTER ROLE ppg_migrator LOGIN', 'statement: ALTER ROLE ppg_migrator NOLOGIN', 'statement: ALTER ROLE ppg_migrator PASSWORD NULL'];
  const missing = logged.filter((s) => !log.includes(s));
  result('T28.g.in_statement_log', missing.length === 0, missing.length ? `missing: ${missing.join('; ')}` : 'grant, revoke, login, no login and password removal');
  result('T28.g.migrator_statements_logged', log.includes('ppg_migrator@ppg LOG:  statement:'), 'the migrator\'s own statements are in the log');
  // A stored SCRAM hash looks like SCRAM-SHA-256$4096:<salt>$<keys>; this test's own queries name only the prefix.
  result('B2.log.no_password', !/SCRAM-SHA-256\$\d+:[A-Za-z0-9+/=]{8,}\$/.test(log) && passwords.every((p) => !log.includes(p)),
    'no password and no SCRAM hash in the server log');

  // ---------------------------------------------------------------- back to the B1 state, plus the registry
  const verify = pgDev('verify');
  result('B2.verify_after', verify.status === 0, verify.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
} finally {
  // Always close, even if this test's own connection was lost; closing a closed window changes nothing.
  const close = pgDev('window-close');
  if (close.status !== 0) console.log(`FAIL|B2.final_close|${close.out}`);
  await sup.end().catch(() => {});
}

console.log(failures ? `${failures} B2 checks failed.` : 'All B2 checks passed.');
process.exitCode = failures ? 1 : 0;
