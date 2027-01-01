import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { appDir } from '../../src/config.ts';
import { openPostgres } from '../../src/postgres.ts';
import { allClear } from '../all-clear.ts';
import { PASSWORD, RWANDA, startTestServer, testDatabase } from '../helpers.ts';
import type { TestServer } from '../helpers.ts';
import { COMMIT, startRelay } from './relay.ts';
import type { Relay } from './relay.ts';

// M2: PPG's second account, ppg_login, has exactly its approved rights (SD2.4, PO-R4-08, PO-R4-09), and PPG says the truth when
// the connection breaks at the moment of saving.

const SIX = ['end_session()', 'login_fail(uuid)', 'login_lookup(text)', 'login_succeed(uuid,integer)', 'purge_expired_sessions()', 'sessions_exist()'].map((f) => `ppg_api.${f}`);

describe('the two accounts of PPG', () => {
  let t: TestServer;
  let relay: Relay;
  const settings = () => JSON.parse(process.env.PPG_TEST_PG!);

  before(async () => {
    relay = await startRelay(settings().port);
    t = await startTestServer({ port: relay.port });
  });
  after(async () => {
    await t?.close();
    await relay?.close();
  });

  it('ppg_login may use its functions and nothing else: compared as a whole', () => {
    const list = (sql: string) => t.db.prepare(sql).all().map((r) => String(r.x));
    const functionsOf = (role: string) => list(`SELECT p.oid::regprocedure::text AS x FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname NOT IN ('pg_catalog', 'information_schema') AND has_function_privilege('${role}', p.oid, 'EXECUTE') ORDER BY 1`);
    assert.deepEqual(functionsOf('ppg_login'), SIX);
    assert.deepEqual(functionsOf('ppg_app').filter((f) => SIX.includes(f)), []);
    assert.deepEqual(list(`SELECT nspname AS x FROM pg_namespace WHERE nspname !~ '^(pg_|information_schema)' AND has_schema_privilege('ppg_login', oid, 'USAGE, CREATE')`), ['ppg_api']);
    // Tables, columns, sequences, other roles, special rights, ownership.
    assert.deepEqual(list(`SELECT c.oid::regclass::text AS x FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname LIKE 'ppg%' AND c.relkind IN ('r', 'v', 'm', 'p', 'f') AND (has_table_privilege('ppg_login', c.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN')
        OR has_any_column_privilege('ppg_login', c.oid, 'SELECT, INSERT, UPDATE, REFERENCES'))`), []);
    assert.deepEqual(list("SELECT c.oid::regclass::text AS x FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname LIKE 'ppg%' AND CASE WHEN c.relkind = 'S' THEN has_sequence_privilege('ppg_login', c.oid, 'USAGE, SELECT, UPDATE') END"), []);
    assert.deepEqual(list("SELECT roleid::regrole::text AS x FROM pg_auth_members WHERE member = 'ppg_login'::regrole OR roleid = 'ppg_login'::regrole"), []);
    assert.deepEqual({ ...t.db.prepare("SELECT rolsuper, rolinherit, rolcreaterole, rolcreatedb, rolreplication, rolbypassrls, rolcanlogin FROM pg_roles WHERE rolname = 'ppg_login'").get() },
      { rolsuper: 0, rolinherit: 0, rolcreaterole: 0, rolcreatedb: 0, rolreplication: 0, rolbypassrls: 0, rolcanlogin: 1 });
    assert.deepEqual(list("SELECT classid::regclass::text AS x FROM pg_shdepend WHERE refclassid = 'pg_authid'::regclass AND refobjid = 'ppg_login'::regrole AND deptype = 'o'"), []);
    assert.deepEqual(list("SELECT unnest(setconfig) AS x FROM pg_db_role_setting WHERE setrole = 'ppg_login'::regrole ORDER BY 1"),
      list("SELECT unnest(setconfig) AS x FROM pg_db_role_setting WHERE setrole = 'ppg_app'::regrole ORDER BY 1"));
  });

  it('ppg_login is really refused: every table, the functions of ppg_app, and other roles', () => {
    const db = testDatabase('ppg_login');
    try {
      // The test connection adds the schema to the first four names.
      for (const sql of ['SELECT * FROM users', 'SELECT * FROM sessions', 'DELETE FROM sessions', 'SELECT * FROM audit_events', 'SELECT * FROM ppg.organizations', 'SELECT * FROM ppg.units', 'SELECT ppg_auth.session_user_id()', 'SELECT * FROM ppg_api.list_organizations_for_admin()', "SELECT ppg_api.record_denial('a.b', 'c')", 'SET ROLE ppg_app', 'SET ROLE ppg_security']) {
        assert.throws(() => db.exec(sql), /permission denied/, sql);
      }
    } finally {
      db.close();
    }
  });

  it('has the approved time limits: a statement of ppg_login that takes too long is ended', () => {
    const db = testDatabase('ppg_login');
    try {
      const shown = ['statement_timeout', 'idle_in_transaction_session_timeout', 'transaction_timeout'].map((s) => Object.values(db.prepare(`SHOW ${s}`).get()!)[0]);
      assert.deepEqual(shown, ['5s', '10s', '15s']);
      assert.throws(() => db.exec('SELECT pg_sleep(6)'), { code: '57014' });
    } finally {
      db.close();
    }
  });

  it('PPG refuses to start with a wrong or a too powerful account, and each password opens one account only', async () => {
    const { port, database, appPassword, loginPassword, superuserPassword } = settings();
    const as = (account: string, password: string) => openPostgres({ port, database, password }, account, allClear);
    await assert.rejects(as('ppg_login', appPassword), { code: '28P01' });
    await assert.rejects(as('ppg_app', loginPassword), { code: '28P01' });
    await assert.rejects(as('postgres', superuserPassword), /must connect as postgres, without special rights/);
  });

  it('while no change window is open, the script for made-up accounts is refused and creates nobody', () => {
    const { port, database, appPassword } = settings();
    const n = t.db.prepare('SELECT count(*) AS n FROM users').get()!.n;
    const env = { ...process.env, PPG_DB_PATH: '', PPG_PG_DATABASE: database, PPG_PG_PORT: String(port), PPG_PG_MIGRATOR_PASSWORD: appPassword };
    const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(appDir, 'scripts', 'seed-dev.ts')], { encoding: 'utf8', env });
    assert.deepEqual([r.status, r.stdout], [1, '']);
    assert.match(r.stderr, /^No users were created: PostgreSQL .* was refused \(28\w+\)\. Is a change window open\?\s*$/);
    assert.equal(t.db.prepare('SELECT count(*) AS n FROM users').get()!.n, n);
  });

  it('nothing of one request stays behind on a connection of ppg_login', async () => {
    const { port, database, loginPassword } = settings();
    const login = await openPostgres({ port, database, password: loginPassword }, 'ppg_login', allClear);
    const token = 'made-up-token'.padEnd(43, 'x');
    try {
      const look = (q: (sql: string) => Promise<any[]>) => q("SELECT session_user::text AS me, coalesce(current_setting('ppg.session_token', true), '') AS token").then(([r]) => r);
      assert.deepEqual(await login.transaction({ token }, look), { me: 'ppg_login', token });
      assert.deepEqual(await login.transaction({ token: '' }, look), { me: 'ppg_login', token: '' });
      await assert.rejects(login.transaction({ token }, (q) => q('SELECT 1/0')), { code: '22012' });
      assert.deepEqual(await login.transaction({ token: '' }, look), { me: 'ppg_login', token: '' });
    } finally {
      await login.close();
    }
  });

  it('T18, T26 (b): no password, token, hash or typed text in the log of PostgreSQL', async () => {
    const token = await t.login('admin@example.test');
    const typed = 'Typed-By-Caller-71';
    const create = () => t.api('POST', '/api/organizations', { token, body: { name: `Org ${typed}`, adminEmail: 'alice@example.test', ...RWANDA } });
    assert.deepEqual([(await create()).status, (await create()).status], [201, 409]); // the second breaks a rule of the database
    await t.api('GET', `/api/organizations/${typed}/units`, { token });
    await t.api('POST', '/api/login', { body: { email: `${typed}@example.test`, password: `Password-${typed}` } });

    const folder = String(t.db.prepare('SHOW data_directory').get()!.data_directory);
    const log = readFileSync(join(folder, '..', 'log', 'server.log'), 'utf8');
    assert.match(log, /duplicate key value/); // the log does say what went wrong
    const { appPassword, loginPassword, superuserPassword } = settings();
    const hash = createHash('sha256').update(token).digest('hex');
    for (const secret of [typed, typed.toLowerCase(), token, hash, 'scrypt$', PASSWORD, appPassword, loginPassword, superuserPassword]) assert.equal(log.includes(secret), false, secret.slice(0, 8));
  });

  it('when the connection breaks while saving, PPG never says "added", whether it was saved or not', async (c) => {
    const admin = await t.login('admin@example.test');
    const alice = await t.login('alice@example.test');
    const { organization } = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Relay Org', adminEmail: 'alice@example.test', ...RWANDA } })).json;
    await t.postgres!.accounts.cleanUp(); // the clean-up after a sign-in must not meet the relay's rules
    const add = (code: string) => t.api('POST', `/api/organizations/${organization.id}/units`, { token: alice, body: { name: `FCP ${code}`, code } });
    const warning = c.mock.method(console, 'error', () => {});
    for (const [how, code] of [['unsent', 'RW9601'], ['unanswered', 'RW9602']] as const) {
      const done = relay.expect({ at: COMMIT, how });
      assert.equal((await add(code)).status, 500);
      await done;
    }
    assert.equal(warning.mock.callCount(), 2);
    for (const call of warning.mock.calls) assert.match(String(call.arguments[0]), /It is not known whether it was saved/);
    assert.deepEqual(t.db.prepare('SELECT code FROM units').all().map((r) => r.code), ['RW9602']); // only the second had arrived
    // PostgreSQL disappears and comes back while PPG runs. PPG needs no restart.
    relay.down();
    assert.equal((await add('RW9603')).status, 500);
    relay.up();
    assert.equal((await add('RW9604')).status, 201);
    assert.deepEqual(t.db.prepare('SELECT code FROM units ORDER BY code').all().map((r) => r.code), ['RW9602', 'RW9604']);
  });
});
