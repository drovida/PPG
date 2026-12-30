// B4 part 1 tests on a throwaway instance (ADR-001 §4, §4.6, §5, §7, §14.2): migration 0003 applied through a real
// change window; T2, T3a and T4 with failures injected; T5 to T12, T16 and T29 to T36 as far as migration 0003 reaches.
// The application functions (B4 part 2) and what waits for OPEN decisions are printed as NOT RUN.
//
//   node scripts/pg-access-test.ts --throwaway <folder> [--again]
//
// --again reruns everything after the migration step on an instance where a first run applied 0001 to 0003 (later
// migrations, such as 0004 from pg-api-test.ts, may be there too).
// The instance must be a new throwaway: B1 applied, no migration yet, no window open. It refuses the development
// instance. ppg_app gets a password for the run and loses it at the end. Synthetic data only. The committed test rows
// are deleted at the end; for their audit rows the append-only trigger is switched off inside that one transaction.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash, createHmac, pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';

const args = process.argv.slice(2);
const folder = args.includes('--throwaway') ? args[args.indexOf('--throwaway') + 1] : undefined;
if (!folder) stop('Give the throwaway folder with --throwaway <folder>.');
const ROOT = resolve(folder);
const PG_DEV = join(import.meta.dirname, 'pg-dev.ts');
const REAL_MIGRATIONS = join(import.meta.dirname, '..', 'db', 'migrations');
const TEST_MIGRATIONS = join(ROOT, 'migrations-b4');
const MIGRATIONS = ['0001_migration_registry.sql', '0002_feature01_tables.sql', '0003_access_foundation.sql'];
const CHECKS_SCHEMA = readFileSync(join(import.meta.dirname, '..', 'db', 'install', 'checks_schema.sql'), 'utf8');
const SESSION_USER_ID = readFileSync(join(REAL_MIGRATIONS, MIGRATIONS[2]), 'utf8')
  .match(/CREATE FUNCTION ppg_auth\.session_user_id\(\)[\s\S]*?\$\$;/)![0].replace('CREATE FUNCTION', 'CREATE OR REPLACE FUNCTION');
const INS = 'INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3)';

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
const notRun = (id: string, why: string) => console.log(`NOT RUN|${id}|${why}`);

const sha256Of = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
const hashOf = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex');
function pgDev(command: string, ...extra: string[]) {
  const r = spawnSync(process.execPath, [PG_DEV, command, '--throwaway', ROOT, ...extra], { encoding: 'utf8', windowsHide: true });
  return { status: r.status, out: `${r.stdout}${r.stderr}`.trim() };
}
// As pg-dev.ts: the SCRAM-SHA-256 hash PostgreSQL stores, so the password itself never reaches the server.
function scramVerifier(password: string) {
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  const storedKey = createHash('sha256').update(createHmac('sha256', salted).update('Client Key').digest()).digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();
  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

async function connect(user: string, password: string) {
  const cl = new pg.Client({ host: '127.0.0.1', port: 55433, user, password, database: 'ppg' });
  await cl.connect();
  return cl;
}
const superPassword = readFileSync(join(ROOT, 'secrets', 'pgpass.conf'), 'utf8').split(/\r?\n/)[0].split(':').at(-1)!;
const c = await connect('postgres', superPassword);
const c2 = await connect('postgres', superPassword);
const val = async (cl: pg.Client, sql: string, params: unknown[] = []) => Object.values((await cl.query(sql, params)).rows[0] ?? {})[0];
const one = (sql: string, params: unknown[] = []) => val(c, sql, params);
const count = async (cl: pg.Client, sql = 'SELECT count(*) FROM ppg.units', params: unknown[] = []) => Number(await val(cl, sql, params));

async function errorOf(fn: () => Promise<unknown>): Promise<{ code: string; text: string } | null> {
  try {
    await fn();
    return null;
  } catch (e) {
    const x = e as { code?: string; message: string; detail?: string };
    return { code: x.code ?? x.message, text: `${x.message} ${x.detail ?? ''}` };
  }
}
/** Inside a transaction: runs sql, keeps its effect if it worked, and returns the SQLSTATE or 'none'. */
async function tryCode(cl: pg.Client, sql: string, params: unknown[] = []) {
  await cl.query('SAVEPOINT t');
  const e = await errorOf(() => cl.query(sql, params));
  await cl.query(e ? 'ROLLBACK TO SAVEPOINT t' : 'RELEASE SAVEPOINT t');
  return e?.code ?? 'none';
}
async function rows(cl: pg.Client, sql: string, params: unknown[] = []) {
  let n = -1;
  await cl.query('SAVEPOINT t');
  const e = await errorOf(async () => { n = (await cl.query(sql, params)).rowCount ?? 0; });
  await cl.query(e ? 'ROLLBACK TO SAVEPOINT t' : 'RELEASE SAVEPOINT t');
  return e ? e.code : n;
}
async function tx<T>(cl: pg.Client, fn: () => Promise<T>, begin = 'BEGIN'): Promise<T> {
  await cl.query(begin);
  try {
    return await fn();
  } finally {
    await cl.query('ROLLBACK');
  }
}

type Ctx = { token?: string; org?: string; unit?: string };
const setCtx = (cl: pg.Client, x: Ctx) => cl.query(
  "SELECT set_config('ppg.session_token', $1, true), set_config('ppg.org_id', $2, true), set_config('ppg.unit_id', $3, true)",
  [x.token ?? '', x.org ?? '', x.unit ?? '']);
/** On the superuser connection, inside a transaction: act as a role with a context (§14.1, test-only SET ROLE). */
async function as(role: string, x: Ctx) {
  await c.query('RESET ROLE');
  await setCtx(c, x);
  await c.query(`SET LOCAL ROLE ${role}`);
}

/** The T2, T3a and T4 lines, as checks_schema.sql prints them: id -> [PASS|FAIL, detail]. */
async function t2() {
  const out = (await c.query({ text: CHECKS_SCHEMA, rowMode: 'array' })).rows as string[][];
  return new Map(out.map(([line]) => { const [status, id, ...detail] = line.split('|'); return [id, [status, detail.join('|')]] as const; }));
}

// ---------------------------------------------------------------- refuse anything but a new throwaway instance
if (await one("SELECT current_setting('ppg.disposable_instance', true) = 'on' AND current_setting('port') <> '55432'") !== true) {
  stop('This is not a throwaway instance.');
}
// --again: rerun the tests after a first run on the same instance, without applying the migrations again.
const AGAIN = args.includes('--again');
if (AGAIN) {
  const applied = await one("SELECT to_regclass('ppg_meta.schema_migrations') IS NOT NULL")
    ? (await c.query('SELECT name, sha256 FROM ppg_meta.schema_migrations ORDER BY name')).rows.map((m) => `${m.sha256}  ${m.name}`).join('\n') : '';
  // Later migrations may follow (pg-api-test.ts applies 0004), so B4 part 1 can be rerun on top of them.
  const expected = MIGRATIONS.map((f) => `${sha256Of(join(REAL_MIGRATIONS, f))}  ${f}`).join('\n');
  if (applied !== expected && !applied.startsWith(`${expected}\n`)) {
    stop('--again needs migrations 0001 to 0003 applied here, with the hashes of the files in the repository.');
  }
} else {
  if (await one("SELECT to_regclass('ppg_meta.schema_migrations') IS NOT NULL")) stop('A migration is already applied here; use a new throwaway instance.');
  if (existsSync(TEST_MIGRATIONS)) stop(`${TEST_MIGRATIONS} already exists; use a new throwaway instance.`);
}

const T = Object.fromEntries(['pa', 'adminA', 'alice', 'carol', 'pf', 'bob'].map((k) => [k, randomBytes(32).toString('hex')]));
const U: Record<string, string> = {};
let orgA = '', orgB = '', A1 = '', A2 = '', B1 = '';
let fixture = false;
let appPassword = false;
const apps: pg.Client[] = [];
const logout = (k: string) => c.query('DELETE FROM ppg_identity.sessions WHERE token_hash = $1', [hashOf(T[k])]);
const revive = (k: string) => c.query(`INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at)
  VALUES ($1, $2, now() + interval '1 hour') ON CONFLICT (token_hash) DO NOTHING`, [hashOf(T[k]), U[k]]);

try {
  // ---------------------------------------------------------------- apply 0001 to 0003 in a change window (B2)
  if (AGAIN) notRun('B4.migrate', 'applied by the first run on this instance; --again checks the registry hashes instead');
  else {
  mkdirSync(TEST_MIGRATIONS);
  for (const f of MIGRATIONS) copyFileSync(join(REAL_MIGRATIONS, f), join(TEST_MIGRATIONS, f));
  writeFileSync(join(TEST_MIGRATIONS, 'approved.sha256'), MIGRATIONS.map((f) => `${sha256Of(join(TEST_MIGRATIONS, f))}  ${f}\n`).join(''));
  const mark = Number(await one('SELECT coalesce(max(id), 0) FROM ppg_privileged.ddl_log'));
  const opened = pgDev('window-open');
  const migrated = opened.status === 0 ? pgDev('migrate', '--migrations', TEST_MIGRATIONS) : opened;
  const closed = pgDev('window-close');
  result('B4.migrate', opened.status === 0 && migrated.status === 0 && closed.status === 0,
    `${migrated.out.replaceAll(/\r?\n/g, ' ')} ${closed.out}`);
  if (migrated.status !== 0) throw new Error('the migrations did not apply');

  // §7.3: each function created by its owner, every policy, trigger and table by ppg_owner, all through the migrator.
  const log = (await c.query(`SELECT command_tag, coalesce(object_identity, '') AS obj, login_role, set_role
    FROM ppg_privileged.ddl_log WHERE id > $1 AND event = 'ddl_command_end' ORDER BY id`, [mark])).rows;
  const owner = (obj: string) => /^ppg_audit\.(write_event|on_unit_insert)\(/.test(obj) ? 'ppg_audit_writer'
    : obj.startsWith('ppg_audit.') ? 'ppg_owner' : 'ppg_security';
  const fns = log.filter((r) => r.command_tag === 'CREATE FUNCTION');
  const byOwner = log.filter((r) => ['CREATE POLICY', 'CREATE TRIGGER', 'CREATE TABLE'].includes(r.command_tag));
  result('T25.8.migrations_logged', log.length > 0 && log.every((r) => r.login_role === 'ppg_migrator'), `${log.length} rows, all with login ppg_migrator`);
  result('B4.sequence_7_3', fns.length === 18 && fns.every((r) => r.set_role === owner(r.obj))
      && byOwner.every((r) => r.set_role === 'ppg_owner') && byOwner.filter((r) => r.command_tag === 'CREATE POLICY').length === 25,
    `${fns.length} functions, each by its owner (${fns.filter((r) => r.set_role !== owner(r.obj)).map((r) => r.obj).join(', ') || 'no exception'}); `
    + `${byOwner.length} tables, triggers and policies by ${[...new Set(byOwner.map((r) => r.set_role))].join(', ')}`);
  }

  // ---------------------------------------------------------------- T2, T3a and T4 as pg-dev.ts verify runs them
  const verify = pgDev('verify');
  result('B4.verify', verify.status === 0, verify.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
  const base = await t2();
  const notPassing = [...base].filter(([, [s]]) => s !== 'PASS').map(([id, [, d]]) => `${id}: ${d}`);
  result('B4.checks_baseline', base.size > 0 && notPassing.length === 0, notPassing.length ? `not passing: ${notPassing.join('; ')}` : `${base.size} lines pass`);

  const injections: [string, string][] = [
    ['T4.policies', 'DROP POLICY units_read ON ppg.units'],
    ['T4.policies', 'ALTER POLICY units_read ON ppg.units TO ppg_app, ppg_provisioner'],
    ['T4.policies', 'CREATE POLICY units_extra ON ppg.units FOR SELECT TO ppg_app USING (true)'],
    ['T4.policy_functions_executable', 'REVOKE EXECUTE ON FUNCTION ppg_auth.current_org_role() FROM ppg_app'],
    ['T4.no_cycles', 'ALTER POLICY units_read ON ppg.units USING (organization_id IN (SELECT id FROM ppg.organizations))'],
    ['T4.no_cycles', 'ALTER POLICY um_sec_read ON ppg_identity.unit_memberships USING (unit_id = (SELECT ppg_auth.current_unit()))'],
    ['T2.tenant_guard', 'ALTER POLICY tenant_guard ON ppg.units USING (true)'],
    ['T2.tenant_guard', 'DROP POLICY tenant_guard ON ppg.units'],
    ['T2.tenant_guard', 'ALTER POLICY tenant_guard ON ppg.units TO ppg_app, ppg_provisioner'],
    ['T3a.grants', 'GRANT SELECT (created_at) ON ppg.units TO ppg_app'],
    ['T3a.grants', 'REVOKE INSERT ON ppg_identity.sessions FROM ppg_security'],
    ['T3a.grants', 'GRANT SELECT ON ppg_meta.schema_migrations TO ppg_app'],
    ['T2.protection.ppg_identity.unit_memberships', 'GRANT SELECT ON ppg_identity.unit_memberships TO ppg_app'],
    ['T2.trigger.on_unit_insert', 'DROP TRIGGER on_unit_insert ON ppg.units'],
    ['T2.trigger.freeze_unit_approval', 'ALTER TABLE ppg_identity.unit_memberships DISABLE TRIGGER freeze_unit_approval'],
    ['T2.trigger.block_admin_membership', 'DROP TRIGGER block_admin_membership ON ppg_identity.memberships'],
    ['T3a.function.ppg_auth.current_org()', 'ALTER FUNCTION ppg_auth.current_org() VOLATILE'],
    ['T3a.function.ppg_auth.session_user_id()', 'GRANT EXECUTE ON FUNCTION ppg_auth.session_user_id() TO PUBLIC'],
    ['T3a.function.ppg_auth.may_approve_unit(uuid)', 'ALTER FUNCTION ppg_auth.may_approve_unit(uuid) SECURITY INVOKER'],
    ['T3a.function.ppg_audit.write_event(text,uuid,uuid,text,text,jsonb)',
      'GRANT EXECUTE ON FUNCTION ppg_audit.write_event(text,uuid,uuid,text,text,jsonb) TO ppg_app'],
    ['T3a.matches_registry', "DELETE FROM ppg_meta.schema_migrations WHERE name LIKE '0003%'"],
  ];
  for (const [id, sql] of injections) {
    await c.query('BEGIN');
    let outcome: string;
    try {
      await c.query(sql);
      const line = (await t2()).get(id);
      outcome = line?.[0] === 'FAIL' ? `caught (${line[1].slice(0, 120)})` : `not caught (${line?.join(': ') ?? 'no line'})`;
    } catch (e) {
      outcome = `injection failed: ${(e as Error).message}`;
    } finally {
      await c.query('ROLLBACK');
    }
    result(`B4.injected.${id}`, outcome.startsWith('caught'), `${sql.slice(0, 90)}: ${outcome}`);
  }
  const after = await t2();
  result('B4.after_injections', [...after].every(([, [s]]) => s === 'PASS') && after.size === base.size, `${after.size} lines pass`);

  // ---------------------------------------------------------------- committed synthetic fixture
  // Org A: adminA (org_admin), alice (approved for FCP A1), carol (pending for A1), pf (the approver's ID); Org B: bob.
  // The FCP role values are OPEN (W6-2), so the test uses the placeholder 'test_role'.
  fixture = true;
  await c.query('BEGIN');
  for (const k of Object.keys(T)) {
    U[k] = String(await one(`INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin)
      VALUES ($1, $2, 'not-a-hash', $3) RETURNING id`, [`b4-${k.toLowerCase()}@example.test`, `B4 test ${k}`, k === 'pa']));
    await revive(k);
  }
  orgA = String(await one(`INSERT INTO ppg.organizations (name, name_key, country, fcp_code_format, created_by)
    VALUES ('B4 Synthetic Org A', 'b4 synthetic org a', 'RW', 'compassion-rw-v1', $1) RETURNING id`, [U.pa]));
  orgB = String(await one(`INSERT INTO ppg.organizations (name, name_key, country, created_by)
    VALUES ('B4 Synthetic Org B', 'b4 synthetic org b', 'RW', $1) RETURNING id`, [U.pa]));
  for (const [k, org, role] of [['adminA', orgA, 'org_admin'], ['alice', orgA, 'member'], ['carol', orgA, 'member'],
    ['pf', orgA, 'member'], ['bob', orgB, 'org_admin']]) {
    await c.query('INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, $3, $4)', [U[k], org, role, U.pa]);
  }
  // The Organization is named too: from migration 0006 on, the event of an FCP needs a person and a role.
  await setCtx(c, { token: T.adminA, org: orgA });
  A1 = String(await one(`${INS} RETURNING id`, [orgA, 'B4 FCP A1', 'RW9101']));
  A2 = String(await one(`${INS} RETURNING id`, [orgA, 'B4 FCP A2', 'RW9102']));
  await setCtx(c, { token: T.bob, org: orgB });
  B1 = String(await one(`${INS} RETURNING id`, [orgB, 'B4 FCP B1', 'RW9201']));
  await c.query(`INSERT INTO ppg_identity.unit_memberships (user_id, organization_id, unit_id, role, requested_at, requested_by, approved_at, approved_by)
    VALUES ($1, $2, $3, 'test_role', now(), $4, now(), $5), ($6, $2, $3, 'test_role', now(), $4, NULL, NULL)`,
  [U.alice, orgA, A1, U.adminA, U.pf, U.carol]);
  await c.query('COMMIT');

  // A real ppg_app login (T11 (a), (i) and T12 (e) need one): a password for this run only, logging off while it is set.
  await c.query("SET log_statement = 'none'");
  const appPw = randomBytes(24).toString('base64url');
  await c.query(`ALTER ROLE ppg_app PASSWORD '${scramVerifier(appPw)}'`);
  await c.query('RESET log_statement');
  appPassword = true;
  const app1 = await connect('ppg_app', appPw);
  const app2 = await connect('ppg_app', appPw);
  apps.push(app1, app2);

  // ---------------------------------------------------------------- T5 to T10: session context (§5)
  result('T5.token_hash_and_uuid', await val(app1, "SELECT encode(sha256(convert_to($1, 'UTF8')), 'hex') = $2 AND gen_random_uuid() IS NOT NULL",
    [T.alice, hashOf(T.alice)]) === true, "the database's token hash equals the application's; gen_random_uuid() works as ppg_app");
  notRun('T5.pgcrypto', 'pgcrypto is out of the design until the login redesign (§6.2, OPEN)');

  await tx(app1, async () => {
    await setCtx(app1, {});
    const u = await count(app1), o = await count(app1, 'SELECT count(*) FROM ppg.organizations');
    const ins = await tryCode(app1, INS, [orgA, 'T6 FCP', 'RW9111']);
    result('T6.no_context', u === 0 && o === 0 && ins === '42501', `FCPs ${u}, organizations ${o}, insert ${ins}`);
  });
  await tx(app1, async () => {
    await setCtx(app1, { token: T.adminA, org: orgA });
    const codes = await val(app1, "SELECT string_agg(code, ',' ORDER BY code) FROM ppg.units");
    const o = await count(app1, 'SELECT count(*) FROM ppg.organizations');
    const ins = await tryCode(app1, INS, [orgA, 'T7 FCP', 'RW9112']);
    const now = await count(app1);
    result('T7.valid_context', codes === 'RW9101,RW9102' && o === 1 && ins === 'none' && now === 3,
      `no WHERE clause: FCPs ${codes}, organizations ${o}; the administrator's insert ${ins}, then ${now} FCPs`);
  });
  await tx(app1, async () => {
    await setCtx(app1, { token: T.adminA, org: orgB });
    const u = await count(app1);
    const insB = await tryCode(app1, INS, [orgB, 'T8 FCP', 'RW9113']), insA = await tryCode(app1, INS, [orgA, 'T8 FCP', 'RW9114']);
    result('T8.impersonation', u === 0 && insB === '42501' && insA === '42501', `org A's administrator asking for org B: FCPs ${u}, insert into B ${insB}, into A ${insA}`);
  });
  const t9: string[] = [];
  for (const [label, x] of [['no token', { org: orgA }], ['invalid token', { token: 'not-a-token', org: orgA }],
    ['injection in the setting', { token: T.alice, org: "x' OR '1'='1" }], ['malformed ID', { token: T.alice, org: 'zzz' }],
    ["another organization's ID", { token: T.alice, org: orgB }]] as [string, Ctx][]) {
    t9.push(`${label}: ${await tx(app1, async () => { await setCtx(app1, x); return count(app1); })}`);
  }
  result('T9.raw_setting', t9.every((s) => s.endsWith(': 0')), t9.join('; '));
  await tx(app1, async () => {
    await setCtx(app1, { token: T.bob, org: orgB });
    const own = await count(app1), who = await val(app1, 'SELECT ppg_auth.session_user_id()');
    await setCtx(app1, { token: T.bob, org: orgA });
    const other = await count(app1);
    await setCtx(app1, { token: T.alice, org: orgA });
    const memberInsert = await tryCode(app1, INS, [orgA, 'T10 FCP', 'RW9115']);
    result('T10.bearer', own === 1 && who === U.bob && other === 0 && memberInsert === '42501',
      `Bob's token: Bob (${who === U.bob}), ${own} FCP in B, ${other} in A; Alice (member) adding an FCP: ${memberInsert}`);
  });

  // ---------------------------------------------------------------- T11: revocation and expiry (§5.1)
  result('T11.a.read_committed', await val(app1, 'SHOW transaction_isolation') === 'read committed'
    && await val(app1, 'SHOW default_transaction_isolation') === 'read committed', 'real ppg_app login: READ COMMITTED, also by default');
  const timeouts: string[] = [];
  for (const s of ['statement_timeout', 'idle_in_transaction_session_timeout', 'transaction_timeout']) timeouts.push(String(await val(app1, `SHOW ${s}`)));
  result('T11.timeouts_default', timeouts.join(',') === '5s,10s,15s', `real ppg_app login, D-103 defaults: ${timeouts.join(', ')}`);

  await app1.query('BEGIN');
  await setCtx(app1, { token: T.adminA, org: orgA });
  let before = await count(app1);
  await logout('adminA');
  let next = await count(app1);
  const profile = await val(app1, 'SELECT ppg_auth.session_user_id()');
  const insAfter = await tryCode(app1, INS, [orgA, 'T11 FCP', 'RW9116']);
  await app1.query('ROLLBACK');
  await revive('adminA');
  result('T11.b.logout_next_statement', before === 2 && next === 0 && profile === null && insAfter === '42501',
    `same transaction: ${before} FCPs, logout committed elsewhere, next statement ${next}, profile ${profile}, insert ${insAfter}`);

  await app1.query('BEGIN');
  await setCtx(app1, { token: T.pf, org: orgA });
  before = await count(app1);
  await c.query('DELETE FROM ppg_identity.memberships WHERE user_id = $1', [U.pf]);
  next = await count(app1);
  await app1.query('ROLLBACK');
  await c.query("INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'member', $3)", [U.pf, orgA, U.pa]);
  result('T11.c.membership_removed', before === 2 && next === 0, `same transaction: ${before} FCPs, membership removed elsewhere, next statement ${next}`);

  await logout('adminA');
  next = await tx(app2, async () => { await setCtx(app2, { token: T.adminA, org: orgA }); return count(app2); });
  await revive('adminA');
  result('T11.d.pooled_connection', next === 0, `another pooled connection with the ended token: ${next} FCPs`);

  const short = randomBytes(32).toString('hex');
  const expires = String(await one(`INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at)
    VALUES ($1, $2, now() + interval '2 seconds') RETURNING expires_at::text`, [hashOf(short), U.alice]));
  await app1.query('BEGIN');
  await setCtx(app1, { token: short, org: orgA });
  before = await count(app1);
  await app1.query('SELECT pg_sleep(2.5)');
  next = await count(app1);
  const txStartBefore = await val(app1, 'SELECT now() < $1::timestamptz', [expires]);
  await app1.query('ROLLBACK');
  await c.query('DELETE FROM ppg_identity.sessions WHERE token_hash = $1', [hashOf(short)]);
  result('T11.e.expiry_in_transaction', before === 2 && next === 0 && txStartBefore === true,
    `${before} FCPs, then ${next} after expiry in the same transaction, whose now() is still before the expiry: statement_timestamp() is used`);

  await app1.query('BEGIN');
  await setCtx(app1, { token: T.adminA, org: orgA });
  const running = app1.query('SELECT (SELECT count(*) FROM ppg.units) AS a, pg_sleep(1.5) AS s, (SELECT count(*) FROM ppg.units) AS b');
  await sleep(500);
  await logout('adminA');
  const r = (await running).rows[0];
  next = await count(app1);
  await app1.query('ROLLBACK');
  await revive('adminA');
  record('T11.f.running_statement', `a statement running when the logout committed finished with its snapshot (${r.a} and ${r.b} FCPs); the next statement saw ${next}`);

  // (g): the isolation check (D-086). First without it: a test-only build of session_user_id(), restored straight after.
  const FN_STATE = "SELECT md5(prosrc) || ' ' || array_to_string(proconfig, ';') || ' ' || provolatile::text || prosecdef::text || ' ' || proacl::text FROM pg_proc WHERE oid = 'ppg_auth.session_user_id()'::regprocedure";
  const fnBefore = await one(FN_STATE);
  await c.query(SESSION_USER_ID.replace(/WHERE current_setting\('transaction_isolation'\) = 'read committed'\s+AND /, 'WHERE '));
  let exposure: string;
  try {
    await app1.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
    await setCtx(app1, { token: T.adminA, org: orgA });
    before = await count(app1);
    await logout('adminA');
    next = await count(app1);
    const ins = await tryCode(app1, INS, [orgA, 'T11g FCP', 'RW9117']);
    await app1.query('ROLLBACK');
    exposure = `${before} FCPs, logout committed, then still ${next} FCPs and the insert ${ins}`;
  } finally {
    await c.query(SESSION_USER_ID);
    await revive('adminA');
  }
  record('T11.g.without_isolation_check', `REPEATABLE READ, test-only build: ${exposure}`);
  const fnAfter = await one(FN_STATE);
  result('T11.g.function_restored', fnBefore === fnAfter, `session_user_id() after the test-only build: body, settings, volatility, security and access ${fnBefore === fnAfter ? 'identical to before' : `changed: ${fnBefore} -> ${fnAfter}`}`);
  const withCheck: string[] = [];
  const levels: string[] = [];
  for (const level of ['READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE']) {
    withCheck.push(await tx(app1, async () => {
      await setCtx(app1, { token: T.adminA, org: orgA });
      levels.push(String(await val(app1, "SELECT current_setting('transaction_isolation')")));
      const u = await count(app1), who = await val(app1, 'SELECT ppg_auth.session_user_id()');
      const ins = await tryCode(app1, INS, [orgA, 'T11g FCP', 'RW9118']);
      return `${level}: FCPs ${u}, profile ${who === U.adminA ? 'adminA' : who}, insert ${ins}`;
    }, `BEGIN ISOLATION LEVEL ${level}`));
  }
  result('T11.g.with_isolation_check', withCheck.slice(1).every((s) => s.endsWith('FCPs 0, profile null, insert 42501')), withCheck.slice(1).join('; '));
  result('T11.k.caller_level_seen', withCheck[0] === 'READ COMMITTED: FCPs 2, profile adminA, insert none'
      && levels.join() === 'read committed,repeatable read,serializable' && withCheck.slice(1).every((s) => s.includes('profile null')),
    `same valid token: ${withCheck[0]}; the caller's level as seen (${levels.join(', ')}) decides: no profile under the other two`);
  notRun('T11.h', 'signing out came with 0006: test/postgres/sign-out.ts, run by pg-groups.ts');

  const settings: string[] = [];
  for (const s of ['statement_timeout = 0', 'idle_in_transaction_session_timeout = 0', "default_transaction_isolation = 'repeatable read'", 'transaction_timeout = 0']) {
    settings.push(`${s}: ${(await errorOf(() => app1.query(`SET ${s}`)))?.code ?? 'succeeded'}`);
  }
  await app1.query('RESET ALL');
  record('T11.i.settings_are_not_limits', `${settings.join('; ')} (residual risk, §5.1); RESET ALL gives ${await val(app1, 'SHOW default_transaction_isolation')}`);

  await app1.query('BEGIN');
  await setCtx(app1, { token: T.adminA, org: orgA });
  await app1.query('DECLARE cur NO SCROLL CURSOR FOR SELECT id FROM ppg.units ORDER BY id');
  const first = (await app1.query('FETCH 1 FROM cur')).rowCount;
  await logout('adminA');
  const second = (await app1.query('FETCH 1 FROM cur')).rowCount;
  next = await count(app1);
  await app1.query('ROLLBACK');
  await revive('adminA');
  record('T11.j.open_cursor', `a cursor opened before the logout returned ${first} then ${second} row; a new statement returned ${next}`);

  // ---------------------------------------------------------------- T12: permission boundaries as ppg_app (§3)
  await tx(app1, async () => {
    await setCtx(app1, { token: T.alice, org: orgA });
    const a = [];
    for (const s of ['ppg_identity', 'ppg_audit', 'ppg_admin']) a.push(await val(app1, 'SELECT has_schema_privilege($1, \'USAGE\')', [s]));
    const aTry = [await tryCode(app1, 'SELECT count(*) FROM ppg_identity.users'), await tryCode(app1, 'SELECT count(*) FROM ppg_audit.audit_events'),
      await tryCode(app1, 'SELECT count(*) FROM ppg_identity.unit_memberships')];
    result('T12.a.schemas', a.every((x) => x === false) && aTry.every((x) => x === '42501'),
      `USAGE on ppg_identity, ppg_audit, ppg_admin: ${a.join(', ')}; reads ${aTry.join(', ')} (ppg_ext doesn't exist: OPEN)`);
    const b = [];
    for (const sql of ['SELECT created_at FROM ppg.units', 'SELECT created_by FROM ppg.units', 'UPDATE ppg.units SET name = name',
      'DELETE FROM ppg.units', 'SELECT name_key FROM ppg.organizations', "UPDATE ppg.organizations SET country = 'RW'",
      "INSERT INTO ppg.organizations (name) VALUES ('x')", 'SELECT * FROM ppg_meta.schema_migrations',
      "INSERT INTO ppg_identity.unit_memberships (user_id) VALUES ('" + U.alice + "')"]) b.push(await tryCode(app1, sql));
    const allowed = await tryCode(app1, 'SELECT id, organization_id, name, code FROM ppg.units');
    result('T12.b.tables_and_columns', b.every((x) => x === '42501') && allowed === 'none',
      `creation columns, updates, deletes, organizations' other columns, the migration registry, assignments: ${b.join(', ')}; the four FCP columns: ${allowed}`);
    const cTry = [];
    for (const f of ['ppg_auth.is_platform_admin_session()', `ppg_auth.is_org_admin('${U.alice}', '${orgA}')`, `ppg_auth.lock_member('${orgA}', '${U.alice}')`,
      `ppg_auth.may_approve_unit('${A1}')`, "ppg_audit.write_event('unit.created', NULL, NULL, NULL, NULL, NULL)"]) cTry.push(await tryCode(app1, `SELECT ${f}`));
    result('T12.c.functions', cTry.every((x) => x === '42501'), `is_platform_admin_session, is_org_admin, lock_member, may_approve_unit, write_event: ${cTry.join(', ')}`);
    result('T12.d.session_user_id', await val(app1, 'SELECT ppg_auth.session_user_id()') === U.alice, "session_user_id() works and returns the caller's own ID");
    const e = [await tryCode(app1, 'SET ROLE ppg_provisioner'), await tryCode(app1, 'ALTER TABLE ppg.units ADD COLUMN x integer'),
      await tryCode(app1, 'CREATE TABLE ppg.t12 (i integer)'), await tryCode(app1, 'CREATE TEMPORARY TABLE t12 (i integer)')];
    const rsOff = await tryCode(app1, 'SET LOCAL row_security = off'), rsRead = await errorOf(() => app1.query('SAVEPOINT r; SELECT count(*) FROM ppg.units'));
    await app1.query('ROLLBACK TO SAVEPOINT r');
    result('T12.e.no_escape', e.every((x) => x === '42501') && rsOff === 'none' && rsRead?.code === '42501' && /row-level security/.test(rsRead.text),
      `SET ROLE, ALTER, CREATE, TEMPORARY: ${e.join(', ')}; SET row_security = off ${rsOff}, then a read: ${rsRead?.code} (${rsRead?.text.trim()})`);
  });

  // ---------------------------------------------------------------- T13: provisioning under RLS, the policies (test-only SET ROLE, §14.1)
  await tx(c, async () => {
    await as('ppg_provisioner', { token: T.pa });
    const orgP = String(await val(c, `INSERT INTO ppg.organizations (name, name_key, country, created_by)
      VALUES ('B4 Synthetic Org P', 'b4 synthetic org p', 'RW', $1) RETURNING id`, [U.pa]));
    const seen = await count(c, 'SELECT count(*) FROM ppg.organizations');
    const memb = [await tryCode(c, "INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'org_admin', $3)", [U.carol, orgP, U.pa]),
      await tryCode(c, "INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'member', $3)", [U.pf, orgP, U.pa]),
      await tryCode(c, "INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'org_admin', $3)", [U.pf, orgP, U.bob]),
      await tryCode(c, "INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'org_admin', $3)", [U.pa, orgP, U.pa])];
    const fcps = await count(c, 'SELECT count(*) FROM ppg.units WHERE organization_id = $1', [orgA]);
    const created = await tryCode(c, 'SELECT created_at FROM ppg.units');
    await c.query('RESET ROLE');
    await c.query('ALTER TABLE ppg.organizations DISABLE TRIGGER organizations_fixed');
    const orgQ = String(await one(`INSERT INTO ppg.organizations (name, name_key, created_by) VALUES ('B4 Synthetic Org Q', 'b4 synthetic org q', $1) RETURNING id`, [U.pa]));
    await c.query('ALTER TABLE ppg.organizations ENABLE TRIGGER organizations_fixed');
    await as('ppg_provisioner', { token: T.pa });
    const fill = await rows(c, "UPDATE ppg.organizations SET country = 'RW', fcp_code_format = 'compassion-rw-v1' WHERE id = $1", [orgQ]);
    const refill = await tryCode(c, "UPDATE ppg.organizations SET fcp_code_format = 'other-v1' WHERE id = $1", [orgQ]);
    const rename = await tryCode(c, "UPDATE ppg.organizations SET name = 'x' WHERE id = $1", [orgQ]);
    result('T13.platform_admin_session', seen === 3 && memb.join() === 'none,42501,42501,P0001' && fcps === 2 && created === '42501'
        && fill === 1 && refill === 'P0001' && rename === '42501',
      `organization added, ${seen} seen; first org_admin ${memb[0]}, a member ${memb[1]}, another creator ${memb[2]}, the platform administrator ${memb[3]}; `
      + `FCPs counted (C1) ${fcps}, their creation time ${created}; country and format filled ${fill}, changed again ${refill}, name ${rename}`);
    await as('ppg_provisioner', { token: T.adminA, org: orgA });
    const orgIns = await tryCode(c, "INSERT INTO ppg.organizations (name, name_key, country, created_by) VALUES ('x', 'x', 'RW', $1)", [U.adminA]);
    const orgs = await count(c, 'SELECT count(*) FROM ppg.organizations'), units = await count(c);
    const setCountry = await rows(c, "UPDATE ppg.organizations SET country = 'RW' WHERE id = $1", [orgQ]);
    result('T13.organization_session', orgIns === '42501' && orgs === 0 && units === 2 && setCountry === 0,
      `org A's administrator through ppg_provisioner: adding an organization ${orgIns}, organizations seen ${orgs}, FCPs seen ${units} (A only), setting a country ${setCountry} rows`);
  });
  notRun('T13.functions', 'create_organization, list_organizations_for_admin and set_organization_country_and_format are B4 part 2');

  // ---------------------------------------------------------------- T16: the on_unit_insert trigger (D-100, §12a)
  await tx(c, async () => {
    await as('ppg_app', { token: T.adminA, org: orgA });
    const ins = await tryCode(c, 'INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, \'T16 one\', \'RW9121\'), ($1, \'T16 two\', \'RW9122\')', [orgA]);
    await c.query('RESET ROLE');
    const ev = (await c.query(`SELECT e.actor_user_id, e.actor_role, e.organization_id, e.target_type, e.target_id = u.id::text AS same, e.details
      FROM ppg_audit.audit_events e JOIN ppg.units u ON u.code = e.details::jsonb->>'code'
      WHERE e.action = 'unit.created' AND u.code IN ('RW9121', 'RW9122') ORDER BY u.code`)).rows;
    result('T16.a.one_event_per_fcp', ins === 'none' && ev.length === 2 && ev.every((e) => e.actor_user_id === U.adminA && e.actor_role === 'org_admin'
        && e.organization_id === orgA && e.target_type === 'unit' && e.same) && ev[0].details === '{"code": "RW9121", "name": "T16 one"}',
      `two-row insert as ppg_app: ${ins}; ${ev.length} unit.created events, actor, role, Organization and FCP right; details ${ev[0]?.details}`);
  });
  const fired = await tx(app1, async () => { await setCtx(app1, { token: T.adminA, org: orgA }); return tryCode(app1, INS, [orgA, 'T16 real', 'RW9123']); });
  record('T16.d.firing_permission', `ppg_app holds EXECUTE on on_unit_insert: ${await one("SELECT has_function_privilege('ppg_app', 'ppg_audit.on_unit_insert()', 'EXECUTE')")}; `
    + `its insert through a real login: ${fired}. Firing needs no EXECUTE for ppg_app.`);
  await tx(c, async () => {
    await c.query("ALTER TABLE ppg_audit.audit_events ADD CONSTRAINT t16_fail CHECK (action <> 'unit.created') NOT VALID");
    await as('ppg_app', { token: T.adminA, org: orgA });
    const ins = await tryCode(c, INS, [orgA, 'T16 fail', 'RW9124']);
    await c.query('RESET ROLE');
    const left = await count(c, "SELECT count(*) FROM ppg.units WHERE code = 'RW9124'");
    result('T16.b.audit_failure_undoes', ins === '23514' && left === 0, `audit write made to fail: insert ${ins}, FCPs left ${left}`);
  });
  const events = await count(c, 'SELECT count(*) FROM ppg_audit.audit_events');
  await tx(app1, async () => { await setCtx(app1, { token: T.adminA, org: orgA }); await app1.query(INS, [orgA, 'T16 rolled back', 'RW9125']); });
  result('T16.b.rollback_leaves_no_event', await count(c, 'SELECT count(*) FROM ppg_audit.audit_events') === events, 'an insert rolled back leaves no unit.created event');
  // created_by is NOT NULL, so the superuser names a creator itself: only the trigger stops it.
  const c5 = await tx(c, async () => errorOf(() => c.query('INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ($1, $2, $3, $4)',
    [orgA, 'T16 Secret Name', 'RW9126', U.adminA])));
  result('T16.c.no_signed_in_user', c5?.code === 'P0001' && !/Secret|RW9126/.test(c5.text) && await count(c, "SELECT count(*) FROM ppg.units WHERE code = 'RW9126'") === 0,
    `a superuser insert with nobody signed in: ${c5?.code} (${c5?.text.trim()}); no input in the message, no FCP, no actor invented`);

  // ---------------------------------------------------------------- T29 to T36: the FCP boundary on a synthetic FCP table (§4.6)
  await tx(c, async () => {
    await c.query('SET LOCAL ROLE ppg_owner');
    await c.query(`CREATE TABLE ppg.t29_record (
      organization_id uuid NOT NULL, unit_id uuid NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(), parent_id uuid, label text NOT NULL,
      PRIMARY KEY (organization_id, unit_id, id),
      CONSTRAINT t29_label UNIQUE (organization_id, unit_id, label),
      CONSTRAINT t29_unit FOREIGN KEY (organization_id, unit_id) REFERENCES ppg.units (organization_id, id),
      CONSTRAINT t29_parent FOREIGN KEY (organization_id, unit_id, parent_id) REFERENCES ppg.t29_record (organization_id, unit_id, id));
    ALTER TABLE ppg.t29_record ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
    CREATE TRIGGER t29_record_deny_truncate BEFORE TRUNCATE ON ppg.t29_record FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
    INSERT INTO ppg_meta.table_classification (relation, class) VALUES ('ppg.t29_record', 'fcp');
    CREATE POLICY tenant_guard ON ppg.t29_record AS RESTRICTIVE FOR ALL TO ppg_app
      USING (organization_id = (SELECT ppg_auth.current_org())) WITH CHECK (organization_id = (SELECT ppg_auth.current_org()));
    CREATE POLICY unit_guard ON ppg.t29_record AS RESTRICTIVE FOR ALL TO ppg_app
      USING (unit_id = (SELECT ppg_auth.current_unit())) WITH CHECK (unit_id = (SELECT ppg_auth.current_unit()));
    CREATE POLICY t29_read ON ppg.t29_record FOR SELECT TO ppg_app USING (true);
    CREATE POLICY t29_add ON ppg.t29_record FOR INSERT TO ppg_app WITH CHECK (true);
    CREATE POLICY t29_change ON ppg.t29_record FOR UPDATE TO ppg_app USING (true) WITH CHECK (true);
    CREATE POLICY t29_remove ON ppg.t29_record FOR DELETE TO ppg_app USING (true);
    GRANT SELECT, INSERT, DELETE, UPDATE (label, parent_id) ON ppg.t29_record TO ppg_app;`);
    await c.query('RESET ROLE');
    const lines = await t2();
    const fcpLines = ['T2.unit_guard', 'T2.tenant_guard', 'T2.fcp_guards_per_role', 'T2.fcp_keys', 'T2.protection.ppg.t29_record', 'T2.tenant_keys',
      'T2.composite_tenant_keys', 'T2.registered', 'T2.tenant_columns', 'T2.foreign_key_paths'];
    const bad = fcpLines.filter((id) => lines.get(id)?.[0] !== 'PASS');
    result('T2.fcp_table_accepted', bad.length === 0, bad.length ? `not passing: ${bad.map((id) => `${id} ${lines.get(id)?.join(': ')}`).join('; ')}` : `${fcpLines.length} lines pass for a table built as §4.6.3`);
    for (const [id, sql] of [['T2.unit_guard', 'DROP POLICY unit_guard ON ppg.t29_record'],
      ['T2.fcp_keys', 'CREATE UNIQUE INDEX t29_bad ON ppg.t29_record (label)'],
      ['T2.fcp_keys', 'ALTER TABLE ppg.t29_record DROP CONSTRAINT t29_unit'],
      ['T2.fcp_keys', 'GRANT UPDATE (unit_id) ON ppg.t29_record TO ppg_app'],
      ['T2.fcp_guards_per_role', 'CREATE POLICY t29_prov ON ppg.t29_record FOR SELECT TO ppg_provisioner USING (true)']]) {
      await c.query('SAVEPOINT inj');
      await c.query(sql);
      const line = (await t2()).get(id);
      await c.query('ROLLBACK TO SAVEPOINT inj');
      result(`B4.injected.${id}`, line?.[0] === 'FAIL', `${sql}: ${line?.[0] === 'FAIL' ? `caught (${line[1].slice(0, 100)})` : `not caught (${line?.join(': ')})`}`);
    }

    const rec = async (org: string, unit: string, label: string) => String(await one('INSERT INTO ppg.t29_record (organization_id, unit_id, label) VALUES ($1, $2, $3) RETURNING id', [org, unit, label]));
    const rA1 = await rec(orgA, A1, 'a1-one'), rA2 = await rec(orgA, A2, 'a2-one');
    await rec(orgB, B1, 'b1-one');
    const T29_INS = 'INSERT INTO ppg.t29_record (organization_id, unit_id, label, parent_id) VALUES ($1, $2, $3, $4)';
    const n29 = () => count(c, 'SELECT count(*) FROM ppg.t29_record');

    await as('ppg_app', { token: T.alice, org: orgA, unit: A1 });
    const sees = await val(c, "SELECT string_agg(label, ',') FROM ppg.t29_record");
    const upd = await rows(c, "UPDATE ppg.t29_record SET label = 'x' WHERE id = $1", [rA2]), del = await rows(c, 'DELETE FROM ppg.t29_record WHERE id = $1', [rA2]);
    const insOther = await tryCode(c, T29_INS, [orgA, A2, 'a2-new', null]), insOwn = await tryCode(c, T29_INS, [orgA, A1, 'a1-two', null]);
    const updOwn = await rows(c, "UPDATE ppg.t29_record SET label = 'a1-one changed' WHERE id = $1", [rA1]);
    const mine = await val(c, "SELECT string_agg(unit_id::text, ',') FROM ppg_auth.my_units()");
    result('T29.fcp_boundary', sees === 'a1-one' && upd === 0 && del === 0 && insOther === '42501' && insOwn === 'none' && updOwn === 1 && mine === A1,
      `no filter: sees ${sees}; FCP A2's row: update ${upd}, delete ${del}, insert ${insOther}; own FCP: insert ${insOwn}, update ${updOwn}; my_units() lists A1 only: ${mine === A1}`);

    await as('ppg_app', { token: T.adminA, org: orgA, unit: A1 });
    const adm = await n29(), admIns = await tryCode(c, T29_INS, [orgA, A1, 'admin', null]), admUnit = await val(c, 'SELECT ppg_auth.current_unit()');
    result('T30.administrator_block', adm === 0 && admIns === '42501' && admUnit === null, `org_admin with no assignment: rows ${adm}, insert ${admIns}, current_unit() ${admUnit}`);
    notRun('T30.denial', 'the not_unit_member denial is written by record_denial (B4 part 2)');

    const t31: string[] = [];
    for (const [label, x] of [['no FCP', { token: T.alice, org: orgA }], ['malformed FCP ID', { token: T.alice, org: orgA, unit: 'zzz' }],
      ["another Organization's FCP", { token: T.alice, org: orgA, unit: B1 }], ['an FCP of hers she is not assigned to', { token: T.alice, org: orgA, unit: A2 }],
      ['forged Organization and FCP', { token: T.alice, org: orgB, unit: B1 }], ['an ended session', { token: 'ended', org: orgA, unit: A1 }]] as [string, Ctx][]) {
      await as('ppg_app', x);
      t31.push(`${label}: rows ${await n29()}, insert ${await tryCode(c, T29_INS, [orgA, x.unit === A2 ? A2 : A1, 'forged', null])}`);
    }
    result('T31.no_valid_fcp', t31.every((s) => s.endsWith('rows 0, insert 42501')), t31.join('; '));

    await as('ppg_app', { token: T.alice, org: orgA, unit: A1 });
    const viaOther = await tryCode(c, T29_INS, [orgA, A1, 'child', rA2]), viaNone = await tryCode(c, T29_INS, [orgA, A1, 'child', randomUUID()]);
    result('T32.cross_fcp_links', viaOther === '23503' && viaNone === '23503', `a parent in another FCP: ${viaOther}; a parent that doesn't exist: ${viaNone}`);

    await c.query('RESET ROLE');
    const same = [await tryCode(c, T29_INS, [orgA, A1, 'same', null]), await tryCode(c, T29_INS, [orgA, A2, 'same', null]), await tryCode(c, T29_INS, [orgA, A1, 'same', null])];
    await as('ppg_app', { token: T.adminA, org: orgA });
    await c.query('SAVEPOINT d');
    const dupCode = await errorOf(() => c.query(INS, [orgA, 'T33 FCP', 'rw9201']));
    await c.query('ROLLBACK TO SAVEPOINT d');
    const appUpd = [await tryCode(c, `UPDATE ppg.units SET name = 'x' WHERE id = '${A1}'`), await tryCode(c, 'SELECT created_at FROM ppg.units'), await tryCode(c, 'SELECT created_by FROM ppg.units')];
    await as('ppg_provisioner', { token: T.adminA, org: orgA });
    const prov: string[] = [];
    for (const [col, v] of [['code', "'RW9999'"], ['organization_id', `'${orgB}'`], ['id', 'gen_random_uuid()'], ['created_at', 'now()'], ['created_by', `'${U.alice}'`]]) {
      prov.push(await tryCode(c, `UPDATE ppg.units SET ${col} = ${v} WHERE id = '${A1}'`));
    }
    const provDel = await tryCode(c, `DELETE FROM ppg.units WHERE id = '${A1}'`);
    result('T33.uniqueness_and_fixed_fcps', same.join() === 'none,none,23505' && dupCode?.code === '23505' && !dupCode.text.includes(orgB) && !/Org B/.test(dupCode.text)
        && appUpd.every((x) => x === '42501') && prov.every((x) => x === '42501') && provDel === '42501',
      `same value in two FCPs ${same[0]}, ${same[1]}, twice in one ${same[2]}; another Organization's FCP code: ${dupCode?.code} (${dupCode?.text.trim()}), Organization not named; `
      + `ppg_app renaming, reading created_at and created_by: ${appUpd.join(', ')}; ppg_provisioner changing code, organization_id, id, created_at, created_by: ${prov.join(', ')}; deleting ${provDel}`);
    notRun('T33.correct_unit_name', 'correct_unit_name and its unit.name_corrected event are B4 part 2');

    // T34: what the database enforces by itself; the assignment functions are B4 part 2.
    await as('ppg_app', { token: T.carol, org: orgA, unit: A1 });
    const pending = [await val(c, 'SELECT ppg_auth.current_unit()'), await n29()];
    const appWrite = [await tryCode(c, `INSERT INTO ppg_identity.unit_memberships (user_id) VALUES ('${U.pf}')`),
      await tryCode(c, 'UPDATE ppg_identity.unit_memberships SET approved_at = now()'), await tryCode(c, 'DELETE FROM ppg_identity.unit_memberships')];
    await as('ppg_provisioner', { token: T.pf });
    const shipped = await val(c, 'SELECT ppg_auth.may_approve_unit($1)', [A1]);
    const shippedApprove = await rows(c, 'UPDATE ppg_identity.unit_memberships SET approved_at = now(), approved_by = $1 WHERE user_id = $2', [U.pf, U.carol]);
    await c.query('RESET ROLE');
    const frozen = [await tryCode(c, 'UPDATE ppg_identity.unit_memberships SET approved_at = now() WHERE user_id = $1', [U.alice]),
      await tryCode(c, 'UPDATE ppg_identity.unit_memberships SET approved_by = $1 WHERE user_id = $2', [U.adminA, U.alice])];
    await as('ppg_provisioner', { token: T.adminA, org: orgA });
    const cols: string[] = [];
    for (const [col, v] of [['user_id', `'${U.pf}'`], ['organization_id', `'${orgB}'`], ['unit_id', `'${A2}'`], ['role', "'other'"], ['requested_at', 'now()'], ['requested_by', `'${U.pf}'`]]) {
      cols.push(await tryCode(c, `UPDATE ppg_identity.unit_memberships SET ${col} = ${v} WHERE user_id = '${U.carol}'`));
    }
    const UM_INS = "INSERT INTO ppg_identity.unit_memberships (user_id, organization_id, unit_id, role, requested_at, requested_by) VALUES ($1, $2, $3, 'test_role', now(), $4)";
    const request = [await tryCode(c, UM_INS, [U.pf, orgA, A2, U.adminA]), await tryCode(c, UM_INS, [U.alice, orgA, A2, U.alice]),
      await tryCode(c, UM_INS, [U.adminA, orgA, A2, U.adminA]), await tryCode(c, UM_INS, [U.alice, orgB, B1, U.adminA])];
    await as('ppg_provisioner', { token: T.alice, org: orgA });
    request.push(await tryCode(c, UM_INS, [U.carol, orgA, A2, U.alice]));
    await c.query('RESET ROLE');
    const direct = [await tryCode(c, UM_INS, [U.carol, orgA, A2, U.carol]), await tryCode(c, UM_INS, [U.carol, orgA, A2, null])];
    result('T34.database_rules', pending.join() === ',0' && appWrite.every((x) => x === '42501') && shipped === false && shippedApprove === 0
        && frozen.every((x) => x === 'P0001') && cols.every((x) => x === '42501') && request.join() === 'none,42501,42501,42501,42501' && direct.join() === '23514,23502',
      `pending assignment: current_unit() ${pending[0] || 'null'}, rows ${pending[1]}; ppg_app writing assignments ${appWrite.join(', ')}; may_approve_unit as shipped ${shipped}, approval ${shippedApprove} rows; `
      + `approved row changed again ${frozen.join(', ')}; ppg_provisioner changing user_id, organization_id, unit_id, role, requested_at, requested_by ${cols.join(', ')}; `
      + `requests by the administrator: valid ${request[0]}, someone else as requester ${request[1]}, for an administrator ${request[2]}, another Organization ${request[3]}; by a member ${request[4]}; `
      + `direct insert requesting for oneself ${direct[0]}, no requester ${direct[1]}`);

    // A test-only may_approve_unit (W6-1 is OPEN): true for Org A's FCPs only, rolled back with this transaction.
    await c.query(`CREATE OR REPLACE FUNCTION ppg_auth.may_approve_unit(p_unit_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
      SET search_path = pg_catalog, pg_temp AS $$ SELECT p_unit_id IN ('${A1}', '${A2}') $$`);
    const bobM = String(await one("INSERT INTO ppg_identity.users (email, display_name, password_hash) VALUES ('b4-bobm@example.test', 'B4 test bobm', 'x') RETURNING id"));
    await c.query("INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'member', $3)", [bobM, orgB, U.pa]);
    await c.query(UM_INS, [bobM, orgB, B1, U.bob]);
    await c.query(UM_INS, [U.adminA, orgA, A2, U.pf]);
    const APPROVE = 'UPDATE ppg_identity.unit_memberships SET approved_at = now(), approved_by = $1 WHERE user_id = $2 AND unit_id = $3';
    await as('ppg_provisioner', { token: T.pf });
    const approve = [await rows(c, APPROVE, [U.pf, U.carol, A1]), await rows(c, APPROVE, [U.pf, U.pf, A2]), await rows(c, APPROVE, [U.bob, U.pf, A2]),
      await rows(c, APPROVE, [U.pf, U.adminA, A2]), await rows(c, APPROVE, [U.pf, bobM, B1]), await rows(c, APPROVE, [U.pf, randomUUID(), B1]),
      await rows(c, APPROVE, [U.pf, U.carol, A1])];
    await as('ppg_provisioner', { token: T.adminA });
    approve.push(await rows(c, APPROVE, [U.adminA, U.pf, A2]));
    await as('ppg_app', { token: T.carol, org: orgA, unit: A1 });
    const carolNow = await n29();
    result('T34.approval_rules', approve.join() === '1,23514,42501,42501,0,0,0,23514' && carolNow > 0,
      `test-only approver: approves carol ${approve[0]} (then she sees ${carolNow} rows); approving oneself ${approve[1]}; naming someone else as approver ${approve[2]}; `
      + `for an administrator ${approve[3]}; another Organization's assignment ${approve[4]} rows, one that doesn't exist ${approve[5]} rows; `
      + `approving again ${approve[6]} rows; the requester approving ${approve[7]}`);
    notRun('T34.functions', 'request, approve and remove_unit_assignment, their audit events and the deputy-PF cases (i) to (iv) are B4 part 2; the deputy rules wait for W6-1');

    await as('ppg_app', { token: T.alice, org: orgA, unit: A1 });
    before = await n29();
    await as('ppg_provisioner', { token: T.alice, org: orgA });
    const byMember = await rows(c, 'DELETE FROM ppg_identity.unit_memberships WHERE user_id = $1 AND unit_id = $2', [U.alice, A1]);
    await as('ppg_provisioner', { token: T.adminA, org: orgB });
    const byOtherOrg = await rows(c, 'DELETE FROM ppg_identity.unit_memberships WHERE user_id = $1 AND unit_id = $2', [U.alice, A1]);
    await as('ppg_provisioner', { token: T.adminA, org: orgA });
    const byAdmin = await rows(c, 'DELETE FROM ppg_identity.unit_memberships WHERE user_id = $1 AND unit_id = $2', [U.alice, A1]);
    await as('ppg_app', { token: T.alice, org: orgA, unit: A1 });
    next = await n29();
    result('T35.removal', before > 0 && byMember === 0 && byOtherOrg === 0 && byAdmin === 1 && next === 0,
      `alice sees ${before} rows; removal by a member ${byMember} rows, from another Organization's context ${byOtherOrg}, by the administrator ${byAdmin}; next statement ${next} rows`);
    notRun('T35.audit_failure', 'remove_unit_assignment and the D-078 failure record: B4 part 2 and OPEN');

    await c.query('RESET ROLE');
    await c.query(`INSERT INTO ppg_identity.unit_memberships (user_id, organization_id, unit_id, role, requested_at, requested_by, approved_at, approved_by)
      VALUES ($1, $2, $3, 'test_role', now(), $4, now(), $5)`, [U.alice, orgA, A1, U.adminA, U.pf]);
    const inA = await count(c, 'SELECT count(*) FROM ppg.t29_record WHERE organization_id = $1', [orgA]);
    const inA1 = await count(c, 'SELECT count(*) FROM ppg.t29_record WHERE unit_id = $1', [A1]);
    await c.query('SAVEPOINT g; DROP POLICY unit_guard ON ppg.t29_record');
    await as('ppg_app', { token: T.alice, org: orgA, unit: A1 });
    const orgOnly = await n29();
    await c.query('RESET ROLE; ROLLBACK TO SAVEPOINT g; SAVEPOINT g; DROP POLICY tenant_guard ON ppg.t29_record');
    await as('ppg_app', { token: T.alice, org: orgA, unit: A1 });
    const unitOnly = await n29();
    await c.query('RESET ROLE; ROLLBACK TO SAVEPOINT g; GRANT SELECT, INSERT ON ppg.t29_record TO ppg_provisioner');
    await as('ppg_provisioner', {});
    const noPolicy = [await n29(), await tryCode(c, T29_INS, [orgA, A1, 'no policy', null])];
    result('T36.each_guard_alone', orgOnly === inA && unitOnly === inA1 && inA > inA1 && noPolicy.join() === '0,42501',
      `tenant_guard alone: ${orgOnly} rows (Org A has ${inA}); unit_guard alone: ${unitOnly} (FCP A1 has ${inA1}); a role with SELECT and INSERT but no policy: rows ${noPolicy[0]}, insert ${noPolicy[1]}`);
    await c.query('RESET ROLE');
  });

  // T34 (xii): one change at a time per person (lock_member, item 3a).
  await c2.query('BEGIN; SET LOCAL ROLE ppg_provisioner');
  await c2.query('SELECT ppg_auth.lock_member($1, $2)', [orgA, U.alice]);
  const locks = await tx(c, async () => {
    await c.query("SET LOCAL lock_timeout = '300ms'; SET LOCAL ROLE ppg_provisioner");
    const same = await tryCode(c, 'SELECT ppg_auth.lock_member($1, $2)', [orgA, U.alice]);
    const other = await tryCode(c, 'SELECT ppg_auth.lock_member($1, $2)', [orgA, U.carol]);
    await c2.query('ROLLBACK');
    return [same, other, await tryCode(c, 'SELECT ppg_auth.lock_member($1, $2)', [orgA, U.alice])];
  });
  result('T34.xii.lock_member', locks.join() === '55P03,none,none',
    `while another transaction holds alice's lock: the same person waits (${locks[0]} after 300 ms), another person doesn't (${locks[1]}); after it ends: ${locks[2]}`);
  result('T34.xvi.no_route_to_provisioner', await one("SELECT pg_has_role('ppg_app', 'ppg_provisioner', 'MEMBER')") === false,
    'ppg_app is not a member of ppg_provisioner, and SET ROLE ppg_provisioner fails (T12.e)');

  notRun('T14', 'signing out came with 0006: test/postgres/sign-out.ts, run by pg-groups.ts');
  notRun('T15', 'record_denial is B4 part 2; its flood limits (D5, D-079) are OPEN');
  notRun('T17', 'signing in and create_user came with 0006: test/postgres/sign-in.ts, run by pg-groups.ts');
} finally {
  for (const a of apps) await a.end().catch(() => {});
  await c.query('ROLLBACK').catch(() => {});
  await c2.query('ROLLBACK').catch(() => {});
  if (appPassword) await c.query('ALTER ROLE ppg_app PASSWORD NULL');
  if (fixture) {
    await c.query('BEGIN');
    await c.query('DELETE FROM ppg_identity.unit_memberships');
    await c.query('DELETE FROM ppg.units');
    await c.query('DELETE FROM ppg_identity.memberships');
    await c.query('DELETE FROM ppg_identity.sessions');
    await c.query('ALTER TABLE ppg_audit.audit_events DISABLE TRIGGER audit_events_append_only');
    await c.query('DELETE FROM ppg_audit.audit_events');
    await c.query('ALTER TABLE ppg_audit.audit_events ENABLE TRIGGER audit_events_append_only');
    await c.query('DELETE FROM ppg.organizations');
    await c.query('DELETE FROM ppg_identity.users');
    await c.query('COMMIT');
    record('B4.cleanup', 'the committed test rows were deleted; the audit rows with the append-only trigger off inside that one transaction');
  }
  if (await one("SELECT rolcanlogin FROM pg_roles WHERE rolname = 'ppg_migrator'")) console.log(`Closing the window: ${pgDev('window-close').out}`);
}

const left = await one(`SELECT (SELECT count(*) FROM ppg_identity.users) + (SELECT count(*) FROM ppg_identity.sessions) + (SELECT count(*) FROM ppg_identity.memberships)
  + (SELECT count(*) FROM ppg_identity.unit_memberships) + (SELECT count(*) FROM ppg.organizations) + (SELECT count(*) FROM ppg.units)
  + (SELECT count(*) FROM ppg_audit.audit_events)`);
result('B4.nothing_left', Number(left) === 0, `${left} rows left`);
const verifyAfter = pgDev('verify');
result('B4.verify_after', verifyAfter.status === 0, verifyAfter.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
await c.end();
await c2.end();

console.log(failures ? `${failures} B4 checks failed.` : 'All B4 checks passed.');
process.exitCode = failures ? 1 : 0;
