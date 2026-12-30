// 0006 tests on a throwaway instance (M2, criterion 7): an error after each single statement leaves nothing behind; then the
// migration goes through a real change window on top of 0001 to 0005, and the rights it leaves are compared as a whole.
//
//   node scripts/pg-signin-test.ts --throwaway <folder>
//
// Run it after pg-access-test.ts, pg-api-test.ts and pg-denial-test.ts on the same new throwaway instance; then rerun the first
// two with --again. It refuses the development instance. It also refuses while the exact file is not on the approved list, because an
// attempt that is undone also runs a part of the file. The list allows 0006 in disposable installations only (Product Owner, 30 Dec 2026).
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as L from './pg-lifecycle.ts';

const args = process.argv.slice(2);
const folder = args.includes('--throwaway') ? args[args.indexOf('--throwaway') + 1] : undefined;
if (!folder) stop('Give the throwaway folder with --throwaway <folder>.');
const ROOT = resolve(folder);
const NAME = '0006_sign_in.sql';
const TEST_MIGRATIONS = join(ROOT, 'migrations-0006');

function stop(message: string): never {
  console.error(`STOPPED: ${message}`);
  process.exit(1);
}
let failures = 0;
function result(id: string, ok: boolean, detail: string) {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}|${id}|${detail}`);
}
function pgDev(command: string, ...extra: string[]) {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'pg-dev.ts'), command, '--throwaway', ROOT, ...extra], { encoding: 'utf8', windowsHide: true });
  return { status: r.status, out: `${r.stdout}${r.stderr}`.trim() };
}

const approved = L.approvedHashes(true);
const file = join(L.MIGRATIONS, NAME);
if (!approved.has(NAME) || !existsSync(file) || L.sha256Of(file) !== approved.get(NAME)) stop(`${NAME} is not approved with this content, so no part of it may run.`);
const before = [...approved.keys()].filter((name) => name < NAME);

const c = await L.connect(55433, L.passwordIn(join(ROOT, 'secrets')), 'ppg');
const one = async (sql: string) => Object.values((await c.query(sql)).rows[0] ?? {})[0];
if (await one("SELECT current_setting('ppg.disposable_instance', true) = 'on' AND current_setting('port') <> '55432'") !== true) stop('This is not a throwaway instance.');
const registry = async () => (await c.query('SELECT name FROM ppg_meta.schema_migrations ORDER BY name')).rows.map((r) => r.name).join();
if (await registry() !== before.join()) stop('Run pg-access-test.ts, pg-api-test.ts and pg-denial-test.ts on this new throwaway instance first.');
if (existsSync(TEST_MIGRATIONS)) stop(`${TEST_MIGRATIONS} already exists; use a new throwaway instance.`);

/** The end of every statement in the file. A semicolon inside a comment, a text or a function body is none. */
function ends(sql: string): number[] {
  const found: number[] = [];
  for (let i = 0; i < sql.length; i++) {
    if (sql.startsWith('--', i)) i = sql.indexOf('\n', i);
    else if (sql.startsWith('$$', i)) i = sql.indexOf('$$', i + 2) + 1;
    else if (sql[i] === "'") i = sql.indexOf("'", i + 1);
    else if (sql[i] === ';') found.push(i + 1);
  }
  return found;
}
/** Everything a migration can leave behind: objects, their text, owners and rights, rules, triggers, roles and the registry. */
const everything = () => one(`SELECT md5(concat_ws('|',
  (SELECT string_agg(concat_ws(',', oid, proowner, prosrc, proacl, proconfig, prosecdef), ';' ORDER BY oid) FROM pg_proc),
  (SELECT string_agg(concat_ws(',', oid, relowner, relacl, relrowsecurity, relforcerowsecurity), ';' ORDER BY oid) FROM pg_class WHERE relpersistence = 'p'),
  (SELECT string_agg(concat_ws(',', attrelid, attname, attacl), ';' ORDER BY attrelid, attnum) FROM pg_attribute),
  (SELECT string_agg(concat_ws(',', oid, nspowner, nspacl), ';' ORDER BY oid) FROM pg_namespace),
  (SELECT string_agg(concat_ws(',', oid, polname, polroles, pg_get_expr(polqual, polrelid), pg_get_expr(polwithcheck, polrelid)), ';' ORDER BY oid) FROM pg_policy),
  (SELECT string_agg(concat_ws(',', oid, tgname, tgenabled), ';' ORDER BY oid) FROM pg_trigger),
  (SELECT string_agg(concat_ws(',', roleid, member, inherit_option, set_option), ';' ORDER BY roleid, member) FROM pg_auth_members),
  (SELECT string_agg(concat_ws(',', name, sha256), ';' ORDER BY name) FROM ppg_meta.schema_migrations),
  (SELECT string_agg(concat_ws(',', relation, class), ';' ORDER BY relation) FROM ppg_meta.table_classification)))`);
/** Who may call what in PPG's schemas, and who may create there. PostgreSQL's superuser and the owner are left out. */
const rights = async () => (await c.query(`SELECT p.oid::regprocedure::text AS f, string_agg(r.rolname, ' ' ORDER BY r.rolname) AS who FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  JOIN pg_roles r ON r.rolname LIKE 'ppg%' AND r.oid <> p.proowner AND has_function_privilege(r.oid, p.oid, 'EXECUTE') WHERE n.nspname LIKE 'ppg%' GROUP BY p.oid ORDER BY 1`)).rows.map((r) => `${r.f}: ${r.who}`);
const schemas = async () => JSON.stringify((await c.query("SELECT nspname, nspacl::text FROM pg_namespace WHERE nspname LIKE 'ppg%' ORDER BY 1")).rows);

try {
  mkdirSync(TEST_MIGRATIONS);
  for (const name of before) copyFileSync(join(L.MIGRATIONS, name), join(TEST_MIGRATIONS, name));
  const migrate = (sql: string) => {
    writeFileSync(join(TEST_MIGRATIONS, NAME), sql);
    writeFileSync(join(TEST_MIGRATIONS, 'approved.sha256'), [...before, NAME].map((name) => `${L.sha256Of(join(TEST_MIGRATIONS, name))}  ${name}\n`).join(''));
    return pgDev('migrate', '--migrations', TEST_MIGRATIONS);
  };
  const [oldRights, oldSchemas] = [await rights(), await schemas()];
  const opened = pgDev('window-open');
  if (opened.status !== 0) throw new Error(opened.out);

  // ---------------------------------------------------------------- all or nothing
  const sql = readFileSync(file, 'utf8');
  const places = ends(sql);
  const start = await everything();
  const wrong: string[] = [];
  for (const [n, at] of places.entries()) {
    const r = migrate(`${sql.slice(0, at)}\nSELECT 1/0;\n${sql.slice(at)}`);
    if (r.status === 0 || !/failed and was undone: .*division by zero/.test(r.out) || await everything() !== start) wrong.push(`after statement ${n + 1}: ${L.lastLine(r.out)}`);
  }
  result('M2.7.an_error_leaves_nothing', places.length > 30 && !wrong.length, `an error after each of ${places.length} statements: ${wrong.join('; ') || 'everything is as before'}`);

  // ---------------------------------------------------------------- the real file, unchanged
  const applied = migrate(sql);
  const again = pgDev('migrate', '--migrations', TEST_MIGRATIONS);
  result('M2.7.migrate', L.sha256Of(join(TEST_MIGRATIONS, NAME)) === approved.get(NAME) && applied.status === 0 && again.out.includes('Nothing to apply.'), `${L.lastLine(applied.out)} Again: ${again.out}`);
  if (applied.status !== 0) throw new Error('migration 0006 did not apply');
  const closed = pgDev('window-close');
  const verify = pgDev('verify');
  result('M2.7.verify', closed.status === 0 && verify.status === 0, verify.out.split(/\r?\n/).filter((l) => !l.startsWith('PASS|')).join(' '));

  // ---------------------------------------------------------------- the rights it leaves
  const added = (await rights()).filter((r) => !oldRights.includes(r));
  const want = [
    ...['end_session()', 'login_fail(uuid)', 'login_lookup(text)', 'login_succeed(uuid,integer)', 'purge_expired_sessions()', 'sessions_exist()'].map((f) => `ppg_api.${f}: ppg_login`),
    ...['current_user_profile()', 'logout()', 'remove_unit_assignment_fallback(uuid,uuid,text)', 'revoke_session()'].map((f) => `ppg_api.${f}: ppg_app`),
    'ppg_audit.write_failure(text,uuid,uuid,uuid,text): ppg_provisioner ppg_security'].sort();
  result('M2.7.rights_added', JSON.stringify([...added].sort()) === JSON.stringify(want), added.join('; '));
  result('M2.7.nothing_lent_is_left', await schemas() === oldSchemas, 'the rights on the schemas are the same as before the migration');

  // create_user belongs to an open window only.
  const mayCreate = () => one("SELECT has_function_privilege('ppg_migrator', 'ppg_admin.create_user(text,text,text,boolean)', 'EXECUTE')");
  const seen = [await mayCreate(), pgDev('window-open').status, await mayCreate(), pgDev('window-close').status, await mayCreate()];
  result('M2.7.create_user_only_in_a_window', JSON.stringify(seen) === '[false,0,true,0,false]', `closed ${seen[0]}, open ${seen[2]}, closed again ${seen[4]}`);
} finally {
  if (await one("SELECT rolcanlogin FROM pg_roles WHERE rolname = 'ppg_migrator'")) console.log(`Closing the window: ${pgDev('window-close').out}`);
  await c.end();
}
console.log(failures ? `${failures} FAILED` : 'All lines pass.');
process.exitCode = failures ? 1 : 0;
