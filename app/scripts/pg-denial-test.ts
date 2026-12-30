// 0005 tests on a throwaway instance (D-102; ADR-001 §8.1, §14.2): migration 0005 applied through a real change window on
// top of 0001 to 0004; its T3a and T4 lines with failures injected; T15 for Feature 01's six other denials, with the
// refusals, the cross-Organization checks, a failed write and the D-086 refusal.
//
//   node scripts/pg-denial-test.ts --throwaway <folder> [--again]
//
// Run it after pg-access-test.ts and pg-api-test.ts on the same new throwaway instance, so 0005 meets 0001 to 0004 as on
// the development instance; then rerun both with --again. --again here reruns everything after the migration step, also once
// 0006 (pg-signin-test.ts) is applied. It refuses the development instance. Synthetic data only; every test is rolled back,
// so only the migration stays.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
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
const TEST_MIGRATIONS = join(ROOT, 'migrations-0005');
const MIGRATIONS = ['0001_migration_registry.sql', '0002_feature01_tables.sql', '0003_access_foundation.sql',
  '0004_application_functions.sql', '0005_feature01_denials.sql'];
const CHECKS_SCHEMA = readFileSync(join(import.meta.dirname, '..', 'db', 'install', 'checks_schema.sql'), 'utf8');
const INS = 'INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3)';
const RD = 'SELECT ppg_api.record_denial($1, $2, $3)';
const SIG = 'ppg_api.record_denial(text,text,uuid)';

function stop(message: string): never {
  console.error(`STOPPED: ${message}`);
  process.exit(1);
}

let failures = 0;
function result(id: string, ok: boolean, detail: string) {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}|${id}|${detail}`);
}
const notRun = (id: string, why: string) => console.log(`NOT RUN|${id}|${why}`);

const sha256Of = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
const hashOf = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex');
function pgDev(command: string, ...extra: string[]) {
  const r = spawnSync(process.execPath, [PG_DEV, command, '--throwaway', ROOT, ...extra], { encoding: 'utf8', windowsHide: true });
  return { status: r.status, out: `${r.stdout}${r.stderr}`.trim() };
}

const superPassword = readFileSync(join(ROOT, 'secrets', 'pgpass.conf'), 'utf8').split(/\r?\n/)[0].split(':').at(-1)!;
const c = new pg.Client({ host: '127.0.0.1', port: 55433, user: 'postgres', password: superPassword, database: 'ppg' });
await c.connect();
const one = async (sql: string, params: unknown[] = []) => Object.values((await c.query(sql, params)).rows[0] ?? {})[0];

type Ctx = { token?: string; org?: string };
const setCtx = (x: Ctx) => c.query("SELECT set_config('ppg.session_token', $1, true), set_config('ppg.org_id', $2, true)",
  [x.token ?? '', x.org ?? '']);
/** Inside a transaction: one statement as a role with a context (§14.1, test-only SET ROLE), in a savepoint. */
async function call(role: string, x: Ctx, sql: string, params: unknown[] = []): Promise<{ code: string; value: unknown }> {
  await c.query('RESET ROLE');
  await setCtx(x);
  await c.query(`SET LOCAL ROLE ${role}`);
  await c.query('SAVEPOINT t');
  try {
    const r = await c.query(sql, params);
    await c.query('RELEASE SAVEPOINT t');
    return { code: 'none', value: Object.values(r.rows[0] ?? {})[0] };
  } catch (e) {
    await c.query('ROLLBACK TO SAVEPOINT t');
    return { code: (e as { code?: string }).code ?? (e as Error).message, value: undefined };
  } finally {
    await c.query('RESET ROLE');
  }
}
const mark = async () => Number(await one('SELECT coalesce(max(id), 0) FROM ppg_audit.audit_events'));
const eventsSince = async (m: number) => (await c.query(`SELECT action, actor_user_id AS actor, actor_role AS role, organization_id AS org,
  unit_id AS unit, target_type, target_id, details::jsonb AS details FROM ppg_audit.audit_events WHERE id > $1 ORDER BY id`, [m])).rows;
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
if (AGAIN ? !`${registry}\n`.startsWith(`${expected(5)}\n`) : registry !== expected(4)) {
  stop(AGAIN ? '--again needs migrations 0001 to 0005 applied here, with the hashes of the files in the repository.'
    : 'Run pg-access-test.ts and pg-api-test.ts on this new throwaway instance first: 0001 to 0004 exactly, with the hashes of the files in the repository.');
}
if (!AGAIN && existsSync(TEST_MIGRATIONS)) stop(`${TEST_MIGRATIONS} already exists; use a new throwaway instance.`);

/** Applies 0005 in a change window, on top of 0001 to 0004. */
async function applyMigration() {
  mkdirSync(TEST_MIGRATIONS);
  for (const f of MIGRATIONS) copyFileSync(join(REAL_MIGRATIONS, f), join(TEST_MIGRATIONS, f));
  writeFileSync(join(TEST_MIGRATIONS, 'approved.sha256'), MIGRATIONS.map((f) => `${sha256Of(join(TEST_MIGRATIONS, f))}  ${f}\n`).join(''));
  const ddlMark = Number(await one('SELECT coalesce(max(id), 0) FROM ppg_privileged.ddl_log'));
  const opened = pgDev('window-open');
  const migrated = opened.status === 0 ? pgDev('migrate', '--migrations', TEST_MIGRATIONS) : opened;
  const again = migrated.status === 0 ? pgDev('migrate', '--migrations', TEST_MIGRATIONS) : migrated;
  const closed = pgDev('window-close');
  result('D102.migrate', opened.status === 0 && migrated.status === 0 && again.out.includes('Nothing to apply.') && closed.status === 0,
    `${migrated.out.replaceAll(/\r?\n/g, ' ')} Again: ${again.out} ${closed.out}`);
  if (migrated.status !== 0) throw new Error('migration 0005 did not apply');

  // §7.3: the function dropped and created by its owner, the grant and the policy by ppg_owner; nothing else changes.
  // The log writes argument types as pg_catalog.text; compared here without the schema.
  const log = (await c.query(`SELECT event, command_tag, replace(coalesce(object_identity, ''), 'pg_catalog.', '') AS obj, login_role, set_role
    FROM ppg_privileged.ddl_log WHERE id > $1 ORDER BY id`, [ddlMark])).rows;
  const fnRows = log.filter((r) => r.obj.startsWith('ppg_api.record_denial('));
  const policy = log.filter((r) => r.command_tag === 'CREATE POLICY');
  result('T25.8.migration_logged', log.length > 0 && log.every((r) => r.login_role === 'ppg_migrator'), `${log.length} rows, all with login ppg_migrator`);
  result('D102.sequence_7_3', fnRows.some((r) => r.event === 'sql_drop' && r.obj === 'ppg_api.record_denial(text,text)')
      && fnRows.some((r) => r.command_tag === 'CREATE FUNCTION' && r.obj === SIG) && fnRows.every((r) => r.set_role === 'ppg_audit_writer')
      && policy.length === 1 && policy[0].set_role === 'ppg_owner'
      && !log.some((r) => ['CREATE TABLE', 'ALTER TABLE', 'CREATE TRIGGER', 'DROP TABLE', 'DROP POLICY'].includes(r.command_tag)),
    `${[...new Set(log.map((r) => `${r.command_tag} ${r.obj} by ${r.set_role}`.replace(/\s+/g, ' ')))].join('; ')}`);
}

try {
  if (AGAIN) notRun('D102.migrate', 'applied by the first run on this instance; --again checks the registry hashes instead');
  else await applyMigration();
  result('D102.old_function_gone', await one("SELECT to_regprocedure('ppg_api.record_denial(text,text)') IS NULL") === true,
    'record_denial(text, text) no longer exists; two-value calls reach the new function through its default');

  // ---------------------------------------------------------------- T2, T3a and T4 as pg-dev.ts verify runs them
  const verify = pgDev('verify');
  result('D102.verify', verify.status === 0, verify.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
  const base = await t2();
  const notPassing = [...base].filter(([, [s]]) => s !== 'PASS').map(([id, [, d]]) => `${id}: ${d}`);
  result('D102.checks_baseline', notPassing.length === 0 && base.has(`T3a.function.${SIG}`) && base.has('T4.units_audit_ids_scope'),
    notPassing.length ? `not passing: ${notPassing.join('; ')}` : `${base.size} lines pass, including the new function and the policy's scope`);

  const injections: [string, string][] = [
    [`T3a.function.${SIG}`, `ALTER FUNCTION ${SIG} SECURITY INVOKER`],
    [`T3a.function.${SIG}`, `GRANT EXECUTE ON FUNCTION ${SIG} TO PUBLIC`],
    ['T4.units_audit_ids_scope', 'ALTER POLICY units_audit_ids ON ppg.units USING (true)'],
    ['T4.policies', 'DROP POLICY units_audit_ids ON ppg.units'],
    ['T3a.grants', 'GRANT SELECT (name) ON ppg.units TO ppg_audit_writer'],
    ['T3a.grants', 'REVOKE SELECT (organization_id) ON ppg.units FROM ppg_audit_writer'],
    ['T3a.matches_registry', "DELETE FROM ppg_meta.schema_migrations WHERE name LIKE '0005%'"],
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
    result(`D102.injected.${id}`, outcome.startsWith('caught'), `${sql.slice(0, 90)}: ${outcome}`);
  }
  const after = await t2();
  result('D102.after_injections', [...after].every(([, [s]]) => s === 'PASS') && after.size === base.size, `${after.size} lines pass`);

  // ---------------------------------------------------------------- T11 (k): nothing outside READ COMMITTED (D-086)
  await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
  try {
    const t = randomBytes(32).toString('hex');
    const u = String(await one(`INSERT INTO ppg_identity.users (email, display_name, password_hash) VALUES ('d102-rr@example.test', 'D102 test RR', 'not-a-hash') RETURNING id`));
    await c.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [hashOf(t), u]);
    const pa = String(await one(`INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin) VALUES ('d102-rr-pa@example.test', 'D102 test RR PA', 'not-a-hash', true) RETURNING id`));
    const o = String(await one(`INSERT INTO ppg.organizations (name, name_key, country, created_by) VALUES ('D102 RR Org', 'd102 rr org', 'RW', $1) RETURNING id`, [pa]));
    await c.query("INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'member', $3)", [u, o, pa]);
    const m0 = await mark();
    const codes = [(await call('ppg_app', { token: t, org: o }, RD, ['permission.denied', 'organization.set_country_and_format', null])).code,
      (await call('ppg_app', { token: t, org: o }, RD, ['access.denied', 'units.read', randomUUID()])).code];
    const written = (await eventsSince(m0)).length;
    result('T11.k.record_denial', codes.join() === '42501,42501' && written === 0,
      `under ${await one("SELECT current_setting('transaction_isolation')")} with a valid session: cases 2 and 1 give ${codes.join(', ')}; ${written} events`);
  } finally {
    await c.query('ROLLBACK');
  }

  // ---------------------------------------------------------------- synthetic fixture, rolled back at the end
  await c.query('BEGIN');
  const KEYS = ['pa', 'adminA', 'alice', 'bob'];
  const T = Object.fromEntries(KEYS.map((k) => [k, randomBytes(32).toString('hex')]));
  const U: Record<string, string> = {};
  for (const k of KEYS) {
    U[k] = String(await one(`INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin)
      VALUES ($1, $2, 'not-a-hash', $3) RETURNING id`, [`d102-${k.toLowerCase()}@example.test`, `D102 test ${k}`, k === 'pa']));
    await c.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [hashOf(T[k]), U[k]]);
  }
  const orgA = String(await one(`INSERT INTO ppg.organizations (name, name_key, country, fcp_code_format, created_by)
    VALUES ('D102 Synthetic Org A', 'd102 synthetic org a', 'RW', 'compassion-rw-v1', $1) RETURNING id`, [U.pa]));
  const orgB = String(await one(`INSERT INTO ppg.organizations (name, name_key, country, created_by)
    VALUES ('D102 Synthetic Org B', 'd102 synthetic org b', 'RW', $1) RETURNING id`, [U.pa]));
  for (const [k, org, role] of [['adminA', orgA, 'org_admin'], ['alice', orgA, 'member'], ['bob', orgB, 'org_admin']]) {
    await c.query('INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, $3, $4)', [U[k], org, role, U.pa]);
  }
  // The Organization is named too: from migration 0006 on, the event of an FCP needs a person and a role.
  await setCtx({ token: T.adminA, org: orgA });
  const A1 = String(await one(`${INS} RETURNING id`, [orgA, 'D102 FCP A1', 'RW9301']));
  await one(`${INS} RETURNING id`, [orgA, 'D102 FCP A2', 'RW9302']);
  await setCtx({ token: T.bob, org: orgB });
  const B1 = String(await one(`${INS} RETURNING id`, [orgB, 'D102 FCP B1', 'RW9401']));
  const ghostOrg = randomUUID(), ghostUnit = randomUUID();
  const ALICE_A = { token: T.alice, org: orgA }, ADMIN_A = { token: T.adminA, org: orgA }, ALICE_B = { token: T.alice, org: orgB };
  const ALICE_BAD = { token: T.alice, org: 'not-a-uuid' }, ALICE_GHOST = { token: T.alice, org: ghostOrg };
  const PA_A = { token: T.pa, org: orgA }, PA_GHOST = { token: T.pa, org: ghostOrg };

  // ---------------------------------------------------------------- T15: D-102's six cases and their refusals
  type Ev = Record<string, unknown>;
  const ev = (action: string, actor: string, role: string | null, org: string | null, target_type: string, target_id: string | null, details: object): Ev =>
    ({ action, actor, role, org, unit: null, target_type, target_id, details });
  const cases: [string, Ctx, string, string, string | null, Ev | null][] = [
    ['1 malformed FCP ID', ALICE_A, 'access.denied', 'units.read', null,
      ev('access.denied', U.alice, 'member', orgA, 'unit', null, { operation: 'units.read', reason: 'malformed_id' })],
    ['1 unknown FCP', ALICE_A, 'access.denied', 'units.read', ghostUnit,
      ev('access.denied', U.alice, 'member', orgA, 'unit', null, { operation: 'units.read', reason: 'not_found' })],
    ["1 another Organization's FCP", ALICE_A, 'access.denied', 'units.read', B1,
      ev('access.denied', U.alice, 'member', orgA, 'unit', null, { operation: 'units.read', reason: 'not_found' })],
    ["1 correcting another Organization's FCP", ADMIN_A, 'access.denied', 'units.correct_name', B1,
      ev('access.denied', U.adminA, 'org_admin', orgA, 'unit', null, { operation: 'units.correct_name', reason: 'not_found' })],
    ['1 refused: a visible FCP', ALICE_A, 'access.denied', 'units.read', A1, null],
    ['1 refused: an FCP ID with units.list', ALICE_A, 'access.denied', 'units.list', ghostUnit, null],
    ['1 refused: an FCP ID for a non-member', ALICE_B, 'access.denied', 'units.read', ghostUnit, null],
    ['1 refused: an FCP ID with permission.denied', ALICE_A, 'permission.denied', 'unit.correct_name', ghostUnit, null],
    ['2 a member', ALICE_A, 'permission.denied', 'organization.set_country_and_format', null,
      ev('permission.denied', U.alice, 'member', orgA, 'organization', orgA, { operation: 'organization.set_country_and_format' })],
    ['2 the Organization admin', ADMIN_A, 'permission.denied', 'organization.set_country_and_format', null,
      ev('permission.denied', U.adminA, 'org_admin', orgA, 'organization', orgA, { operation: 'organization.set_country_and_format' })],
    ['2 refused: no Organization', { token: T.alice }, 'permission.denied', 'organization.set_country_and_format', null, null],
    ['2 refused: the platform administrator', PA_A, 'permission.denied', 'organization.set_country_and_format', null, null],
    ['3 a member', ALICE_A, 'permission.denied', 'unit.correct_name', null,
      ev('permission.denied', U.alice, 'member', orgA, 'unit', null, { operation: 'unit.correct_name' })],
    ['3 refused: the Organization admin', ADMIN_A, 'permission.denied', 'unit.correct_name', null, null],
    ['4 not a member', ALICE_B, 'access.denied', 'organization.set_country_and_format', null,
      ev('access.denied', U.alice, null, orgB, 'organization', orgB, { operation: 'organization.set_country_and_format', reason: 'not_member' })],
    ['4 malformed Organization ID', ALICE_BAD, 'access.denied', 'organization.set_country_and_format', null,
      ev('access.denied', U.alice, null, null, 'organization', null, { operation: 'organization.set_country_and_format', reason: 'malformed_id' })],
    ['4 unknown Organization', ALICE_GHOST, 'access.denied', 'organization.set_country_and_format', null,
      ev('access.denied', U.alice, null, null, 'organization', ghostOrg, { operation: 'organization.set_country_and_format', reason: 'not_found' })],
    ['4 refused: the platform administrator', PA_A, 'access.denied', 'organization.set_country_and_format', null, null],
    ['4 refused: the platform administrator, unknown Organization', PA_GHOST, 'access.denied', 'organization.set_country_and_format', null, null],
    ['4 refused: a member', ALICE_A, 'access.denied', 'organization.set_country_and_format', null, null],
    ['5 not a member', ALICE_B, 'access.denied', 'units.correct_name', null,
      ev('access.denied', U.alice, null, orgB, 'organization', orgB, { operation: 'units.correct_name', reason: 'not_member' })],
    ['5 the platform administrator', PA_A, 'access.denied', 'units.correct_name', null,
      ev('access.denied', U.pa, 'platform_admin', orgA, 'organization', orgA, { operation: 'units.correct_name', reason: 'platform_admin' })],
    ['6 not a member', ALICE_B, 'access.denied', 'units.unsupported_method', null,
      ev('access.denied', U.alice, null, orgB, 'organization', orgB, { operation: 'units.unsupported_method', reason: 'not_member' })],
    ['6 malformed Organization ID', ALICE_BAD, 'access.denied', 'units.unsupported_method', null,
      ev('access.denied', U.alice, null, null, 'organization', null, { operation: 'units.unsupported_method', reason: 'malformed_id' })],
    ['6 refused: a member', ALICE_A, 'access.denied', 'units.unsupported_method', null, null],
    ['refused: nobody signed in', { org: orgA }, 'access.denied', 'units.read', ghostUnit, null],
    ['refused: free text as the operation', ALICE_B, 'access.denied', 'D102 secret free text', null, null],
  ];
  const m0 = await mark();
  const wrong: string[] = [];
  for (const [label, x, action, op, unit, want] of cases) {
    const m = await mark();
    const out = await call('ppg_app', x, RD, [action, op, unit]);
    const got = await eventsSince(m);
    const ok = want ? out.code === 'none' && got.length === 1 && isDeepStrictEqual(got[0], want) : out.code === '42501' && got.length === 0;
    if (!ok) wrong.push(`${label}: ${out.code}, ${JSON.stringify(got)}`);
  }
  const all = await eventsSince(m0);
  const written = cases.filter((x) => x[5]).length;
  result('T15.d102_cases', wrong.length === 0 && all.length === written,
    wrong.length ? `wrong: ${wrong.join('; ')}` : `${cases.length} calls: ${written} denials written exactly as D-102 sets them, ${cases.length - written} refused with nothing written`);
  result('T15.d102_same_record', isDeepStrictEqual(all[1], all[2]),
    "an unknown FCP and another Organization's FCP give the same record");
  const text = JSON.stringify(all);
  result('T15.d102_no_foreign_fcp', ![B1, 'D102 FCP B1', 'RW9401', ghostUnit, A1, 'secret'].some((s) => text.includes(s)) && all.every((e) => e.unit === null),
    "no record holds another Organization's FCP ID, name or code, an FCP ID or caller text; unit_id empty in every record");

  // The audit writer sees the keys of its own Organization's FCPs only, and no names or codes.
  const SEE = 'SELECT count(*)::int FROM ppg.units';
  const seen = [
    (await call('ppg_audit_writer', ALICE_A, SEE)).value, (await call('ppg_audit_writer', ALICE_A, `${SEE} WHERE id = $1`, [B1])).value,
    (await call('ppg_audit_writer', ALICE_B, SEE)).value, (await call('ppg_audit_writer', { token: T.bob, org: orgB }, SEE)).value,
    (await call('ppg_audit_writer', {}, SEE)).value, (await call('ppg_audit_writer', ALICE_A, 'SELECT name FROM ppg.units')).code];
  result('T15.d102_writer_scope', seen.join() === '2,0,0,1,0,42501',
    `as ppg_audit_writer: Alice in A sees ${seen[0]} FCPs and B's FCP ${seen[1]} times; Alice naming B ${seen[2]}; Bob in B ${seen[3]}; `
    + `no context ${seen[4]}; reading names: ${seen[5]}`);

  // A failed audit write: the denial raises and nothing is written.
  await c.query('SAVEPOINT f');
  await c.query("ALTER TABLE ppg_audit.audit_events ADD CONSTRAINT d102_fail CHECK (action <> 'access.denied') NOT VALID");
  const m1 = await mark();
  const failed = (await call('ppg_app', ALICE_A, RD, ['access.denied', 'units.read', ghostUnit])).code;
  const left = (await eventsSince(m1)).length;
  await c.query('ROLLBACK TO SAVEPOINT f');
  result('T15.d102_failed_write', failed === '23514' && left === 0, `audit write made to fail: ${failed}, ${left} events`);
  await c.query('ROLLBACK');

  notRun('T23.b', 'denial flood limits: D5, D-079 sets no numbers yet');
  notRun('T15.parity', 'the Feature 01 tests for these denials run on PostgreSQL in B6; case 1\'s empty target is an expected change (T23)');
} finally {
  await c.query('ROLLBACK').catch(() => {});
  if (await one("SELECT rolcanlogin FROM pg_roles WHERE rolname = 'ppg_migrator'")) console.log(`Closing the window: ${pgDev('window-close').out}`);
}

const left = await one(`SELECT (SELECT count(*) FROM ppg_identity.users) + (SELECT count(*) FROM ppg_identity.sessions) + (SELECT count(*) FROM ppg_identity.memberships)
  + (SELECT count(*) FROM ppg_identity.unit_memberships) + (SELECT count(*) FROM ppg.organizations) + (SELECT count(*) FROM ppg.units)
  + (SELECT count(*) FROM ppg_audit.audit_events)`);
result('D102.nothing_left', Number(left) === 0, `${left} rows left`);
const verifyAfter = pgDev('verify');
result('D102.verify_after', verifyAfter.status === 0, verifyAfter.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
await c.end();

console.log(failures ? `${failures} 0005 checks failed.` : 'All 0005 checks passed.');
process.exitCode = failures ? 1 : 0;
