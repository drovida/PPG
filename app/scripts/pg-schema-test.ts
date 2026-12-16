// B3 tests on a throwaway instance (ADR-001 §4.3, §12 step 3, §12a, §14.2): migration 0002 applied through a real
// change window, T2 with each failure type injected to prove the gate catches it, and Feature 01's rules.
//
//   node scripts/pg-schema-test.ts --throwaway <folder>
//
// The instance must be running, with B1 applied and no window open. It refuses the development instance.
// Every injection and every test row is rolled back. Migrations 0001 and 0002 stay applied.
// Synthetic data only.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import pg from 'pg';

const args = process.argv.slice(2);
const folder = args.includes('--throwaway') ? args[args.indexOf('--throwaway') + 1] : undefined;
if (!folder) stop('Give the throwaway folder with --throwaway <folder>.');
const ROOT = resolve(folder);
const PG_DEV = join(import.meta.dirname, 'pg-dev.ts');
const REAL_MIGRATIONS = join(import.meta.dirname, '..', 'db', 'migrations');
const TEST_MIGRATIONS = join(ROOT, 'migrations-b3');
const CHECKS_SCHEMA = readFileSync(join(import.meta.dirname, '..', 'db', 'install', 'checks_schema.sql'), 'utf8');
const TABLES = ['ppg_identity.users', 'ppg_identity.sessions', 'ppg_identity.memberships', 'ppg.organizations', 'ppg.units',
  'ppg_audit.audit_events'];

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

const sha256Of = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
function pgDev(command: string, ...extra: string[]) {
  const r = spawnSync(process.execPath, [PG_DEV, command, '--throwaway', ROOT, ...extra], { encoding: 'utf8', windowsHide: true });
  return { status: r.status, out: `${r.stdout}${r.stderr}`.trim() };
}

const password = readFileSync(join(ROOT, 'secrets', 'pgpass.conf'), 'utf8').split(/\r?\n/)[0].split(':').at(-1)!;
const c = new pg.Client({ host: '127.0.0.1', port: 55433, user: 'postgres', password, database: 'ppg' });
await c.connect();
const one = async (sql: string, params: unknown[] = []) => Object.values((await c.query(sql, params)).rows[0] ?? {})[0];

async function codeOf(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
    return 'none';
  } catch (e) {
    return (e as { code?: string }).code ?? (e as Error).message;
  }
}

/** The T2 lines, as checks_schema.sql prints them: id -> [PASS|FAIL, detail]. */
async function t2() {
  const rows = (await c.query({ text: CHECKS_SCHEMA, rowMode: 'array' })).rows as string[][];
  return new Map(rows.map(([line]) => { const [status, id, ...detail] = line.split('|'); return [id, [status, detail.join('|')]] as const; }));
}

// ---------------------------------------------------------------- refuse anything but a throwaway instance
if (await one("SELECT current_setting('ppg.disposable_instance', true) = 'on' AND current_setting('port') <> '55432'") !== true) {
  stop('This is not a throwaway instance.');
}
if (await one("SELECT to_regclass('ppg_meta.table_classification') IS NOT NULL")) stop('Migration 0002 is already applied here.');
if (existsSync(TEST_MIGRATIONS)) stop(`${TEST_MIGRATIONS} already exists; use a new throwaway instance.`);

try {
  // ---------------------------------------------------------------- apply 0001 and 0002 in a change window (B2)
  mkdirSync(TEST_MIGRATIONS);
  const files = ['0001_migration_registry.sql', '0002_feature01_tables.sql'];
  for (const f of files) copyFileSync(join(REAL_MIGRATIONS, f), join(TEST_MIGRATIONS, f));
  writeFileSync(join(TEST_MIGRATIONS, 'approved.sha256'), files.map((f) => `${sha256Of(join(TEST_MIGRATIONS, f))}  ${f}\n`).join(''));
  const mark = Number(await one('SELECT coalesce(max(id), 0) FROM ppg_privileged.ddl_log'));
  const opened = pgDev('window-open');
  const migrated = opened.status === 0 ? pgDev('migrate', '--migrations', TEST_MIGRATIONS) : opened;
  const closed = pgDev('window-close');
  result('B3.migrate', opened.status === 0 && migrated.status === 0 && closed.status === 0,
    `${migrated.out.replaceAll(/\r?\n/g, ' ')} ${closed.out}`);
  if (migrated.status !== 0) throw new Error('migration 0002 did not apply');

  // §7.3: who did what, as the change log recorded it.
  const log = (await c.query(`SELECT command_tag, coalesce(object_identity, '') AS obj, login_role, set_role
    FROM ppg_privileged.ddl_log WHERE id > $1 AND event = 'ddl_command_end' ORDER BY id`, [mark])).rows;
  const fnRows = log.filter((r) => r.command_tag === 'CREATE FUNCTION');
  result('T25.8.migration_0002_logged', log.length > 0 && log.every((r) => r.login_role === 'ppg_migrator'),
    `${log.length} rows, all with login ppg_migrator`);
  result('B3.sequence_7_3', fnRows.length === 3
      && fnRows.filter((r) => r.obj.startsWith('ppg.')).every((r) => r.set_role === 'ppg_security')
      && fnRows.filter((r) => r.obj.startsWith('ppg_audit.')).every((r) => r.set_role === 'ppg_owner')
      && log.some((r) => r.command_tag === 'GRANT' && r.set_role === 'ppg_owner')
      && log.some((r) => r.command_tag === 'REVOKE' && r.set_role === 'ppg_owner')
      && log.filter((r) => r.command_tag === 'CREATE TABLE').every((r) => r.set_role === 'ppg_owner'),
    fnRows.map((r) => `${r.obj} as ${r.set_role}`).join('; '));

  // §7.3 says CREATE; record what happens with CREATE alone (rolled back).
  await c.query('BEGIN');
  const createOnly = await codeOf(async () => {
    await c.query('SET LOCAL ROLE ppg_owner');
    await c.query('GRANT CREATE ON SCHEMA ppg TO ppg_security');
    await c.query('SET LOCAL ROLE ppg_security');
    await c.query('CREATE FUNCTION ppg.b3_probe() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RETURN NEW; END$$');
    await c.query('GRANT EXECUTE ON FUNCTION ppg.b3_probe() TO ppg_owner');
  });
  await c.query('ROLLBACK');
  record('B3.sequence_7_3_create_only', createOnly === 'none' ? 'the grant worked with CREATE alone'
    : `the function was created, but its owner's GRANT failed with ${createOnly}: USAGE is needed too`);

  // ---------------------------------------------------------------- T2 and T3a as pg-dev.ts verify runs them
  const verify = pgDev('verify');
  result('B3.verify', verify.status === 0, verify.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
  const base = await t2();
  const notPassing = [...base].filter(([, [s]]) => s !== 'PASS').map(([id]) => id);
  result('T2.baseline', base.size > 0 && notPassing.length === 0, notPassing.length ? `not passing: ${notPassing.join(', ')}` : `${base.size} lines pass`);

  // ---------------------------------------------------------------- T2: each failure type injected, then rolled back
  const injections: [string, string, string?][] = [
    ['T2.registered', 'CREATE TABLE ppg.t2_probe (id integer)'],
    ['T2.registry_exists', "INSERT INTO ppg_meta.table_classification VALUES ('ppg.t2_missing', 'tenant')"],
    ['T2.schemas_approved', 'CREATE SCHEMA ppg_t2x; CREATE TABLE ppg_t2x.probe (id integer)'],
    ['T2.protection.ppg.units', 'ALTER TABLE ppg.units NO FORCE ROW LEVEL SECURITY'],
    ['T2.protection.ppg_identity.users', 'ALTER TABLE ppg_identity.users DISABLE ROW LEVEL SECURITY'],
    ['T2.protection.ppg.organizations', 'ALTER TABLE ppg.organizations DISABLE TRIGGER organizations_deny_truncate'],
    ['T2.protection.ppg_audit.audit_events', 'DROP TRIGGER audit_events_deny_truncate ON ppg_audit.audit_events'],
    ['T2.protection.ppg_identity.sessions', 'GRANT SELECT ON ppg_identity.sessions TO ppg_app'],
    ['T2.protection.ppg_identity.memberships', 'GRANT SELECT (role) ON ppg_identity.memberships TO ppg_app'],
    ['T2.protection.ppg_meta.schema_migrations', 'GRANT INSERT ON ppg_meta.schema_migrations TO ppg_app'],
    ['T2.tenant_keys', 'ALTER TABLE ppg.units ALTER COLUMN organization_id DROP NOT NULL'],
    ['T2.tenant_columns', 'ALTER TABLE ppg_meta.schema_migrations ADD COLUMN fcp_id uuid'],
    ['T2.foreign_key_paths', "CREATE TABLE ppg_meta.t2_ref (u uuid REFERENCES ppg.units (id));"
      + " INSERT INTO ppg_meta.table_classification VALUES ('ppg_meta.t2_ref', 'meta')", 'path into tenant data from: ppg_meta.t2_ref'],
    // Through a restricted table: only the unclassified end of the path may be named.
    ['T2.foreign_key_paths', 'CREATE TABLE ppg_identity.t2_y (id uuid PRIMARY KEY, organization_id uuid NOT NULL, unit_id uuid NOT NULL,'
      + ' FOREIGN KEY (organization_id, unit_id) REFERENCES ppg.units (organization_id, id));'
      + ' CREATE TABLE ppg_meta.t2_x (y uuid REFERENCES ppg_identity.t2_y (id));'
      + " INSERT INTO ppg_meta.table_classification VALUES ('ppg_identity.t2_y', 'identity_restricted'), ('ppg_meta.t2_x', 'meta')",
     'path into tenant data from: ppg_meta.t2_x'],
    ['T2.composite_tenant_keys', 'CREATE TABLE ppg.t2_child (organization_id uuid NOT NULL, unit_id uuid REFERENCES ppg.units (id));'
      + " INSERT INTO ppg_meta.table_classification VALUES ('ppg.t2_child', 'tenant')"],
    ['T2.no_materialized_views', "CREATE MATERIALIZED VIEW ppg.t2_mv AS SELECT 1 AS x;"
      + " INSERT INTO ppg_meta.table_classification VALUES ('ppg.t2_mv', 'meta')"],
    ['T2.views_security_invoker', "CREATE VIEW ppg.t2_v AS SELECT 1 AS x;"
      + " INSERT INTO ppg_meta.table_classification VALUES ('ppg.t2_v', 'meta')"],
    ['T2.no_extended_statistics', 'CREATE STATISTICS ppg.t2_s ON organization_id, name FROM ppg.units'],
    ['T2.units_columns', 'ALTER TABLE ppg.units ADD COLUMN note text'],
    ['T2.unique.organizations_name_key', 'ALTER TABLE ppg.organizations DROP CONSTRAINT organizations_name_key'],
    ['T2.unique.units_code', 'DROP INDEX ppg.units_code_key'],
    // A case-sensitive replacement isn't the rule.
    ['T2.unique.units_name', 'DROP INDEX ppg.units_name_key; CREATE UNIQUE INDEX t2_name ON ppg.units (organization_id, name)'],
    ['T2.unique.users_email', 'DROP INDEX ppg_identity.users_email_key'],
    ['T2.check.organizations_country_approved', 'ALTER TABLE ppg.organizations DROP CONSTRAINT organizations_country_approved'],
    ['T2.check.organizations_format_needs_country', 'ALTER TABLE ppg.organizations DROP CONSTRAINT organizations_format_needs_country'],
    ['T2.trigger.organizations_fixed', 'ALTER TABLE ppg.organizations DISABLE TRIGGER organizations_fixed'],
    // Limited to one column, it no longer guards the others.
    ['T2.trigger.units_fixed', 'DROP TRIGGER units_fixed ON ppg.units;'
      + ' CREATE TRIGGER units_fixed BEFORE UPDATE OF code ON ppg.units FOR EACH ROW EXECUTE FUNCTION ppg.units_fixed()'],
    ['T2.trigger.audit_events_append_only', 'DROP TRIGGER audit_events_append_only ON ppg_audit.audit_events'],
    ['T2.organizations_no_other_writes', 'GRANT UPDATE (name) ON ppg.organizations TO ppg_provisioner'],
    ['T2.organizations_no_other_writes', 'GRANT DELETE ON ppg.organizations TO ppg_app'],
    ['T3a.function.ppg.units_fixed()', 'ALTER FUNCTION ppg.units_fixed() SECURITY INVOKER'],
    ['T3a.function.ppg.organizations_fixed()', 'GRANT EXECUTE ON FUNCTION ppg.organizations_fixed() TO PUBLIC'],
    ['T3a.function.ppg_audit.audit_events_append_only()', 'ALTER FUNCTION ppg_audit.audit_events_append_only() RESET search_path'],
  ];
  for (const [id, sql, detail] of injections) {
    await c.query('BEGIN');
    let outcome: string;
    try {
      await c.query(sql);
      const line = (await t2()).get(id);
      outcome = line?.[0] === 'FAIL' && (!detail || line[1] === detail) ? 'caught' : `not caught (${line?.join(': ') ?? 'no line'})`;
    } catch (e) {
      outcome = `injection failed: ${(e as Error).message}`;
    } finally {
      await c.query('ROLLBACK');
    }
    result(`T2.injected.${id}`, outcome === 'caught', `${sql.slice(0, 90)}${sql.length > 90 ? '…' : ''}: ${outcome}`);
  }
  const after = await t2();
  result('T2.after_injections', [...after].every(([, [s]]) => s === 'PASS') && after.size === base.size, `${after.size} lines pass`);

  // ---------------------------------------------------------------- Feature 01's rules, all in one rolled-back transaction
  await c.query('BEGIN');
  const expect = async (id: string, want: string, sql: string, params: unknown[] = []) => {
    await c.query('SAVEPOINT rule');
    const code = await codeOf(() => c.query(sql, params));
    // A rule that should pass keeps its row for the rules after it.
    await c.query(code === 'none' && want === 'none' ? 'RELEASE SAVEPOINT rule' : 'ROLLBACK TO SAVEPOINT rule');
    result(`F01.${id}`, code === want, `expected ${want}, got ${code}`);
  };
  const id = async (sql: string, params: unknown[] = []) => String(await one(sql, params));
  const u1 = await id("INSERT INTO ppg_identity.users (email, display_name, password_hash) VALUES ('admin@example.test', 'Test Admin', 'x') RETURNING id");
  const u2 = await id("INSERT INTO ppg_identity.users (email, display_name, password_hash) VALUES ('member@example.test', 'Test Member', 'x') RETURNING id");
  const orgA = await id(`INSERT INTO ppg.organizations (name, name_key, country, fcp_code_format, created_by)
    VALUES ('Synthetic Org A', 'synthetic org a', 'RW', 'compassion-rw-v1', $1) RETURNING id`, [u1]);
  const orgB = await id(`INSERT INTO ppg.organizations (name, name_key, country, created_by)
    VALUES ('Synthetic Org B', 'synthetic org b', 'RW', $1) RETURNING id`, [u1]);
  const unit = await id(`INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ($1, 'Test FCP One', 'RW9001', $2) RETURNING id`, [orgA, u1]);
  const none = '00000000-0000-0000-0000-000000000000';

  await expect('users.email_unique_any_case', '23505', "INSERT INTO ppg_identity.users (email, display_name, password_hash) VALUES ('ADMIN@example.test', 'x', 'x')");
  await expect('users.platform_admin_required', '23502', "INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin) VALUES ('n@example.test', 'x', 'x', NULL)");
  await expect('sessions.user_must_exist', '23503', "INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ('h1', $1, now() + interval '1 hour')", [none]);
  await expect('sessions.insert', 'none', "INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ('h2', $1, now() + interval '1 hour')", [u1]);
  await expect('memberships.role_checked', '23514', "INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'owner', $1)", [u2, orgA]);
  await expect('memberships.insert', 'none', "INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'member', $3)", [u2, orgA, u1]);
  await expect('memberships.once_per_organization', '23505', "INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'org_admin', $3)", [u2, orgA, u1]);
  await expect('memberships.organization_must_exist', '23503', "INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, 'member', $1)", [u1, none]);

  await expect('organizations.name_key_unique', '23505', "INSERT INTO ppg.organizations (name, name_key, country, created_by) VALUES ('SYNTHETIC ORG A', 'synthetic org a', 'RW', $1)", [u1]);
  await expect('organizations.country_required', 'P0001', "INSERT INTO ppg.organizations (name, name_key, created_by) VALUES ('Org N', 'org n', $1)", [u1]);
  await expect('organizations.country_approved', '23514', "INSERT INTO ppg.organizations (name, name_key, country, created_by) VALUES ('Org K', 'org k', 'KE', $1)", [u1]);
  await expect('organizations.creator_must_exist', '23503', "INSERT INTO ppg.organizations (name, name_key, country, created_by) VALUES ('Org X', 'org x', 'RW', $1)", [none]);
  await expect('organizations.country_fixed', 'P0001', "UPDATE ppg.organizations SET country = 'KE' WHERE id = $1", [orgA]);
  await expect('organizations.country_not_cleared', 'P0001', 'UPDATE ppg.organizations SET country = NULL, fcp_code_format = NULL WHERE id = $1', [orgA]);
  await expect('organizations.format_fixed', 'P0001', "UPDATE ppg.organizations SET fcp_code_format = 'other-v1' WHERE id = $1", [orgA]);
  // An Organization from an earlier build, with neither value: only the superuser can make one, by turning the trigger off.
  await c.query('ALTER TABLE ppg.organizations DISABLE TRIGGER organizations_fixed');
  const orgC = await id("INSERT INTO ppg.organizations (name, name_key, created_by) VALUES ('Synthetic Org C', 'synthetic org c', $1) RETURNING id", [u1]);
  await c.query('ALTER TABLE ppg.organizations ENABLE TRIGGER organizations_fixed');
  await expect('organizations.format_needs_country', '23514', "UPDATE ppg.organizations SET fcp_code_format = 'compassion-rw-v1' WHERE id = $1", [orgC]);
  await expect('organizations.country_filled_once', 'none', "UPDATE ppg.organizations SET country = 'RW' WHERE id = $1", [orgC]);
  await expect('organizations.format_filled_once', 'none', "UPDATE ppg.organizations SET fcp_code_format = 'compassion-rw-v1' WHERE id = $1", [orgC]);
  await expect('organizations.same_value_allowed', 'none', "UPDATE ppg.organizations SET country = 'RW' WHERE id = $1", [orgC]);
  await expect('organizations.format_then_fixed', 'P0001', "UPDATE ppg.organizations SET fcp_code_format = 'other-v1' WHERE id = $1", [orgC]);

  await expect('units.code_required', '23502', "INSERT INTO ppg.units (organization_id, name, created_by) VALUES ($1, 'No Code', $2)", [orgA, u1]);
  await expect('units.code_unique_across_ppg_any_case', '23505', "INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ($1, 'Other', 'rw9001', $2)", [orgB, u1]);
  await expect('units.name_unique_in_organization_any_case', '23505', "INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ($1, 'TEST FCP ONE', 'RW9002', $2)", [orgA, u1]);
  await expect('units.same_name_other_organization', 'none', "INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ($1, 'Test FCP One', 'RW9003', $2)", [orgB, u1]);
  await expect('units.organization_must_exist', '23503', "INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ($1, 'X', 'RW9004', $2)", [none, u1]);
  await expect('units.creator_must_exist', '23503', "INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ($1, 'X', 'RW9005', $2)", [orgA, none]);
  for (const [col, value] of [['code', "'RW9999'"], ['organization_id', `'${orgB}'`], ['id', 'gen_random_uuid()'],
    ['created_at', "now() - interval '1 day'"], ['created_by', `'${u2}'`]]) {
    await expect(`units.${col}_fixed`, 'P0001', `UPDATE ppg.units SET ${col} = ${value} WHERE id = $1`, [unit]);
  }
  await expect('units.name_corrected', 'none', "UPDATE ppg.units SET name = 'Test FCP One (corrected)' WHERE id = $1", [unit]);
  await expect('units.truncate_refused', 'P0001', 'TRUNCATE ppg.units CASCADE');

  await expect('audit.insert', 'none', `INSERT INTO ppg_audit.audit_events (actor_user_id, actor_role, organization_id, unit_id, action, target_type, target_id, details)
    VALUES ($1, 'org_admin', $2, $3, 'unit.created', 'unit', $4, '{"name":"Test FCP One"}')`, [u1, orgA, unit, unit]);
  await expect('audit.role_checked', '23514', "INSERT INTO ppg_audit.audit_events (actor_role, action) VALUES ('boss', 'x')");
  await expect('audit.action_required', '23502', 'INSERT INTO ppg_audit.audit_events (action) VALUES (NULL)');
  await expect('audit.no_chosen_id', '428C9', "INSERT INTO ppg_audit.audit_events (id, action) VALUES (1, 'x')");
  await expect('audit.no_update', 'P0001', "UPDATE ppg_audit.audit_events SET action = 'changed'");
  await expect('audit.no_delete', 'P0001', 'DELETE FROM ppg_audit.audit_events');
  await expect('audit.truncate_refused', 'P0001', 'TRUNCATE ppg_audit.audit_events');

  // Row-level security with no policy yet (B4): even the owner sees and adds nothing.
  await c.query('SAVEPOINT rls');
  await c.query('SET LOCAL ROLE ppg_owner');
  const ownerSees = Number(await one('SELECT count(*) FROM ppg.units'));
  const ownerInsert = await codeOf(() => c.query("INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ($1, 'Y', 'RW9006', $2)", [orgA, u1]));
  await c.query('ROLLBACK TO SAVEPOINT rls');
  result('B3.rls_owner_sees_nothing', ownerSees === 0 && ownerInsert === '42501',
    `ppg_owner sees ${ownerSees} of ${await one('SELECT count(*) FROM ppg.units')} FCPs; its insert: ${ownerInsert}`);

  // §4.6.9 item 1a: no trigger stops the owner or a superuser deleting an FCP; for every other role it is the missing
  // DELETE grant (B4). Feature 01's SQLite trigger refused it for everyone.
  await c.query('SAVEPOINT del');
  const delUnit = await codeOf(() => c.query('DELETE FROM ppg.units WHERE id = $1', [unit]));
  await c.query('ROLLBACK TO SAVEPOINT del');
  record('F01.superuser_can_delete_fcp', delUnit === 'none' ? 'succeeded (ADR §4.6.9: the privileged exception)' : `refused (${delUnit})`);
  await c.query('ROLLBACK');

  const left = await one(`SELECT ${TABLES.map((t) => `(SELECT count(*) FROM ${t})`).join(' + ')}`);
  result('F01.nothing_left', Number(left) === 0, `${left} rows left in Feature 01's tables`);

  const verifyAfter = pgDev('verify');
  result('B3.verify_after', verifyAfter.status === 0, verifyAfter.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));
} finally {
  if (await one("SELECT rolcanlogin FROM pg_roles WHERE rolname = 'ppg_migrator'")) console.log(`Closing the window: ${pgDev('window-close').out}`);
  await c.end();
}

console.log(failures ? `${failures} B3 checks failed.` : 'All B3 checks passed.');
process.exitCode = failures ? 1 : 0;
