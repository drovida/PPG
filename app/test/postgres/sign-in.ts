import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { createSession, hashPassword } from '../../src/auth.ts';
import { PASSWORD, startTestServer, testDatabase } from '../helpers.ts';
import type { TestServer } from '../helpers.ts';
import type { Role } from '../pg-test-database.ts';

// M2: signing in and accounts on PostgreSQL, against the functions of migration 0006 (T16.3, T17.1, T17.3, T17.4, T26 (d)).
// Disposable installations and synthetic data only.

const token = () => randomBytes(32).toString('base64url');
const hashOf = (t: string) => createHash('sha256').update(t).digest('hex');

describe('signing in on PostgreSQL', () => {
  let t: TestServer;
  before(async () => {
    t = await startTestServer();
  });
  after(async () => {
    await t?.close();
  });
  const count = (table: string, where = 'true') => (t.db.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${where}`).get() as { n: number }).n;
  const signIn = (email = 'bob@example.test', password = PASSWORD) => t.api('POST', '/api/login', { body: { email, password } });
  /** Calls one function as this account, with this token, in one transaction. Always undone, unless `save`. */
  function call(role: Role, sql: string, options: { token?: string; save?: boolean; isolation?: string; values?: string[] } = {}) {
    const db = testDatabase(role);
    try {
      db.exec(`BEGIN ISOLATION LEVEL ${options.isolation ?? 'READ COMMITTED'}`);
      db.exec(`SELECT set_config('ppg.session_token', '${options.token ?? ''}', true)`);
      const rows = db.prepare(sql).all(...(options.values ?? []));
      db.exec(options.save ? 'COMMIT' : 'ROLLBACK');
      return rows;
    } finally {
      db.close();
    }
  }
  const refused = (role: Role, sql: string, code: string, options?: Parameters<typeof call>[2]) => assert.throws(() => call(role, sql, options), { code }, sql);

  it('finds the account whatever the letter case, and keeps only the hash of the token, for eight hours', async () => {
    const r = await signIn('BOB@Example.Test');
    assert.deepEqual([r.status, r.json.user.email], [200, 'bob@example.test']);
    const row = t.db.prepare('SELECT user_id, extract(epoch FROM expires_at - created_at)::bigint AS seconds FROM sessions WHERE token_hash = ?').get(hashOf(r.json.token));
    assert.deepEqual({ ...row }, { user_id: t.users.bob.id, seconds: 8 * 60 * 60 });
  });

  it('login_succeed refuses a token of another form, a time outside its limits and an unknown person, and leaves nothing', () => {
    const id = t.users.bob.id;
    const before = [count('sessions'), count('audit_events')];
    for (const bad of ['', 'x', 'x'.repeat(42), 'x'.repeat(44), `${'x'.repeat(42)}!`]) refused('ppg_login', `SELECT * FROM ppg_api.login_succeed('${id}', 1000)`, '22023', { token: bad });
    for (const ms of ['0', '-1', '28800001', 'NULL']) refused('ppg_login', `SELECT * FROM ppg_api.login_succeed('${id}', ${ms})`, '22023', { token: token() });
    refused('ppg_login', "SELECT * FROM ppg_api.login_succeed('00000000-0000-4000-8000-000000000000', 1000)", '23503', { token: token() });
    refused('ppg_login', `SELECT * FROM ppg_api.login_succeed('${id}', 1000)`, '55000', { token: token(), isolation: 'REPEATABLE READ' });
    refused('ppg_login', "SELECT ppg_api.login_fail('00000000-0000-4000-8000-000000000000')", 'P0002');
    assert.deepEqual([count('sessions'), count('audit_events')], before);
  });

  it('T16.3: no event without a person, except from the account it belongs to, and never while somebody is signed in', async () => {
    const { json } = await signIn();
    refused('ppg_login', 'SELECT ppg_api.login_fail(NULL)', '42501', { token: json.token });
    // As the owner of the functions, but under a login account that these two events do not belong to.
    const write = (action: string) => `SELECT ppg_audit.write_event('${action}', NULL, NULL, NULL, NULL, NULL)`;
    refused('postgres', write('auth.login.failed'), '42501');
    refused('postgres', write('user.created'), '42501');
    refused('postgres', write('auth.logout'), 'PPG01');
    refused('postgres', write('unit.created'), 'PPG01');
    refused('postgres', write('unit.created'), 'PPG02', { token: json.token });
    refused('postgres', "SELECT ppg_audit.write_failure('auth.logout', NULL, NULL, NULL, NULL)", 'PPG01');
  });

  it('T17.3: the clean-up removes only what has expired, by the clock of the database, at most 1,000 at a time', async () => {
    const add = (n: number, expires: string) =>
      t.db.exec(`INSERT INTO sessions (token_hash, user_id, expires_at) SELECT md5(random()::text) || md5(random()::text), id, ${expires} FROM users, generate_series(1, ${n}) WHERE email IN ('alice@example.test', 'bob@example.test')`);
    const purge = () => call('ppg_login', 'SELECT ppg_api.purge_expired_sessions()::bigint AS n', { save: true })[0].n;
    await t.postgres!.accounts!.cleanUp(); // nothing expired is left from the tests before, and no clean-up is still running
    const valid = count('sessions');
    add(1, "statement_timestamp() + interval '1 hour'");
    add(1, 'statement_timestamp()'); // exactly at the limit when it is added, so past it now
    add(1, "statement_timestamp() - interval '1 millisecond'");
    assert.equal(purge(), 4);
    assert.equal(count('sessions'), valid + 2);
    add(1100, "statement_timestamp() - interval '1 day'");
    assert.deepEqual([purge(), purge(), purge(), purge()], [1000, 1000, 200, 0]);
    assert.equal(count('sessions'), valid + 2);
    // While another clean-up is going on, this one does nothing and does not wait.
    add(1, "statement_timestamp() - interval '1 day'");
    t.db.exec('BEGIN; SELECT pg_advisory_xact_lock(7300120)');
    assert.equal(purge(), 0);
    t.db.exec('ROLLBACK');
    assert.equal(purge(), 2);
  });

  it('T17.3: twenty people sign in at once, each followed by a clean-up, and all twenty stay signed in', async () => {
    const answers = await Promise.all(Array.from({ length: 20 }, (_, i) => signIn(['alice', 'bob', 'carol', 'admin'][i % 4] + '@example.test')));
    assert.deepEqual(new Set(answers.map((r) => r.status)), new Set([200]));
    for (const r of answers) assert.equal((await t.api('GET', '/api/me', { token: r.json.token })).status, 200);
  });

  it('T17.3: a clean-up that fails changes nothing for the person who signed in', async (c) => {
    await t.postgres!.accounts!.cleanUp(); // those of the tests before are over
    const warning = c.mock.method(console, 'error', () => {});
    createSession(t.db, t.users.bob.id, -1000); // something to remove
    const repair = t.breakOn('sessions', 'DELETE');
    try {
      const r = await signIn();
      assert.equal(r.status, 200);
      assert.equal((await t.api('GET', '/api/me', { token: r.json.token })).status, 200);
      for (let i = 0; i < 100 && !warning.mock.callCount(); i++) await new Promise((done) => setTimeout(done, 20));
    } finally {
      repair();
    }
    assert.deepEqual(warning.mock.calls.map((call) => call.arguments), [['Expired sessions were not removed: P0001']]);
  });

  it('T26 (d): other requests keep their answers while passwords are checked', async () => {
    const { json } = await signIn();
    let going = true;
    const many = Promise.all(Array.from({ length: 24 }, () => signIn('alice@example.test', 'wrong-synthetic-password'))).finally(() => { going = false; });
    const waits: number[] = [];
    while (going) {
      const begun = performance.now();
      assert.equal((await t.api('GET', '/api/me', { token: json.token })).status, 200);
      waits.push(performance.now() - begun);
    }
    assert.deepEqual(new Set((await many).map((r) => r.status)), new Set([401]));
    assert.ok(waits.length >= 5 && Math.max(...waits) < 2_000, `${waits.length} answers, the slowest after ${Math.round(Math.max(...waits))} ms`);
  });

  it('T17.1, T17.4: create_user takes only an address at example.test and a real hash, and never changes an existing person', () => {
    const create = "SELECT ppg_admin.create_user(?, 'Synthetic', ?, false) AS id"; // the hash as a value, as seed-dev.ts does: values are never logged
    const hash = hashPassword('synthetic');
    // The change window gives ppg_migrator the right to call it. Here the superuser stands in for the window, and nothing is saved.
    const all = () => JSON.stringify(t.db.prepare('SELECT * FROM users ORDER BY email').all());
    const before = all();
    for (const email of ['new@example.com', 'new@example.test.example.com', 'new@example.test ', ' new@example.test', 'new@example.test@example.com', 'a b@example.test', '@example.test', 'new@sub.example.test', '']) refused('postgres', create, '22023', { values: [email, hash] });
    for (const bad of ['synthetic-password', '', hash.slice(0, 40), `${hash}$x`, `x${hash}`]) refused('postgres', create, '22023', { values: ['new@example.test', bad] });
    assert.deepEqual(call('postgres', create, { values: ['BOB@example.test', hash] }).map((r) => r.id), [null]);
    for (const role of ['ppg_app', 'ppg_login'] as const) assert.throws(() => call(role, create, { values: ['new@example.test', hash] }), /permission denied/);
    assert.equal(all(), before);
  });
});
