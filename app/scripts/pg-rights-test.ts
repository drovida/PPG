// M3 part 1, first step: what the account ppg_watch may do, compared as a whole, and everything else tried and refused.
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --rights     only this
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --ppg        this, and only if it passes the tests of pg-stop-test.ts
//
// The Product Owner's seven conditions of 30 December 2026: these tests come before anything is built on the account. They run in the
// same installation as PPG's own tests, also in the test database that PPG uses there. Synthetic data only.
// PASS and FAIL are requirements. RECORD says what PostgreSQL doesn't let anybody refuse; it is never a pass.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import { hashPassword } from '../src/auth.ts';
import * as L from './pg-lifecycle.ts';
import * as W from './pg-watch.ts';

export type Place = {
  root: string; runs: string; port: number; c: pg.Client; profile: L.Profile; superPw: string; watchPw: string; hba: string; reload: () => Promise<void>;
  result: (id: string, ok: boolean, detail: string) => void; record: (id: string, detail: string) => void;
};
export type PpgDatabase = { inside: string; other: string; appPw: string; loginPw: string; guarded: boolean; changed: { [account: string]: { more: string[]; less: string[] } } };

/** The password of the three made-up users. */
export const PASSWORD = 'synthetic-test-password-123';

/** Runs one of the files of db/install that give rights. */
export const install = (x: Pick<Place, 'root' | 'port'>, file: string, db: string, options?: string) =>
  L.psql({ ...L.pgEnv(join(x.root, 'secrets'), x.port), ...(options ? { PGOPTIONS: options } : {}) }, ['-d', db, '-f', join(L.INSTALL, file)]);
const minus = (a: string[], b: string[]) => a.filter((l) => !b.includes(l));

/**
 * The database PPG uses in these tests: a registered test database with migrations 0001 to 0006, three made-up users, and then the guard at
 * the end of every save. Nobody can add a user after that while PPG doesn't serve. And a second one that is none of the watcher's business.
 */
export async function ppgDatabase(x: Place, guarded = true): Promise<PpgDatabase> {
  await L.buildTemplate(x.c, x.profile, L.pgEnv(join(x.root, 'secrets'), x.port), true);
  const { database: inside } = await L.provisionTestDb(x.c, x.profile, x.runs, L.TEMPLATE);
  const { database: other } = await L.provisionTestDb(x.c, x.profile, x.runs, L.TEMPLATE);
  const s = await L.connect(x.port, x.superPw, inside);
  for (const n of ['admin', 'alice', 'bob']) await s.query('INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin) VALUES ($1, $2, $3, $4)', [`${n}@example.test`, `${n} (synthetic)`, hashPassword(PASSWORD), n === 'admin']);
  // A session that has ended by itself, for PPG to clean up.
  await s.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, created_at, expires_at) SELECT repeat('0', 64), id, now() - interval '2 hours', now() - interval '1 hour' FROM ppg_identity.users WHERE email = 'bob@example.test'");
  const accounts = ['ppg_app', 'ppg_login'];
  const before = await Promise.all(accounts.map((a) => rightsOf(s, a, inside)));
  for (const file of ['watch_database.sql', ...(guarded ? ['save_guard.sql'] : [])]) {
    const r = install(x, file, inside);
    if (r.status !== 0) throw new Error(`${file}: ${L.lastLine(r.stderr)}`);
  }
  const after = await Promise.all(accounts.map((a) => rightsOf(s, a, inside)));
  await s.end();
  writeFileSync(x.hba, readFileSync(x.hba, 'utf8').replaceAll('host     ppg,postgres,template1      ppg_watch', `host     ppg,postgres,template1,${inside}      ppg_watch`));
  await x.reload();
  const [appPw, loginPw] = accounts.map((a) => readFileSync(join(x.root, 'secrets', `${a}.env`), 'utf8').trim().split('=')[1]);
  return { inside, other, appPw, loginPw, guarded, changed: Object.fromEntries(accounts.map((a, i) => [a, { more: minus(after[i], before[i]), less: minus(before[i], after[i]) }])) };
}

/**
 * Every right of one account, seen by a superuser in one database: "given" is what was given to it by name, in whatever catalog that stands;
 * "may" is what it can really do beyond what PostgreSQL lets everybody do. The name of PPG's test database is replaced: it is another one in each run.
 */
export async function rightsOf(s: pg.Client, account: string, inside: string): Promise<string[]> {
  const lines: string[] = [];
  const add = async (text: string) => { for (const r of (await s.query({ text, rowMode: 'array' })).rows) lines.push(String(r[0]).replaceAll(inside, "PPG's test database")); };
  const own = "n.nspname IN ('pg_catalog', 'information_schema', 'pg_toast')";
  const everybody = (acl: string, kind: string, owner: string, right: string) => `EXISTS (SELECT FROM aclexplode(coalesce(${acl}, acldefault('${kind}', ${owner}))) x WHERE x.grantee = 0 AND x.privilege_type = '${right}')`;
  await add(`SELECT format('account: login %s, superuser %s, inherit %s, create role %s, create db %s, replication %s, bypass rls %s, connections %s, until %s',
    rolcanlogin, rolsuper, rolinherit, rolcreaterole, rolcreatedb, rolreplication, rolbypassrls, rolconnlimit, coalesce(rolvaliduntil::text, 'ever')) FROM pg_roles WHERE rolname = '${account}'`);
  await add(`SELECT format('is in %s: admin %s, inherit %s, set %s', roleid::regrole, admin_option, inherit_option, set_option) FROM pg_auth_members WHERE member = '${account}'::regrole`);
  await add(`SELECT format('%s is in it', member::regrole) FROM pg_auth_members WHERE roleid = '${account}'::regrole`);
  await add(`SELECT format('setting %s: %s', coalesce('in ' || d.datname, 'everywhere'), array_to_string(s.setconfig, '; ')) FROM pg_db_role_setting s LEFT JOIN pg_database d ON d.oid = s.setdatabase WHERE s.setrole = '${account}'::regrole`);
  await add(`SELECT 'owns ' || CASE WHEN dbid IN (0, (SELECT oid FROM pg_database WHERE datname = current_database())) THEN pg_describe_object(classid, objid, objsubid) ELSE 'something in database ' || dbid END
    FROM pg_shdepend WHERE refclassid = 'pg_authid'::regclass AND refobjid = '${account}'::regrole AND deptype = 'o'`);
  // By name, in every catalog that has a column for rights, so that none has to be listed by hand.
  for (const { t, col } of (await s.query(`SELECT c.relname::text AS t, a.attname::text AS col FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid
    WHERE a.atttypid = 'aclitem[]'::regtype AND c.relkind = 'r' AND c.relnamespace = 'pg_catalog'::regnamespace ORDER BY 1, 2`)).rows) {
    const what = ({ pg_attribute: "'pg_class'::regclass, t.attrelid, t.attnum", pg_init_privs: 't.classoid, t.objoid, t.objsubid', pg_largeobject_metadata: "'pg_largeobject'::regclass, t.oid, 0" } as Record<string, string>)[t] ?? `'${t}'::regclass, t.oid, 0`;
    await add(`SELECT format('given %s: %s%s', pg_describe_object(${what}), x.privilege_type, CASE WHEN x.is_grantable THEN ', and may pass it on' ELSE '' END) FROM pg_catalog.${t} t, aclexplode(t.${col}) x WHERE x.grantee = '${account}'::regrole`);
  }
  // What it can really do, by whatever way.
  await add(`SELECT format('may %s on database %s', p, datname) FROM pg_database, unnest(ARRAY['CONNECT', 'CREATE', 'TEMPORARY']) p WHERE has_database_privilege('${account}', oid, p)`);
  await add(`SELECT format('may %s on schema %s', p, n.nspname) FROM pg_namespace n, unnest(ARRAY['USAGE', 'CREATE']) p WHERE has_schema_privilege('${account}', n.oid, p) AND NOT (p = 'USAGE' AND ${own})`);
  await add(`SELECT format('may %s on %s', p, c.oid::regclass) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace, unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN']) p
    WHERE c.relkind IN ('r', 'v', 'm', 'p', 'f') AND CASE WHEN p IN ('SELECT', 'INSERT', 'UPDATE', 'REFERENCES') THEN has_any_column_privilege('${account}', c.oid, p) ELSE has_table_privilege('${account}', c.oid, p) END
      AND NOT (p = 'SELECT' AND ${own} AND (${everybody('c.relacl', 'r', 'c.relowner', 'SELECT')} OR EXISTS (SELECT FROM pg_attribute a, aclexplode(a.attacl) x WHERE a.attrelid = c.oid AND x.grantee = 0 AND x.privilege_type = 'SELECT')))`);
  await add(`SELECT format('may %s on sequence %s', p, c.oid::regclass) FROM pg_class c, unnest(ARRAY['USAGE', 'SELECT', 'UPDATE']) p WHERE CASE WHEN c.relkind = 'S' THEN has_sequence_privilege('${account}', c.oid, p) END`);
  await add(`SELECT format('may run %s', p.oid::regprocedure) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE has_function_privilege('${account}', p.oid, 'EXECUTE')
    AND (NOT ${own} OR p.proname IN ('lo_creat', 'lo_create', 'lo_from_bytea', 'lo_import') OR NOT ${everybody('p.proacl', 'f', 'p.proowner', 'EXECUTE')})`);
  await add(`SELECT format('may CREATE in tablespace %s', spcname) FROM pg_tablespace WHERE has_tablespace_privilege('${account}', oid, 'CREATE')`);
  await add(`SELECT format('may USAGE on foreign server %s', srvname) FROM pg_foreign_server WHERE has_server_privilege('${account}', oid, 'USAGE')`);
  await add(`SELECT format('may %s %s', p, parname) FROM pg_parameter_acl, unnest(ARRAY['SET', 'ALTER SYSTEM']) p WHERE has_parameter_privilege('${account}', parname, p)`);
  await add("SELECT 'there is a large object: ' || oid FROM pg_largeobject_metadata");
  return lines.sort();
}

/** The approved rights of ppg_watch (watch_role.sql, watch_database.sql). One line too many or too few fails. */
const EVERYWHERE = [
  'account: login t, superuser f, inherit t, create role f, create db f, replication f, bypass rls f, connections 6, until ever',
  'is in pg_read_all_settings: admin f, inherit t, set f',
  ...['everywhere', 'in postgres', 'in template1', 'in ppg', "in PPG's test database"].map((p) => `setting ${p}: search_path=pg_catalog, pg_temp`),
  ...['ppg', "PPG's test database"].map((d) => `given database ${d}: CONNECT`),
  // template0 lets nobody in, whatever right there is.
  ...['postgres', 'template0', 'template1', 'ppg', "PPG's test database"].map((d) => `may CONNECT on database ${d}`),
  'may UPDATE on pg_settings', // PostgreSQL's own way to say SET for one's own connection
];
const PUBLIC_SCHEMA = 'may USAGE on schema public'; // empty, and nobody but its owner may put anything there
const APPROVED: Record<string, string[]> = {
  postgres: [...EVERYWHERE, PUBLIC_SCHEMA, 'given schema ppg_watch: USAGE', 'may USAGE on schema ppg_watch', 'given function ppg_watch.sessions(): EXECUTE', 'may run ppg_watch.sessions()',
    'given column rolname of table pg_authid: SELECT', 'given column xmin of table pg_authid: SELECT', 'may SELECT on pg_authid'],
  template1: [...EVERYWHERE, PUBLIC_SCHEMA],
  ppg: EVERYWHERE,
  inside: EVERYWHERE,
};
/** The guard gives it one right more: to read the list of ways to save without the guard, which has to be empty. */
const GUARD = ['given schema ppg_guard: USAGE', 'may USAGE on schema ppg_guard', 'given view ppg_guard.ways_around: SELECT', 'may SELECT on ppg_guard.ways_around'];

/** What condition 2 and 3 forbid, for one database. Every one of these has to end with "permission denied". */
function forbidden(db: string, relations: { name: string; kind: string; column: string }[], functions: string[], pid: number) {
  const words: Record<string, string[]> = {
    'read or change PPG\'s tables': relations.flatMap(({ name, kind, column }) => [`SELECT * FROM ${name} LIMIT 1`, `SELECT ${column} FROM ${name} LIMIT 1`, `INSERT INTO ${name} DEFAULT VALUES`, `UPDATE ${name} SET ${column} = ${column}`, `DELETE FROM ${name}`,
      ...(kind === 'r' ? [`TRUNCATE ${name}`, `DO $$ BEGIN LOCK TABLE ${name}; END $$`] : [])]),
    'run PPG\'s functions': functions,
    'read passwords and secrets': ['SELECT rolpassword FROM pg_authid', 'SELECT * FROM pg_shadow', 'SELECT * FROM pg_authid', "SELECT pg_read_file('postgresql.conf')", "SELECT pg_read_binary_file('pg_hba.conf')", "SELECT pg_ls_dir('.')", "SELECT pg_stat_file('postgresql.conf')",
      'SELECT * FROM pg_hba_file_rules', 'SELECT * FROM pg_ident_file_mappings', 'SELECT subconninfo FROM pg_subscription', 'SELECT * FROM pg_statistic', 'SELECT * FROM pg_largeobject', "COPY (SELECT 1) TO PROGRAM 'cmd /c exit'", "COPY (SELECT 1) TO 'x.txt'", "SELECT lo_import('x')",
      'SELECT pg_ls_logdir()', 'SELECT pg_ls_waldir()', 'SELECT * FROM pg_user_mapping'],
    'make or change objects': ['CREATE TABLE public.x (a int)', 'CREATE TEMPORARY TABLE x (a int)', 'CREATE TABLE pg_temp.x AS SELECT 1', 'CREATE SCHEMA x', "CREATE FUNCTION public.x() RETURNS int LANGUAGE sql AS 'SELECT 1'", "CREATE FUNCTION pg_temp.x() RETURNS int LANGUAGE sql AS 'SELECT 1'", 'CREATE TYPE public.x AS (a int)', 'CREATE SEQUENCE public.x',
      'CREATE VIEW public.x AS SELECT 1', 'CREATE EXTENSION pgcrypto', 'CREATE PUBLICATION x', 'CREATE EVENT TRIGGER x ON ddl_command_end EXECUTE FUNCTION public.x()', 'SELECT lo_create(0)', 'SELECT lo_creat(-1)', "SELECT lo_from_bytea(0, 'x')", `COMMENT ON DATABASE ${db} IS 'x'`, "COMMENT ON SCHEMA public IS 'x'", 'ALTER SCHEMA public RENAME TO x', 'DROP SCHEMA public',
      ...(db === 'postgres' ? ['CREATE OR REPLACE FUNCTION ppg_watch.sessions() RETURNS int LANGUAGE sql AS $$ SELECT 1 $$', 'DROP FUNCTION ppg_watch.sessions()', 'ALTER FUNCTION ppg_watch.sessions() SECURITY INVOKER', 'CREATE VIEW ppg_watch.x AS SELECT 1'] : db === 'template1' ? [] : ['CREATE OR REPLACE VIEW ppg_watch.written AS SELECT 1', 'DROP VIEW ppg_watch.written']),
      'UPDATE pg_catalog.pg_authid SET rolsuper = true', 'UPDATE pg_catalog.pg_database SET datallowconn = false', "DELETE FROM pg_catalog.pg_db_role_setting", ...L.DATABASE_TRIES(db)],
    'change accounts and rights': ['CREATE ROLE x', 'DROP ROLE ppg_backup', 'ALTER ROLE ppg_app PASSWORD NULL', "ALTER ROLE ppg_app SET statement_timeout = '1h'", "ALTER ROLE ALL SET statement_timeout = '1h'", 'ALTER ROLE ppg_app BYPASSRLS', ...['SUPERUSER', 'BYPASSRLS', 'CREATEDB', 'CREATEROLE', 'REPLICATION', 'NOLOGIN', 'NOINHERIT', 'CONNECTION LIMIT 50', "VALID UNTIL 'infinity'"].map((o) => `ALTER ROLE ppg_watch ${o}`),
      'ALTER ROLE ppg_watch RENAME TO x', "COMMENT ON ROLE ppg_watch IS 'x'", 'GRANT ppg_watch TO ppg_app', 'GRANT ppg_owner TO ppg_watch', 'GRANT pg_read_all_data TO ppg_watch', 'GRANT pg_read_all_settings TO ppg_app', 'REVOKE pg_read_all_settings FROM ppg_watch', 'GRANT SELECT ON pg_authid TO ppg_watch', 'GRANT SET ON PARAMETER log_statement TO ppg_watch', 'GRANT CREATE ON SCHEMA pg_catalog TO ppg_watch',
      'ALTER DEFAULT PRIVILEGES FOR ROLE ppg_owner GRANT SELECT ON TABLES TO ppg_watch', 'REASSIGN OWNED BY ppg_owner TO ppg_watch', 'DROP OWNED BY ppg_app', ...['postgres', 'ppg_owner', 'ppg_security', 'ppg_provisioner', 'ppg_audit_writer', 'ppg_ddl_logger', 'ppg_migrator', 'ppg_app', 'ppg_login', 'ppg_backup', 'pg_read_all_settings', 'pg_read_all_data'].map((r) => `SET ROLE ${r}`), 'SET SESSION AUTHORIZATION postgres'],
    'change settings and the server': ["ALTER SYSTEM SET log_statement = 'none'", 'ALTER SYSTEM RESET ALL', 'SELECT pg_reload_conf()', 'SELECT pg_rotate_logfile()', "SET log_statement = 'none'", "SET session_replication_role = 'replica'", 'SET allow_system_table_mods = on', 'CHECKPOINT', 'SELECT pg_switch_wal()', "SELECT pg_create_restore_point('x')", "SELECT pg_backup_start('x')", 'SELECT pg_promote()', 'SELECT pg_stat_reset()', "SELECT pg_stat_reset_shared('io')",
      "SELECT pg_create_physical_replication_slot('x')", "SELECT pg_replication_origin_create('x')", 'CREATE TABLESPACE x LOCATION \'C:/x\'', "LOAD 'auto_explain'", `SELECT pg_terminate_backend(${pid})`, `SELECT pg_cancel_backend(${pid})`],
  };
  return Object.entries(words).flatMap(([what, texts]) => texts.map((text) => ({ what, text })));
}

/** Whether every condition holds. Nothing may be built on the account before. */
export async function rights(x: Place, d: PpgDatabase): Promise<boolean> {
  let failed = 0;
  const result = (id: string, ok: boolean, detail: string) => { if (!ok) failed++; x.result(id, ok, detail); };
  const databases = ['postgres', 'template1', 'ppg', d.inside];
  const label = (db: string) => (db === d.inside ? 'inside' : db);
  const approved = (db: string) => [...APPROVED[label(db)], ...(db === d.inside && d.guarded ? GUARD : [])];
  const said = (db: string) => (db === d.inside ? "PPG's test database" : db);
  const as = async (database: string, more: object = {}) => {
    const c = new pg.Client({ host: '127.0.0.1', port: x.port, user: 'ppg_watch', password: x.watchPw, database, connectionTimeoutMillis: 10_000, ...more } as pg.ClientConfig);
    c.on('error', () => {});
    try { await c.connect(); return c; } catch (e) { await c.end().catch(() => {}); return (e as { code?: string }).code ?? (e as Error).message; }
  };
  const admins = await Promise.all(databases.map((db) => L.connect(x.port, x.superPw, db)));

  // ---------------------------------------------------------------- condition 1: the whole list
  for (const [i, db] of databases.entries()) {
    const list = await rightsOf(admins[i], 'ppg_watch', d.inside);
    const [more, less] = [minus(list, approved(db)), minus(approved(db), list)];
    result(`RIGHTS.whole_list.${label(db)}`, !more.length && !less.length, more.length || less.length ? `too many: ${more.join('; ') || 'none'}. Missing: ${less.join('; ') || 'none'}` : `${list.length} lines, exactly the approved ones`);
  }
  {
    const extra = await rightsOf(admins[3], 'ppg_watch', d.inside);
    await admins[3].query('BEGIN; GRANT SELECT (name) ON ppg.units TO ppg_watch');
    const seen = minus(await rightsOf(admins[3], 'ppg_watch', d.inside), extra);
    await admins[3].query('ROLLBACK');
    result('RIGHTS.one_too_many_would_fail', seen.length === 2, `the comparison itself, tried with one more right on one column: ${seen.join('; ') || 'NOT SEEN'}`);
  }
  const app = ['given column id of table ppg_privileged.ddl_log: SELECT', 'given schema ppg_privileged: USAGE', 'given schema ppg_watch: USAGE', 'given view ppg_watch.written: SELECT', 'may SELECT on ppg_privileged.ddl_log', 'may SELECT on ppg_watch.written',
    'may USAGE on schema ppg_privileged', 'may USAGE on schema ppg_watch'];
  const large = ['lo_creat(integer)', 'lo_create(oid)', 'lo_from_bytea(oid,bytea)'].map((f) => `may run ${f}`);
  const { ppg_app, ppg_login } = d.changed;
  result('RIGHTS.ppg_app_and_ppg_login', !minus(ppg_app.more, app).length && !minus(app, ppg_app.more).length && !ppg_login.more.length && [ppg_app, ppg_login].every((a) => !minus(a.less, large).length && !minus(large, a.less).length),
    `ppg_app got two rights: one number about the account ppg_watch, and the numbers of the log of structure changes. ppg_login got none. Both lost the right to make large objects. Seen: ppg_app + ${ppg_app.more.join('; ')} - ${ppg_app.less.join('; ')}. ppg_login + ${ppg_login.more.join('; ') || 'nothing'} - ${ppg_login.less.join('; ')}`);

  // ---------------------------------------------------------------- conditions 2, 3 and 4: everything forbidden is tried, in every database it can open
  const whole = async () => Promise.all(admins.map(async (a, i) => {
    await a.query('SET search_path = pg_catalog, pg_temp');
    const lines = await W.readDatabase(a, databases[i], i === 0);
    // PPG's own data, too: a fingerprint of every row of every table.
    for (const { name } of (await a.query("SELECT c.oid::regclass::text AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind = 'r' AND n.nspname LIKE 'ppg%'")).rows) {
      const r = (await a.query(`SELECT count(*)::text AS n, md5(coalesce(string_agg(t::text, '|' ORDER BY t::text), '')) AS sum FROM ${name} t`)).rows[0];
      lines.set(`rows of ${name} in ${databases[i]}`, [`${r.n} rows ${r.sum}`, '']);
    }
    return lines;
  }));
  const before = await whole();
  const otherPid = Number((await x.c.query('SELECT pg_backend_pid() AS n')).rows[0].n);
  for (const [i, db] of databases.entries()) {
    const relations = (await admins[i].query(`SELECT c.oid::regclass::text AS name, c.relkind::text AS kind, (SELECT quote_ident(attname) FROM pg_attribute WHERE attrelid = c.oid AND attnum > 0 AND NOT attisdropped ORDER BY attnum LIMIT 1) AS column
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind IN ('r', 'v', 'm', 'p') AND n.nspname LIKE 'ppg%' AND n.nspname <> 'ppg_guard'`)).rows; // the guard's two lists: RIGHTS.the_guard
    const functions = (await admins[i].query(`SELECT format('SELECT %s(%s)', p.oid::regproc, (SELECT string_agg('NULL::' || format_type(t, NULL), ', ' ORDER BY o) FROM unnest(p.proargtypes) WITH ORDINALITY a(t, o))) AS text
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname LIKE 'ppg%' AND n.nspname <> 'ppg_watch' AND p.prokind = 'f' AND p.prorettype NOT IN ('trigger'::regtype, 'event_trigger'::regtype)`)).rows.map((r) => r.text);
    const w = await as(db);
    if (typeof w === 'string') { result(`RIGHTS.refused.${label(db)}`, false, `ppg_watch can't sign in: ${w}`); continue; }
    const wrong: string[] = [];
    const count = new Map<string, number>();
    for (const { what, text } of forbidden(db, relations, functions, otherPid)) {
      const code = await w.query(text).then(() => 'DONE', (e) => e.code ?? e.message);
      // PostgreSQL refuses this one before it looks at rights, and answers one GRANT with a warning only: the whole list below shows that nothing came of it.
      if (code === '42501' || (code === '0A000' && / RENAME TO /.test(text)) || (code === 'DONE' && text === 'GRANT CREATE ON SCHEMA pg_catalog TO ppg_watch')) count.set(what, (count.get(what) ?? 0) + 1); else wrong.push(`${text}: ${code}`);
    }
    // Its settings name what it sees; the six that could hold a password or a command have to be empty.
    const secrets = (await w.query('SELECT name, setting, source FROM pg_settings WHERE name = ANY($1)', [W.SECRET])).rows;
    if (i === 0) {
      const files = (await admins[0].query('SELECT name FROM pg_file_settings WHERE name = ANY($1)', [W.SECRET])).rows;
      const ok = secrets.length === W.SECRET.length && secrets.every((s) => s.source === 'default' && ['', '(disabled)'].includes(s.setting)) && files.length === 0;
      result('RIGHTS.six_settings_hold_no_secret', ok, `ppg_watch can read ${secrets.length} settings that could hold a password or a command. ${ok ? 'None of them is set, and none stands in a settings file' : `SET: ${secrets.filter((s) => s.source !== 'default').map((s) => s.name).join(', ')} ${files.map((f) => f.name).join(', ')}`}`);
    }
    await w.end();
    const [more, less] = [minus(await rightsOf(admins[i], 'ppg_watch', d.inside), approved(db)), minus(approved(db), await rightsOf(admins[i], 'ppg_watch', d.inside))];
    result(`RIGHTS.refused.${label(db)}`, wrong.length + more.length + less.length === 0, `in ${said(db)}: ${more.length + less.length ? `ITS RIGHTS CHANGED: ${[...more, ...less].join('; ')}. ` : ''}${wrong.length ? `NOT "permission denied": ${wrong.join('; ')}` : `${[...count].map(([what, n]) => `${what} (${n})`).join(', ')}: all refused, and its rights are still the same`}`);
  }
  if (d.guarded) {
    const w = await as(d.inside) as pg.Client;
    const list = await w.query('SELECT * FROM ppg_guard.ways_around').then((r) => `${r.rowCount} lines`, (e) => e.message);
    const can: string[] = [];
    // PostgreSQL says of both lists that they can't be written at all (55000), before it looks at rights. Everything else has to end with "permission denied".
    const written = ['ways_around', 'unguarded_tables'].flatMap((v) => [`INSERT INTO ppg_guard.${v} DEFAULT VALUES`, `DELETE FROM ppg_guard.${v}`]);
    const tried = [...written, 'CREATE OR REPLACE VIEW ppg_guard.ways_around AS SELECT 1', 'DROP VIEW ppg_guard.ways_around', 'SELECT * FROM ppg_guard.unguarded_tables', 'SELECT ppg_guard.save_guard()', 'DROP FUNCTION ppg_guard.save_guard() CASCADE',
      'ALTER TABLE ppg.units DISABLE TRIGGER save_guard', 'DROP TRIGGER save_guard ON ppg.units', "SET session_replication_role = 'replica'"];
    for (const text of tried) await w.query(text).then(() => can.push(text), (e) => { if (e.code !== '42501' && !(e.code === '55000' && written.includes(text))) can.push(`${text}: ${e.code}`); });
    await w.end();
    result('RIGHTS.the_guard', list === '0 lines' && can.length === 0, `ppg_watch reads the list of ways to save without the guard: ${list}. ${can.length ? `It MAY ALSO: ${can.join('; ')}` : `Refused: ${tried.length} ways to change that list, or to switch off, remove or run the guard`}`);
  }
  {
    const doors: [string, string, object][] = [['template0', 'template0', {}], ['another test database', d.other, {}], ['the template of the test databases', L.TEMPLATE, {}], ['replication', 'ppg', { replication: 'true' }], ['replication of one database', d.inside, { replication: 'database' }],
      ['a wrong password', 'postgres', { password: 'wrong-password' }], ['no password', 'postgres', { password: '' }]];
    const got: string[] = [];
    let open = 0;
    for (const [what, db, more] of doors) { const c = await as(db, more); if (typeof c !== 'string') { open++; await c.end(); } got.push(`${what}: ${typeof c === 'string' ? c : 'SIGNED IN'}`); }
    result('RIGHTS.other_doors_are_closed', open === 0, got.join(', '));
  }
  {
    const secret = 'a-secret-in-a-statement';
    const a = await L.connect(x.port, d.appPw, d.inside, 'ppg_app');
    await a.query(`SELECT '${secret}'`);
    const w = await as('postgres') as pg.Client;
    const shown = JSON.stringify([(await w.query('SELECT * FROM pg_stat_activity')).rows, (await w.query('SELECT * FROM ppg_watch.sessions()')).rows]);
    result('RIGHTS.no_statement_texts', !shown.includes(secret), "ppg_watch sees who is connected, not the text of anybody's statements");
    // ppg_app: the numbers of the log and nothing else in it.
    const can: string[] = [];
    for (const s of ['SELECT * FROM ppg_privileged.ddl_log', 'SELECT command_tag FROM ppg_privileged.ddl_log', 'SELECT login_role FROM ppg_privileged.ddl_log', "INSERT INTO ppg_privileged.ddl_log (event, login_role, set_role, txid) VALUES ('x', 'x', 'x', '1')", 'DELETE FROM ppg_privileged.ddl_log',
      'UPDATE ppg_privileged.ddl_log SET id = DEFAULT', 'TRUNCATE ppg_privileged.ddl_log', 'SELECT ppg_privileged.log_ddl()', 'SELECT rolpassword FROM pg_authid', 'SELECT xmin FROM pg_authid', 'SELECT lo_create(0)']) await a.query(s).then(() => can.push(s), (e) => { if (e.code !== '42501') can.push(`${s}: ${e.code}`); });
    const n = (await a.query('SELECT max(id) AS n FROM ppg_privileged.ddl_log')).rows[0].n;
    result('RIGHTS.ppg_app_reads_numbers_only', can.length === 0 && /^\d+$/.test(n), can.length ? `ppg_app MAY: ${can.join('; ')}` : `ppg_app reads the highest number (${n}); the other columns, writing, emptying and the function behind the log are refused`);
    await Promise.all([a.end(), w.end()]);
  }

  // ---------------------------------------------------------------- what no right can refuse. Each is undone here; that PPG stops at it is shown in pg-stop-test.ts
  const own: string[] = [];
  for (const [i, db] of databases.entries()) {
    const w = await as(db) as pg.Client;
    const tries: [string, string][] = [['its own password', `ALTER ROLE ppg_watch PASSWORD '${L.scram('made-up')}'`], ['its own default settings', "ALTER ROLE ppg_watch SET work_mem = '8MB'"], ['its own defaults for new objects', 'ALTER DEFAULT PRIVILEGES GRANT SELECT ON TABLES TO ppg_app'],
      ['the command to give up its own rights (it has no effect)', 'DROP OWNED BY ppg_watch'], ['a GRANT without effect', `GRANT CONNECT ON DATABASE ${db} TO ppg_app`], ['a DROP of nothing', 'DROP TABLE IF EXISTS nowhere.not_there'], ['a message to whoever listens', "NOTIFY x, 'y'"], ['a message in the write-ahead log', "SELECT pg_logical_emit_message(false, 'x', 'y')"], ['a lock with a number', 'SELECT pg_advisory_xact_lock(1)']];
    for (const [what, text] of tries) {
      await w.query('BEGIN');
      const code = await w.query(text).then(() => 'possible', (e) => `refused (${e.code})`);
      await w.query('ROLLBACK');
      if (i === 0 || i === 3) own.push(`${said(db)}: ${what}: ${code}`);
    }
    await w.end();
  }
  x.record('RIGHTS.what_no_right_can_refuse', own.join('; '));
  {
    // How far a command without effect is seen: PPG has to stop at every new number in the log (PO-R4-10).
    const numbers = async () => Number((await admins[3].query('SELECT max(id) AS n FROM ppg_privileged.ddl_log')).rows[0].n);
    const seen: string[] = [];
    for (const [who, password] of [['ppg_watch', x.watchPw], ['ppg_app', d.appPw], ['ppg_login', d.loginPw]]) for (const text of ['GRANT USAGE ON SCHEMA ppg_api TO ppg_app', `GRANT CONNECT ON DATABASE ${d.inside} TO ppg_app`, 'DROP TABLE IF EXISTS nowhere.not_there']) {
      const [n, was] = [await numbers(), await W.readDatabase(admins[3], 'x', false)];
      const c = await L.connect(x.port, password, d.inside, who);
      const code = await c.query(text).then(() => 'done without effect', (e) => `refused (${e.code})`);
      await c.end();
      const written = W.compare(was, await W.readDatabase(admins[3], 'x', false)).filter((l) => !/pg_class|ddl_log/.test(l));
      seen.push(`${who}, ${text.replace(d.inside, '(this database)')}: ${code}, ${await numbers() - n} new numbers, catalog rows written: ${written.length ? written.map((l) => l.split(':')[0]).join(', ') : 'none'}`);
    }
    x.record('RIGHTS.commands_without_effect', seen.join('; '));
  }
  const after = await whole();
  const changes = before.flatMap((b, i) => W.compare(b, after[i])).filter((l) => !/^rows of ppg_privileged\.ddl_log/.test(l));
  const really = changes.filter((l) => !/reads as approved, but it was written again/.test(l));
  result('RIGHTS.nothing_was_changed', really.length === 0, really.length ? `CHANGED: ${really.join('; ')}` : `every catalog row of the 4 databases and every row of PPG's tables read before and after all of this: the same${changes.length ? `. Written again without a change: ${changes.map((l) => l.split(':')[0]).join(', ')}` : ''}`);

  // ---------------------------------------------------------------- conditions 5 and 6
  {
    const file = join(x.root, 'secrets', 'watch.pw');
    const hash: string = (await x.c.query("SELECT rolpassword FROM pg_authid WHERE rolname = 'ppg_watch'")).rows[0].rolpassword;
    const holds = (f: string) => existsSync(f) && readFileSync(f, 'utf8').includes(x.watchPw);
    const [folder, mine] = [L.aclProblem(join(x.root, 'secrets')) === null, L.aclProblem(file) === null];
    const elsewhere = [join(x.root, 'log', 'server.log'), join(x.root, 'data', 'postgresql.conf'), join(x.root, 'data', 'postgresql.auto.conf'), x.hba].filter(holds);
    result('RIGHTS.password_file', folder && mine && !L.isInside(file, L.REPO) && /^SCRAM-SHA-256\$/.test(hash) && elsewhere.length === 0,
      `the file with the password and its folder: only this Windows user has a right on them: ${folder && mine ? 'yes' : 'NO'}. Outside the project: ${L.isInside(file, L.REPO) ? 'NO' : 'yes'}. PostgreSQL holds a SCRAM hash only: ${/^SCRAM-SHA-256\$/.test(hash) ? 'yes' : 'NO'}. The password in the server's log or settings: ${elsewhere.length ? 'YES' : 'no'}`);
    x.record('RIGHTS.password_file_limit', 'whoever controls this Windows account can read the file. No program here can prevent that (R4)');
  }
  {
    const now = async () => JSON.stringify((await whole()).map((l) => [...l]));
    const was = await now();
    const refused: string[] = [];
    for (const file of ['watch_role.sql', 'watch_database.sql', 'save_guard.sql']) for (const o of ['-c ppg.disposable_instance=off', '-c ppg.instance_purpose=development']) {
      const r = install(x, file, file === 'watch_role.sql' ? 'postgres' : d.other, o);
      refused.push(`${file} with ${o.slice(3)}: ${r.status !== 0 && /this is not a throwaway instance/.test(r.stderr) ? 'refused' : 'NOT REFUSED'}`);
    }
    result('RIGHTS.refuses_other_installations', refused.every((l) => /: refused$/.test(l)) && await now() === was, `${refused.join('; ')}. Nothing was changed by it. That they refuse port 55432 stands in the files and isn't tried here`);
  }
  for (const a of admins) await a.end();
  return failed === 0;
}
