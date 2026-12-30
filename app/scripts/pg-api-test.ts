// B4 part 2 tests on a throwaway instance (ADR-001 §3.5, §4.6.9, §7, §8.1, §12a, §14.2): migration 0004 applied through
// a real change window on top of 0001 to 0003; its T3a lines with failures injected; the application functions through
// T13, T15, T33, T34 and T35, their D-086 refusal and a real ppg_app login. What waits for OPEN decisions is NOT RUN.
//
//   node scripts/pg-api-test.ts --throwaway <folder> [--again]
//
// Run it after pg-access-test.ts on the same new throwaway instance, so 0004 meets 0001 to 0003 as on the development
// instance. --again reruns the tests where a first run applied 0004 (0005 from pg-denial-test.ts may follow). It refuses
// the development instance. ppg_app gets a password for the run and loses it at the end. Synthetic data only. The
// committed fixture is deleted at the end; for its
// audit rows the append-only trigger is switched off inside that one transaction. Every other test is rolled back.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash, createHmac, pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import pg from 'pg';

const args = process.argv.slice(2);
const folder = args.includes('--throwaway') ? args[args.indexOf('--throwaway') + 1] : undefined;
if (!folder) stop('Give the throwaway folder with --throwaway <folder>.');
const ROOT = resolve(folder);
const AGAIN = args.includes('--again');
const PG_DEV = join(import.meta.dirname, 'pg-dev.ts');
const REAL_MIGRATIONS = join(import.meta.dirname, '..', 'db', 'migrations');
const TEST_MIGRATIONS = join(ROOT, 'migrations-b4p2');
const MIGRATIONS = ['0001_migration_registry.sql', '0002_feature01_tables.sql', '0003_access_foundation.sql', '0004_application_functions.sql'];
const CHECKS_SCHEMA = readFileSync(join(import.meta.dirname, '..', 'db', 'install', 'checks_schema.sql'), 'utf8');
const INS = 'INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3)';
const CREATE = 'SELECT * FROM ppg_api.create_organization($1, $2, $3, $4, $5)';
const LIST = 'SELECT * FROM ppg_api.list_organizations_for_admin()';
const SET = 'SELECT * FROM ppg_api.set_organization_country_and_format($1, $2, $3, $4, $5)';
const FIX = 'SELECT * FROM ppg_api.correct_unit_name($1, $2, $3)';
const REQ = 'SELECT ppg_api.request_unit_assignment($1, $2, $3)';
const APP = 'SELECT ppg_api.approve_unit_assignment($1, $2, $3)';
const REM = 'SELECT ppg_api.remove_unit_assignment($1, $2, $3)';
const RD = 'SELECT ppg_api.record_denial($1, $2)';
const ORG_COLUMNS = 'id,name,created_at,country,fcp_code_format';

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
const count = async (cl: pg.Client, sql: string, params: unknown[] = []) => Number(await val(cl, sql, params));

async function errorOf(fn: () => Promise<unknown>): Promise<{ code: string; text: string } | null> {
  try {
    await fn();
    return null;
  } catch (e) {
    const x = e as { code?: string; message: string; detail?: string };
    return { code: x.code ?? x.message, text: `${x.message} ${x.detail ?? ''}`.trim() };
  }
}
/** Inside a transaction: runs sql, keeps its effect if it worked, and returns the SQLSTATE or 'none'. */
async function tryCode(cl: pg.Client, sql: string, params: unknown[] = []) {
  await cl.query('SAVEPOINT t');
  const e = await errorOf(() => cl.query(sql, params));
  await cl.query(e ? 'ROLLBACK TO SAVEPOINT t' : 'RELEASE SAVEPOINT t');
  return e?.code ?? 'none';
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
type Out = { code: string; rows: Record<string, unknown>[]; text: string };
/** On c, inside a transaction: one call as ppg_app with a context, in a savepoint. Its rows, or its SQLSTATE and message. */
async function call(x: Ctx, sql: string, params: unknown[] = []): Promise<Out> {
  await as('ppg_app', x);
  await c.query('SAVEPOINT t');
  try {
    const r = await c.query(sql, params);
    await c.query('RELEASE SAVEPOINT t');
    return { code: 'none', rows: r.rows, text: '' };
  } catch (e) {
    await c.query('ROLLBACK TO SAVEPOINT t');
    const err = e as { code?: string; message: string; detail?: string };
    return { code: err.code ?? err.message, rows: [], text: `${err.message} ${err.detail ?? ''}`.trim() };
  } finally {
    await c.query('RESET ROLE');
  }
}
/** A function that returns one value: the value, or the SQLSTATE if it raised. */
const fn = async (x: Ctx, sql: string, params: unknown[] = []) => {
  const o = await call(x, sql, params);
  return o.code === 'none' ? String(Object.values(o.rows[0] ?? {})[0]) : o.code;
};
const mark = async () => Number(await one('SELECT coalesce(max(id), 0) FROM ppg_audit.audit_events'));
const eventsSince = async (m: number) => (await c.query(`SELECT action, actor_user_id AS actor, actor_role AS role, organization_id AS org,
  unit_id AS unit, target_type, target_id, details::jsonb AS details FROM ppg_audit.audit_events WHERE id > $1 ORDER BY id`, [m])).rows;
const is = (e: Record<string, unknown> | undefined, want: Record<string, unknown>) => !!e && Object.entries(want).every(([k, v]) => isDeepStrictEqual(e[k], v));
const show = (ev: Record<string, unknown>[]) => ev.map((e) => `${e.action} ${JSON.stringify(e.details)}`).join('; ');

/** The T2, T3a and T4 lines, as checks_schema.sql prints them: id -> [PASS|FAIL, detail]. */
async function t2() {
  const out = (await c.query({ text: CHECKS_SCHEMA, rowMode: 'array' })).rows as string[][];
  return new Map(out.map(([line]) => { const [status, id, ...detail] = line.split('|'); return [id, [status, detail.join('|')]] as const; }));
}

// ---------------------------------------------------------------- refuse anything but the right throwaway instance
if (await one("SELECT current_setting('ppg.disposable_instance', true) = 'on' AND current_setting('port') <> '55432'") !== true) {
  stop('This is not a throwaway instance.');
}
const registry = await one("SELECT to_regclass('ppg_meta.schema_migrations') IS NOT NULL")
  ? (await c.query('SELECT name, sha256 FROM ppg_meta.schema_migrations ORDER BY name')).rows.map((m) => `${m.sha256}  ${m.name}`).join('\n') : '';
const expected = (n: number) => MIGRATIONS.slice(0, n).map((f) => `${sha256Of(join(REAL_MIGRATIONS, f))}  ${f}`).join('\n');
if (AGAIN ? registry !== expected(4) && !registry.startsWith(`${expected(4)}\n`) : registry !== expected(3)) {
  stop(AGAIN ? '--again needs migrations 0001 to 0004 applied here, with the hashes of the files in the repository.'
    : 'Run pg-access-test.ts on this new throwaway instance first: 0001 to 0003 exactly, with the hashes of the files in the repository.');
}
if (!AGAIN && existsSync(TEST_MIGRATIONS)) stop(`${TEST_MIGRATIONS} already exists; use a new throwaway instance.`);
// 0005 (D-102) gives record_denial a third, optional value.
const WITH_0005 = registry.includes('  0005_');
const WITH_0006 = registry.includes('  0006_'); // ten more functions, and no removal without a record (PO-R4-06)
const RD_SIG = WITH_0005 ? 'ppg_api.record_denial(text,text,uuid)' : 'ppg_api.record_denial(text,text)';

const KEYS = ['pa', 'adminA', 'admin2', 'alice', 'carol', 'pf', 'dave', 'bob', 'erin'];
const T = Object.fromEntries(KEYS.map((k) => [k, randomBytes(32).toString('hex')]));
const U: Record<string, string> = {};
let orgA = '', orgB = '', A1 = '', A2 = '', B1 = '';
let fixture = false;
let appPassword = false;
const apps: pg.Client[] = [];

try {
  // ---------------------------------------------------------------- apply 0004 in a change window, on top of 0001 to 0003
  if (AGAIN) notRun('B4P2.migrate', 'applied by the first run on this instance; --again checks the registry hashes instead');
  else {
    mkdirSync(TEST_MIGRATIONS);
    for (const f of MIGRATIONS) copyFileSync(join(REAL_MIGRATIONS, f), join(TEST_MIGRATIONS, f));
    writeFileSync(join(TEST_MIGRATIONS, 'approved.sha256'), MIGRATIONS.map((f) => `${sha256Of(join(TEST_MIGRATIONS, f))}  ${f}\n`).join(''));
    const ddlMark = Number(await one('SELECT coalesce(max(id), 0) FROM ppg_privileged.ddl_log'));
    const opened = pgDev('window-open');
    const migrated = opened.status === 0 ? pgDev('migrate', '--migrations', TEST_MIGRATIONS) : opened;
    const again = migrated.status === 0 ? pgDev('migrate', '--migrations', TEST_MIGRATIONS) : migrated;
    const closed = pgDev('window-close');
    result('B4P2.migrate', opened.status === 0 && migrated.status === 0 && again.out.includes('Nothing to apply.') && closed.status === 0,
      `${migrated.out.replaceAll(/\r?\n/g, ' ')} Again: ${again.out} ${closed.out}`);
    if (migrated.status !== 0) throw new Error('migration 0004 did not apply');

    // §7.3: each function created by its owner, through the migrator; 0004 creates no table, trigger or policy.
    const log = (await c.query(`SELECT command_tag, coalesce(object_identity, '') AS obj, login_role, set_role
      FROM ppg_privileged.ddl_log WHERE id > $1 AND event = 'ddl_command_end' ORDER BY id`, [ddlMark])).rows;
    const owner = (obj: string) => obj.startsWith('ppg_api.record_denial(') ? 'ppg_audit_writer' : 'ppg_provisioner';
    const fns = log.filter((r) => r.command_tag === 'CREATE FUNCTION');
    result('T25.8.migration_logged', log.length > 0 && log.every((r) => r.login_role === 'ppg_migrator'), `${log.length} rows, all with login ppg_migrator`);
    result('B4P2.sequence_7_3', fns.length === 8 && fns.every((r) => r.set_role === owner(r.obj) && r.obj.startsWith('ppg_api.'))
        && !log.some((r) => ['CREATE TABLE', 'CREATE TRIGGER', 'CREATE POLICY'].includes(r.command_tag)),
      `${fns.length} functions in ppg_api, each by its owner (${fns.filter((r) => r.set_role !== owner(r.obj)).map((r) => r.obj).join(', ') || 'no exception'}); `
      + `commands: ${[...new Set(log.map((r) => r.command_tag))].join(', ')}`);
  }

  // ---------------------------------------------------------------- T2, T3a and T4 as pg-dev.ts verify runs them
  const verify = pgDev('verify');
  result('B4P2.verify', verify.status === 0, verify.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
  const base = await t2();
  const notPassing = [...base].filter(([, [s]]) => s !== 'PASS').map(([id, [, d]]) => `${id}: ${d}`);
  const fnLines = [...base.keys()].filter((id) => id.startsWith('T3a.function.ppg_api.'));
  result('B4P2.checks_baseline', notPassing.length === 0 && fnLines.length === (WITH_0006 ? 18 : 8),
    notPassing.length ? `not passing: ${notPassing.join('; ')}` : `${base.size} lines pass, ${fnLines.length} of them for the ppg_api functions`);

  const injections: [string, string][] = [
    [`T3a.function.${RD_SIG}`, `ALTER FUNCTION ${RD_SIG} SECURITY INVOKER`],
    ['T3a.function.ppg_api.create_organization(text,text,text,text,text)',
      'GRANT EXECUTE ON FUNCTION ppg_api.create_organization(text,text,text,text,text) TO PUBLIC'],
    ['T3a.function.ppg_api.correct_unit_name(uuid,text,text)', 'ALTER FUNCTION ppg_api.correct_unit_name(uuid,text,text) OWNER TO ppg_security'],
    ['T3a.function.ppg_api.list_organizations_for_admin()', 'ALTER FUNCTION ppg_api.list_organizations_for_admin() VOLATILE'],
    ['T3a.function.ppg_api.request_unit_assignment(uuid,uuid,text)', 'ALTER FUNCTION ppg_api.request_unit_assignment(uuid,uuid,text) RESET search_path'],
    ['T3a.function.ppg_api.approve_unit_assignment(uuid,uuid,text)', 'REVOKE EXECUTE ON FUNCTION ppg_api.approve_unit_assignment(uuid,uuid,text) FROM ppg_app'],
    ['T3a.function.ppg_api.remove_unit_assignment(uuid,uuid,text)', 'GRANT EXECUTE ON FUNCTION ppg_api.remove_unit_assignment(uuid,uuid,text) TO ppg_security'],
    ['T3a.function.ppg_api.set_organization_country_and_format(uuid,text,text,text,text)',
      'DROP FUNCTION ppg_api.set_organization_country_and_format(uuid,text,text,text,text)'],
    ['T3a.matches_registry', "DELETE FROM ppg_meta.schema_migrations WHERE name LIKE '0004%'"],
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
    result(`B4P2.injected.${id}`, outcome.startsWith('caught'), `${sql.slice(0, 90)}: ${outcome}`);
  }
  const after = await t2();
  result('B4P2.after_injections', [...after].every(([, [s]]) => s === 'PASS') && after.size === base.size, `${after.size} lines pass`);

  // ---------------------------------------------------------------- committed synthetic fixture
  // Org A: adminA and admin2 (org_admin); alice (approved for FCP A1), carol (pending for A1), pf (the approver), dave.
  // Org B: bob (org_admin), erin (pending for B1). The FCP role values are OPEN (W6-2): the placeholder 'test_role'.
  fixture = true;
  await c.query('BEGIN');
  for (const k of KEYS) {
    U[k] = String(await one(`INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin)
      VALUES ($1, $2, 'not-a-hash', $3) RETURNING id`, [`b4p2-${k.toLowerCase()}@example.test`, `B4P2 test ${k}`, k === 'pa']));
    await c.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [hashOf(T[k]), U[k]]);
  }
  orgA = String(await one(`INSERT INTO ppg.organizations (name, name_key, country, fcp_code_format, created_by)
    VALUES ('B4P2 Synthetic Org A', 'b4p2 synthetic org a', 'RW', 'compassion-rw-v1', $1) RETURNING id`, [U.pa]));
  orgB = String(await one(`INSERT INTO ppg.organizations (name, name_key, country, created_by)
    VALUES ('B4P2 Synthetic Org B', 'b4p2 synthetic org b', 'RW', $1) RETURNING id`, [U.pa]));
  for (const [k, org, role] of [['adminA', orgA, 'org_admin'], ['admin2', orgA, 'org_admin'], ['alice', orgA, 'member'], ['carol', orgA, 'member'],
    ['pf', orgA, 'member'], ['dave', orgA, 'member'], ['bob', orgB, 'org_admin'], ['erin', orgB, 'member']]) {
    await c.query('INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, $3, $4)', [U[k], org, role, U.pa]);
  }
  // The Organization is named too: from migration 0006 on, the event of an FCP needs a person and a role.
  await setCtx(c, { token: T.adminA, org: orgA });
  A1 = String(await one(`${INS} RETURNING id`, [orgA, 'B4P2 FCP A1', 'RW9101']));
  A2 = String(await one(`${INS} RETURNING id`, [orgA, 'B4P2 FCP A2', 'RW9102']));
  await setCtx(c, { token: T.bob, org: orgB });
  B1 = String(await one(`${INS} RETURNING id`, [orgB, 'B4P2 FCP B1', 'RW9201']));
  await c.query(`INSERT INTO ppg_identity.unit_memberships (user_id, organization_id, unit_id, role, requested_at, requested_by, approved_at, approved_by)
    VALUES ($1, $2, $3, 'test_role', now(), $4, now(), $5), ($6, $2, $3, 'test_role', now(), $4, NULL, NULL), ($7, $8, $9, 'test_role', now(), $10, NULL, NULL)`,
  [U.alice, orgA, A1, U.adminA, U.pf, U.carol, U.erin, orgB, B1, U.bob]);
  await c.query('COMMIT');

  // A real ppg_app login: a password for this run only, logging off while it is set.
  await c.query("SET log_statement = 'none'");
  const appPw = randomBytes(24).toString('base64url');
  await c.query(`ALTER ROLE ppg_app PASSWORD '${scramVerifier(appPw)}'`);
  await c.query('RESET log_statement');
  appPassword = true;
  const app1 = await connect('ppg_app', appPw);
  apps.push(app1);

  const PA: Ctx = { token: T.pa };
  const ADM: Ctx = { token: T.adminA, org: orgA };
  const PF: Ctx = { token: T.pf };
  const D = (op: string, actor: string, org: string | null, unit: string | null, target: string) =>
    ({ action: 'permission.denied', actor, org, unit, target_type: 'user', target_id: target, details: { operation: op, reason: 'assignment_not_allowed' } });

  // ---------------------------------------------------------------- T12: the functions through a real ppg_app login
  const real = await tx(app1, async () => {
    await setCtx(app1, PA);
    const listed = await count(app1, 'SELECT count(*) FROM ppg_api.list_organizations_for_admin()');
    const made = (await app1.query(CREATE, ['B4P2 Real Org', 'b4p2 real org', 'RW', null, 'b4p2-dave@example.test'])).rows.length;
    await setCtx(app1, ADM);
    const asked = String(await val(app1, REQ, [U.dave, A2, 'test_role']));
    return [listed, made, asked, await tryCode(app1, 'SELECT count(*) FROM ppg_identity.unit_memberships'),
      await tryCode(app1, "SELECT ppg_audit.write_event('x.y', NULL, NULL, NULL, NULL, NULL)")];
  });
  result('T12.functions_real_login', real.join() === '2,1,requested,42501,42501',
    `as ppg_app through its own login: Organizations listed ${real[0]}, created ${real[1]}, assignment requested: ${real[2]}; `
    + `reading assignments directly ${real[3]}; calling the audit writer ${real[4]} (all rolled back)`);

  // ---------------------------------------------------------------- T13: create_organization and list_organizations_for_admin (§7.2, §12a)
  await tx(c, async () => {
    const m0 = await mark();
    const made = await call(PA, CREATE, ['B4P2 Org N', 'b4p2 org n', 'RW', 'compassion-rw-v1', 'B4P2-CAROL@EXAMPLE.TEST']);
    const orgN = String(made.rows[0]?.id);
    const ev = await eventsSince(m0);
    const memb = await one('SELECT role || \' by the platform administrator \' || (created_by = $3) FROM ppg_identity.memberships WHERE user_id = $1 AND organization_id = $2', [U.carol, orgN, U.pa]);
    const createdBy = await one('SELECT created_by FROM ppg.organizations WHERE id = $1', [orgN]);
    result('T13.create_organization', made.code === 'none' && made.rows.length === 1 && Object.keys(made.rows[0]).join() === ORG_COLUMNS
        && createdBy === U.pa && memb === 'org_admin by the platform administrator true' && ev.length === 2
        && is(ev[0], { action: 'membership.granted', actor: U.pa, role: 'platform_admin', org: orgN, unit: null, target_type: 'user', target_id: U.carol, details: { role: 'org_admin' } })
        && is(ev[1], { action: 'organization.created', actor: U.pa, role: 'platform_admin', org: orgN, unit: null, target_type: 'organization', target_id: orgN,
          details: { name: 'B4P2 Org N', country: 'RW', codeFormat: 'compassion-rw-v1' } }),
      `${made.code}: returns ${Object.keys(made.rows[0] ?? {}).join(', ')}; created by the session's user ${createdBy === U.pa}; administrator found ignoring letter case: ${memb}; `
      + `events in Feature 01's order: ${show(ev)}`);

    const orgs = await count(c, 'SELECT count(*) FROM ppg.organizations');
    const m1 = await mark();
    const refused = [await call(ADM, CREATE, ['B4P2 Org X', 'b4p2 org x', 'RW', null, 'b4p2-dave@example.test']),
      await call({}, CREATE, ['B4P2 Org X', 'b4p2 org x', 'RW', null, 'b4p2-dave@example.test']),
      await call(PA, CREATE, ['B4P2 Org X', 'b4p2 org x', 'RW', null, 'b4p2-nobody@example.test']),
      await call(PA, CREATE, ['B4P2 Org X', 'b4p2 org x', 'RW', null, 'b4p2-pa@example.test']),
      await call(PA, CREATE, ['B4P2 Org N again', 'b4p2 org n', 'RW', null, 'b4p2-dave@example.test']),
      await call(PA, CREATE, ['B4P2 Org K', 'b4p2 org k', 'KE', null, 'b4p2-dave@example.test'])];
    const codes = refused.map((r) => r.code).join();
    const leaks = refused.filter((r) => /b4p2|B4P2|nobody|KE/.test(r.text));
    result('T13.create_organization_refused', codes === '42501,42501,P0002,22023,23505,23514' && leaks.length === 0
        && await count(c, 'SELECT count(*) FROM ppg.organizations') === orgs && (await eventsSince(m1)).length === 0,
      `an Organization administrator, nobody signed in, an unknown administrator email, the platform administrator as administrator, a name already used, `
      + `a country not approved: ${codes}; no input in the messages (${refused.map((r) => r.text).join(' / ')}); nothing written`);

    const list = await call(PA, LIST);
    const names = list.rows.map((r) => String(r.name));
    const byAdmin = await call(ADM, LIST);
    result('T13.list_organizations_for_admin', list.rows.length === orgs && Object.keys(list.rows[0] ?? {}).join() === ORG_COLUMNS
        && names.join() === [...names].sort().join() && byAdmin.code === '42501',
      `the platform administrator sees ${list.rows.length} of ${orgs} Organizations, by name, with ${Object.keys(list.rows[0] ?? {}).join(', ')} only; `
      + `an Organization administrator ${byAdmin.code}`);

    // set_organization_country_and_format: two Organizations from an earlier build, with neither value (Feature 01, D-068).
    await c.query('ALTER TABLE ppg.organizations DISABLE TRIGGER organizations_fixed');
    const orgQ = String(await one("INSERT INTO ppg.organizations (name, name_key, created_by) VALUES ('B4P2 Legacy Q', 'b4p2 legacy q', $1) RETURNING id", [U.pa]));
    const orgR = String(await one("INSERT INTO ppg.organizations (name, name_key, created_by) VALUES ('B4P2 Legacy R', 'b4p2 legacy r', $1) RETURNING id", [U.pa]));
    await c.query('ALTER TABLE ppg.organizations ENABLE TRIGGER organizations_fixed');
    await setCtx(c, PA); // nobody is a member of Q, and the platform administrator has a role everywhere
    await c.query(INS, [orgQ, 'B4P2 FCP Q1', 'RW9301']);
    await c.query(INS, [orgQ, 'B4P2 FCP Q2', 'XQ01']);
    const m2 = await mark();
    const set = await call(PA, SET, [orgQ, 'RW', 'compassion-rw-v1', 'RW[0-9]{4}', 'B4P2 synthetic reason']);
    const evSet = await eventsSince(m2);
    const outcomes = [await call(PA, SET, [orgQ, 'RW', 'compassion-rw-v1', 'RW[0-9]{4}', 'again']),
      await call(PA, SET, [orgR, 'RW', null, null, 'country only']),
      await call(PA, SET, [orgR, 'RW', null, null, 'country again']),
      await call(PA, SET, [orgR, 'RW', 'compassion-rw-v1', 'RW[0-9]{4}', 'format later']),
      await call(ADM, SET, [orgR, 'RW', 'compassion-rw-v1', 'RW[0-9]{4}', 'x']),
      await call(PA, SET, [randomUUID(), 'RW', 'compassion-rw-v1', 'RW[0-9]{4}', 'x']),
      await call(PA, SET, [orgQ, 'RW', 'compassion-rw-v1', 'RW[0-9]{4}', ' ']),
      await call(PA, SET, [orgQ, 'RW', 'compassion-rw-v1', null, 'x'])];
    const evR = (await eventsSince(m2)).slice(1);
    const seen = JSON.stringify(set.rows) + JSON.stringify(evSet);
    result('T13.set_organization_country_and_format', set.code === 'none' && set.rows[0]?.country === 'RW' && set.rows[0]?.fcp_code_format === 'compassion-rw-v1'
        && Object.keys(set.rows[0] ?? {}).join() === ORG_COLUMNS && evSet.length === 1
        && is(evSet[0], { action: 'organization.country_and_format_set', actor: U.pa, role: 'platform_admin', org: orgQ, target_type: 'organization', target_id: orgQ,
          details: { from: { country: null, codeFormat: null }, to: { country: 'RW', codeFormat: 'compassion-rw-v1' }, reason: 'B4P2 synthetic reason', existingCodesOutsideFormat: 1 } })
        && !/RW9301|XQ01|FCP Q/.test(seen)
        && outcomes.map((o) => o.code).join() === '55000,none,55000,none,42501,P0002,22023,22023'
        && evR.length === 2 && !('existingCodesOutsideFormat' in (evR[0].details as object)) && is(evR[1], { details: {
          from: { country: 'RW', codeFormat: null }, to: { country: 'RW', codeFormat: 'compassion-rw-v1' }, reason: 'format later', existingCodesOutsideFormat: 0 } }),
      `filled once: ${set.code}, one event recording ${JSON.stringify(evSet[0]?.details)}; no FCP code or name returned or recorded (C1); `
      + `then: filled again ${outcomes[0].code}; country only ${outcomes[1].code}; the country again without a format ${outcomes[2].code}; the format later ${outcomes[3].code}; `
      + `by an Organization administrator ${outcomes[4].code}; unknown Organization ${outcomes[5].code}; blank reason ${outcomes[6].code}; a format without its pattern ${outcomes[7].code}`);
  });

  // ---------------------------------------------------------------- T33: correct_unit_name (§4.6.9 item 1a, D-066)
  await tx(c, async () => {
    const m0 = await mark();
    const fixed = await call(ADM, FIX, [A1, 'B4P2 FCP A1 corrected', 'B4P2 synthetic reason']);
    const ev = await eventsSince(m0);
    const m1 = await mark();
    const refused = [await call({ token: T.alice, org: orgA }, FIX, [A2, 'B4P2 new name', 'x']),
      await call(ADM, FIX, [B1, 'B4P2 new name', 'x']),
      await call(ADM, FIX, [randomUUID(), 'B4P2 new name', 'x']),
      await call(ADM, FIX, [A2, 'B4P2 FCP A2', 'x']),
      await call(ADM, FIX, [A2, 'B4P2 new name', '']),
      await call(ADM, FIX, [A2, 'b4p2 fcp a1 CORRECTED', 'x']),
      await call({ token: T.adminA }, FIX, [A2, 'B4P2 new name', 'x']),
      await call({ token: T.bob, org: orgA }, FIX, [A2, 'B4P2 new name', 'x']),
      await call({}, FIX, [A2, 'B4P2 new name', 'x'])];
    const codes = refused.map((r) => r.code).join();
    result('T33.correct_unit_name', fixed.code === 'none' && is(fixed.rows[0], { id: A1, organization_id: orgA, name: 'B4P2 FCP A1 corrected', code: 'RW9101' })
        && ev.length === 1 && is(ev[0], { action: 'unit.name_corrected', actor: U.adminA, role: 'org_admin', org: orgA, unit: null, target_type: 'unit', target_id: A1,
          details: { from: 'B4P2 FCP A1', to: 'B4P2 FCP A1 corrected', reason: 'B4P2 synthetic reason' } })
        && codes === '42501,P0002,P0002,22023,22023,23505,P0002,P0002,P0002' && refused[1].text === refused[2].text
        && !refused.some((r) => /B4P2|b4p2|CORRECTED/.test(r.text)) && (await eventsSince(m1)).length === 0
        && await one('SELECT name FROM ppg.units WHERE id = $1', [A2]) === 'B4P2 FCP A2',
      `corrected: ${fixed.code}, one event ${show(ev)}; refused: a member ${refused[0].code}; another Organization's FCP ${refused[1].code} and an unknown FCP ${refused[2].code}, `
      + `the same message (${refused[1].text}); the same name ${refused[3].code}; no reason ${refused[4].code}; another FCP's name in other letter case ${refused[5].code}; `
      + `no Organization context ${refused[6].code}; another Organization's administrator naming Org A ${refused[7].code}; nobody signed in ${refused[8].code}; no input in the messages; nothing written`);
  });

  // ---------------------------------------------------------------- T34: request_unit_assignment (§4.6.9 items 3, 3a, 6, 7)
  await tx(c, async () => {
    const m0 = await mark();
    const asked = await fn(ADM, REQ, [U.pf, A2, 'test_role']);
    const row = await one(`SELECT requested_by = $3 AND approved_by IS NULL AND approved_at IS NULL AND requested_at IS NOT NULL
      FROM ppg_identity.unit_memberships WHERE user_id = $1 AND unit_id = $2`, [U.pf, A2, U.adminA]);
    const ev = await eventsSince(m0);
    const m1 = await mark();
    const refused = [await fn(ADM, REQ, [U.adminA, A2, 'test_role']), await fn(ADM, REQ, [U.admin2, A2, 'test_role']),
      await fn({ token: T.alice, org: orgA }, REQ, [U.dave, A2, 'test_role']), await fn(ADM, REQ, [U.dave, B1, 'test_role']),
      await fn(ADM, REQ, [U.dave, randomUUID(), 'test_role']), await fn(ADM, REQ, [U.bob, A2, 'test_role']),
      await fn(ADM, REQ, [U.dave, A2, 'My Secret Role']), await fn({ token: T.bob, org: orgA }, REQ, [U.dave, A2, 'test_role'])];
    const denials = await eventsSince(m1);
    const want = [D('unit_assignment.request', U.adminA, orgA, A2, U.adminA), D('unit_assignment.request', U.adminA, orgA, A2, U.admin2),
      D('unit_assignment.request', U.alice, orgA, A2, U.dave), D('unit_assignment.request', U.adminA, orgA, null, U.dave),
      D('unit_assignment.request', U.adminA, orgA, null, U.dave), D('unit_assignment.request', U.adminA, orgA, A2, U.bob),
      D('unit_assignment.request', U.adminA, orgA, A2, U.dave), D('unit_assignment.request', U.bob, null, null, U.dave)];
    const extra = await count(c, 'SELECT count(*) FROM ppg_identity.unit_memberships WHERE unit_id = $1 AND user_id <> $2', [A2, U.pf]);
    const dup = await call(ADM, REQ, [U.carol, A1, 'test_role']);
    const m2 = await mark();
    const nobody = await fn({}, REQ, [U.dave, A2, 'test_role']);
    result('T34.request', asked === 'requested' && row === true && ev.length === 1
        && is(ev[0], { action: 'unit_assignment.requested', actor: U.adminA, role: 'org_admin', org: orgA, unit: A2, target_type: 'user', target_id: U.pf, details: { role: 'test_role' } })
        && refused.every((r) => r === 'refused') && denials.length === want.length && want.every((w, i) => is(denials[i], w))
        && denials.filter((d) => d.actor === U.alice).every((d) => d.role === 'member') && !JSON.stringify(denials).includes('Secret') && extra === 0
        && dup.code === '23505' && !dup.text.includes(U.carol) && nobody === 'unauthenticated' && (await eventsSince(m2)).length === 0,
      `requested: ${asked}, pending row by the caller ${row}, one event ${show(ev)}; `
      + `oneself, an administrator, by a member, another Organization's FCP, an unknown FCP, a non-member, free text as the role, a forged Organization: ${refused.join(', ')}; `
      + `${denials.length} assignment_not_allowed denials with the right actor, Organization and FCP, no caller text; no row added; `
      + `the same request twice ${dup.code} (${dup.text}); nobody signed in: ${nobody}, nothing written`);
  });

  // ---------------------------------------------------------------- T34: approve_unit_assignment, as shipped and with a test-only approver
  await tx(c, async () => {
    const m0 = await mark();
    const shipped = [await fn(PF, APP, [U.carol, A1, 'test_role']), await fn(ADM, APP, [U.carol, A1, 'test_role'])];
    const evShipped = await eventsSince(m0);
    const pending = await one('SELECT approved_by IS NULL FROM ppg_identity.unit_memberships WHERE user_id = $1 AND unit_id = $2', [U.carol, A1]);
    // W6-1 is OPEN: a test-only may_approve_unit, true for Org A's FCPs only, rolled back with this transaction.
    await c.query(`CREATE OR REPLACE FUNCTION ppg_auth.may_approve_unit(p_unit_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
      SET search_path = pg_catalog, pg_temp AS $$ SELECT p_unit_id IN ('${A1}', '${A2}') $$`);
    await call(ADM, REQ, [U.pf, A2, 'test_role']);
    // An administrator's pending assignment can't be made through the functions: written directly, for the refusal below.
    await c.query("INSERT INTO ppg_identity.unit_memberships (user_id, organization_id, unit_id, role, requested_at, requested_by) VALUES ($1, $2, $3, 'test_role', now(), $4)",
      [U.admin2, orgA, A2, U.adminA]);
    const m1 = await mark();
    const approved = await fn(PF, APP, [U.carol, A1, 'test_role']);
    const ev = await eventsSince(m1);
    const row = await one('SELECT approved_by = $3 AND approved_at IS NOT NULL FROM ppg_identity.unit_memberships WHERE user_id = $1 AND unit_id = $2', [U.carol, A1, U.pf]);
    const m2 = await mark();
    const ghost = randomUUID();
    const refused = [await fn(PF, APP, [U.carol, A1, 'test_role']), await fn(ADM, APP, [U.pf, A2, 'test_role']), await fn(PF, APP, [U.pf, A2, 'test_role']),
      await fn(PF, APP, [U.admin2, A2, 'test_role']), await fn(PF, APP, [U.erin, B1, 'test_role']), await fn(PF, APP, [ghost, A1, 'test_role'])];
    const denials = await eventsSince(m2);
    const want = [D('unit_assignment.approve', U.pf, orgA, A1, U.carol), D('unit_assignment.approve', U.adminA, orgA, A2, U.pf),
      D('unit_assignment.approve', U.pf, orgA, A2, U.pf), D('unit_assignment.approve', U.pf, orgA, A2, U.admin2),
      D('unit_assignment.approve', U.pf, null, null, U.erin), D('unit_assignment.approve', U.pf, null, null, ghost)];
    const nobody = await fn({}, APP, [U.pf, A2, 'test_role']);
    result('T34.approve', shipped.join() === 'refused,refused' && pending === true && evShipped.length === 2
        && is(evShipped[0], D('unit_assignment.approve', U.pf, null, null, U.carol)) && is(evShipped[1], D('unit_assignment.approve', U.adminA, orgA, A1, U.carol))
        && approved === 'approved' && row === true && ev.length === 1
        && is(ev[0], { action: 'unit_assignment.approved', actor: U.pf, role: null, org: orgA, unit: A1, target_type: 'user', target_id: U.carol, details: { role: 'test_role' } })
        && refused.every((r) => r === 'refused') && denials.length === want.length && want.every((w, i) => is(denials[i], w)) && nobody === 'unauthenticated',
      `as shipped (may_approve_unit false until W6-1): the PF ${shipped[0]}, the administrator ${shipped[1]}, still pending ${pending}, 2 denials; `
      + `with a test-only approver: ${approved}, approver recorded ${row}, one event ${show(ev)}; `
      + `again, by the requester, oneself, an administrator's, another Organization's, one that doesn't exist: ${refused.join(', ')}, ${denials.length} denials; nobody signed in: ${nobody}`);
    record('T34.approve_actor_role', 'a PF approving with no Organization context is recorded with actor_role empty, as write_event gives a role only inside the current Organization');
  });

  // ---------------------------------------------------------------- T34/T35: remove_unit_assignment (W6-4)
  await tx(c, async () => {
    await call(ADM, REQ, [U.dave, A2, 'test_role']);
    const ALICE_A1: Ctx = { token: T.alice, org: orgA, unit: A1 };
    const before = (await call(ALICE_A1, 'SELECT ppg_auth.current_unit() AS u')).rows[0]?.u;
    const m0 = await mark();
    const ghost = randomUUID();
    const refused = [await fn({ token: T.alice, org: orgA }, REM, [U.dave, A2, 'test_role']), await fn(ADM, REM, [U.erin, B1, 'test_role']),
      await fn({ token: T.bob, org: orgA }, REM, [U.dave, A2, 'test_role']), await fn(ADM, REM, [ghost, A1, 'test_role'])];
    const removed = [await fn(ADM, REM, [U.alice, A1, 'test_role']), await fn(ADM, REM, [U.dave, A2, 'test_role'])];
    const ev = await eventsSince(m0);
    const afterward = (await call(ALICE_A1, 'SELECT ppg_auth.current_unit() AS u')).rows[0]?.u;
    const left = await one(`SELECT string_agg(u.display_name, ', ' ORDER BY u.display_name) FROM ppg_identity.unit_memberships m
      JOIN ppg_identity.users u ON u.id = m.user_id`);
    const want = [D('unit_assignment.remove', U.alice, orgA, A2, U.dave), D('unit_assignment.remove', U.adminA, orgA, null, U.erin),
      D('unit_assignment.remove', U.bob, null, null, U.dave), D('unit_assignment.remove', U.adminA, orgA, A1, ghost),
      { action: 'unit_assignment.removed', actor: U.adminA, role: 'org_admin', org: orgA, unit: A1, target_type: 'user', target_id: U.alice, details: { role: 'test_role' } },
      { action: 'unit_assignment.removed', actor: U.adminA, role: 'org_admin', org: orgA, unit: A2, target_type: 'user', target_id: U.dave, details: { role: 'test_role' } }];
    result('T34.remove', before === A1 && refused.every((r) => r === 'refused') && removed.join() === 'removed,removed'
        && ev.length === want.length && want.every((w, i) => is(ev[i], w)) && afterward === null && left === 'B4P2 test carol, B4P2 test erin',
      `alice's FCP before: A1 ${before === A1}; by a member, another Organization's assignment, a forged Organization, one that doesn't exist: ${refused.join(', ')}; `
      + `the administrator removes an approved and a pending assignment: ${removed.join(', ')}; ${ev.length} events (4 denials, 2 removals); `
      + `alice's FCP on the next statement: ${afterward}; assignments left: ${left}`);
  });

  await tx(c, async () => {
    await c.query("ALTER TABLE ppg_audit.audit_events ADD CONSTRAINT t35_removed CHECK (action <> 'unit_assignment.removed') NOT VALID");
    const m0 = await mark();
    const removed = await fn(ADM, REM, [U.alice, A1, 'test_role']);
    const gone = await count(c, 'SELECT count(*) FROM ppg_identity.unit_memberships WHERE user_id = $1', [U.alice]);
    const ev = await eventsSince(m0);
    await c.query("ALTER TABLE ppg_audit.audit_events ADD CONSTRAINT t35_requested CHECK (action <> 'unit_assignment.requested') NOT VALID");
    const asked = await call(ADM, REQ, [U.dave, A2, 'test_role']);
    const noRow = await count(c, 'SELECT count(*) FROM ppg_identity.unit_memberships WHERE user_id = $1', [U.dave]);
    await c.query(`CREATE OR REPLACE FUNCTION ppg_auth.may_approve_unit(p_unit_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
      SET search_path = pg_catalog, pg_temp AS $$ SELECT p_unit_id IN ('${A1}', '${A2}') $$`);
    await c.query("ALTER TABLE ppg_audit.audit_events ADD CONSTRAINT t35_approved CHECK (action <> 'unit_assignment.approved') NOT VALID");
    const approved = await call(PF, APP, [U.carol, A1, 'test_role']);
    const stillPending = await one('SELECT approved_by IS NULL FROM ppg_identity.unit_memberships WHERE user_id = $1', [U.carol]);
    // Any other error aborts the removal: only the audit write is protected (item 7).
    await c.query(`CREATE FUNCTION ppg_identity.t35_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 't35 test failure'; END $$;
      CREATE TRIGGER t35_fail BEFORE DELETE ON ppg_identity.unit_memberships FOR EACH ROW EXECUTE FUNCTION ppg_identity.t35_fail()`);
    const other = await call(ADM, REM, [U.carol, A1, 'test_role']);
    const kept = await count(c, 'SELECT count(*) FROM ppg_identity.unit_memberships WHERE user_id = $1', [U.carol]);
    result('T35.audit_failure', removed === (WITH_0006 ? '23514' : 'removed_audit_failed') && gone === (WITH_0006 ? 1 : 0) && ev.length === 0 && asked.code === '23514' && noRow === 0
        && approved.code === '23514' && stillPending === true && other.code === 'P0001' && kept === 1,
      `removal with its audit write made to fail: ${removed}, assignment gone ${gone === 0}, no removal event; `
      + `a request whose audit write fails: ${asked.code}, no row; an approval whose audit write fails: ${approved.code}, still pending ${stillPending}; `
      + `a removal hit by another error: ${other.code}, assignment kept ${kept === 1}`);
  });

  // T34 (xii): the functions take lock_member (item 3a) before they read the person's role.
  await c2.query('BEGIN; SET LOCAL ROLE ppg_provisioner');
  await c2.query('SELECT ppg_auth.lock_member($1, $2)', [orgA, U.dave]);
  const locked = await tx(c, async () => {
    await c.query("SET LOCAL lock_timeout = '300ms'");
    const waiting = await fn(ADM, REQ, [U.dave, A2, 'test_role']);
    await c2.query('ROLLBACK');
    return [waiting, await fn(ADM, REQ, [U.dave, A2, 'test_role'])];
  });
  result('T34.xii.functions_take_the_lock', locked.join() === '55P03,requested',
    `while another transaction holds dave's lock, a request for him waits (${locked[0]} after 300 ms); after it ends: ${locked[1]}`);

  // ---------------------------------------------------------------- T15: record_denial (§8.1, D4)
  await tx(c, async () => {
    const ghost = randomUUID();
    const cases: [string, Ctx, string, string][] = [
      ['C0 access.denied', { token: T.alice }, 'access.denied', 'units.list'],
      ['C0 organization.create by a member', { token: T.alice }, 'permission.denied', 'organization.create'],
      ['C0 organization.create by the platform administrator', PA, 'permission.denied', 'organization.create'],
      ['C0 unit.create', { token: T.alice }, 'permission.denied', 'unit.create'],
      ['C1 access.denied', { token: T.alice, org: 'not-a-uuid' }, 'access.denied', 'units.read'],
      ['C1 organization.create', { token: T.alice, org: 'not-a-uuid' }, 'permission.denied', 'organization.create'],
      ['C2 access.denied', { token: T.alice, org: ghost }, 'access.denied', 'units.create'],
      ['C3 access.denied, not a member', { token: T.alice, org: orgB }, 'access.denied', 'units.list'],
      ['C3 access.denied, the platform administrator', { token: T.pa, org: orgA }, 'access.denied', 'units.list'],
      ['C4 access.denied', { token: T.alice, org: orgA }, 'access.denied', 'units.list'],
      ['C4 unit.create by a member', { token: T.alice, org: orgA }, 'permission.denied', 'unit.create'],
      ['C4 unit.create by the administrator', ADM, 'permission.denied', 'unit.create'],
      ['C4 an operation not listed', { token: T.alice, org: orgA }, 'permission.denied', 'units.delete'],
      ['C3 an action not listed', { token: T.alice, org: orgB }, 'access.granted', 'units.list'],
      ['C3 free text as the operation', { token: T.alice, org: orgB }, 'access.denied', 'B4P2 secret free text'],
      ['nobody signed in', {}, 'permission.denied', 'organization.create'],
    ];
    const m0 = await mark();
    const outcomes: string[] = [];
    for (const [label, x, action, op] of cases) outcomes.push(`${label} ${(await call(x, RD, [action, op])).code}`);
    const ev = await eventsSince(m0);
    const want = [
      { action: 'permission.denied', actor: U.alice, role: null, org: null, target_type: 'organization', target_id: null, details: { operation: 'organization.create' } },
      { action: 'access.denied', actor: U.alice, role: null, org: null, target_type: 'organization', target_id: null, details: { operation: 'units.read', reason: 'malformed_id' } },
      { action: 'access.denied', actor: U.alice, role: null, org: null, target_type: 'organization', target_id: ghost, details: { operation: 'units.create', reason: 'not_found' } },
      { action: 'access.denied', actor: U.alice, role: null, org: orgB, target_type: 'organization', target_id: orgB, details: { operation: 'units.list', reason: 'not_member' } },
      { action: 'access.denied', actor: U.pa, role: 'platform_admin', org: orgA, target_type: 'organization', target_id: orgA, details: { operation: 'units.list', reason: 'platform_admin' } },
      { action: 'permission.denied', actor: U.alice, role: 'member', org: orgA, target_type: 'unit', target_id: null, details: { operation: 'unit.create' } }];
    const codes = outcomes.map((o) => o.split(' ').at(-1)).join();
    result('T15.record_denial', codes === '42501,none,42501,42501,none,42501,none,none,none,42501,none,42501,42501,42501,42501,42501'
        && ev.length === want.length && want.every((w, i) => is(ev[i], w)) && !JSON.stringify(ev).includes('secret'),
      `${outcomes.join('; ')}; ${ev.length} denials written, each as §8.1's table, none with caller text`);
  });
  if (WITH_0005) record('T15.feature01_denials', 'settled by D-102: 0005 is in place, the 16 cases above are unchanged, and pg-denial-test.ts tests the six other denials');
  else record('T15.feature01_denials', "§8.1 lists units.list, units.read and units.create only. Feature 01 also records three denials it doesn't list: access.denied for an FCP "
    + 'of the caller\'s own Organization (unitOr404), and permission.denied for organization.set_country_and_format and unit.correct_name by a member. '
    + 'record_denial refuses all three, as §8.1 specifies. To settle before B6');

  // ---------------------------------------------------------------- T11 (k) for the functions: nothing outside READ COMMITTED (D-086)
  const rr = await tx(c, async () => {
    const m0 = await mark();
    const out = [(await call(PA, CREATE, ['B4P2 Org RR', 'b4p2 org rr', 'RW', null, 'b4p2-dave@example.test'])).code, (await call(PA, LIST)).code,
      (await call(PA, SET, [orgB, 'RW', 'compassion-rw-v1', 'RW[0-9]{4}', 'rr'])).code, (await call(ADM, FIX, [A1, 'B4P2 RR', 'rr'])).code,
      await fn(ADM, REQ, [U.dave, A2, 'test_role']), await fn(PF, APP, [U.carol, A1, 'test_role']), await fn(ADM, REM, [U.alice, A1, 'test_role']),
      (await call({ token: T.alice }, RD, ['permission.denied', 'organization.create'])).code];
    return [...out, String((await eventsSince(m0)).length), String(await one('SELECT current_setting(\'transaction_isolation\')'))];
  }, 'BEGIN ISOLATION LEVEL REPEATABLE READ');
  result('T11.k.functions', rr.slice(0, 9).join() === '42501,42501,42501,P0002,unauthenticated,unauthenticated,unauthenticated,42501,0' && rr[9] === 'repeatable read',
    `under ${rr[9]} with valid sessions: create ${rr[0]}, list ${rr[1]}, set country ${rr[2]}, correct name ${rr[3]}, request ${rr[4]}, approve ${rr[5]}, `
    + `remove ${rr[6]}, record a denial ${rr[7]}; ${rr[8]} events written`);

  notRun('T30.denial', 'not_unit_member is written when an FCP route answers 404; no FCP route exists yet, and §8.1 has no row for it');
  notRun('T34.i_to_iv', 'the deputy-PF cases and the "approved as deputy PF" flag wait for W6-1 (OI-029)');
  notRun('T35.failure_record', 'the second function of 0006 and its failure row: test/postgres/sign-out.ts, run by pg-groups.ts');
  notRun('T23.b', 'denial flood limits: D5, D-079 sets no numbers yet');
  notRun('T14, T17', 'signing out, signing in and create_user (0006): test/postgres/sign-out.ts and sign-in.ts, run by pg-groups.ts');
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
    record('B4P2.cleanup', 'the committed fixture was deleted; the audit rows with the append-only trigger off inside that one transaction');
  }
  if (await one("SELECT rolcanlogin FROM pg_roles WHERE rolname = 'ppg_migrator'")) console.log(`Closing the window: ${pgDev('window-close').out}`);
}

const left = await one(`SELECT (SELECT count(*) FROM ppg_identity.users) + (SELECT count(*) FROM ppg_identity.sessions) + (SELECT count(*) FROM ppg_identity.memberships)
  + (SELECT count(*) FROM ppg_identity.unit_memberships) + (SELECT count(*) FROM ppg.organizations) + (SELECT count(*) FROM ppg.units)
  + (SELECT count(*) FROM ppg_audit.audit_events)`);
result('B4P2.nothing_left', Number(left) === 0, `${left} rows left`);
result('B4P2.no_app_password', await one("SELECT rolpassword IS NULL FROM pg_authid WHERE rolname = 'ppg_app'") === true
  && Number(await one("SELECT count(*) FROM pg_stat_activity WHERE usename = 'ppg_app'")) === 0, 'ppg_app has no password and no open connection');
const verifyAfter = pgDev('verify');
result('B4P2.verify_after', verifyAfter.status === 0, verifyAfter.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
await c.end();
await c2.end();

console.log(failures ? `${failures} B4 part 2 checks failed.` : 'All B4 part 2 checks passed.');
process.exitCode = failures ? 1 : 0;
