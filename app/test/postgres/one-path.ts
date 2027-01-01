import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { openPostgres } from '../../src/postgres.ts';
import { allClear } from '../all-clear.ts';
import { PASSWORD, removeTempDir, RWANDA, startTestServer } from '../helpers.ts';
import type { TestServer } from '../helpers.ts';

// M1, criterion B2 (ADR-001 T19b and T20): PPG uses only its two accounts (PO-R4-08) and one path to the
// database, nothing of one request reaches the next, and a fault never looks like "not found".

const src = join(import.meta.dirname, '..', '..', 'src');

describe('the one path from PPG to PostgreSQL', () => {
  let t: TestServer;
  let alice: string;
  let bob: string;
  let A: string;
  let B: string;
  let unitB: string;
  const errors: string[] = [];
  const original = console.error;
  const settings = () => {
    const { port, database, appPassword, loginPassword } = JSON.parse(process.env.PPG_TEST_PG!);
    return { port, database, password: appPassword, loginPassword };
  };

  before(async () => {
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    [alice, bob] = [await t.login('alice@example.test'), await t.login('bob@example.test')];
    const org = async (name: string, adminEmail: string) =>
      (await t.api('POST', '/api/organizations', { token: admin, body: { name, adminEmail, ...RWANDA } })).json.organization.id;
    [A, B] = [await org('Partner A (synthetic)', 'alice@example.test'), await org('Partner B (synthetic)', 'bob@example.test')];
    unitB = (await t.api('POST', `/api/organizations/${B}/units`, { token: bob, body: { name: 'FCP of B', code: 'RW9301' } })).json.unit.id;
    console.error = (...args) => errors.push(args.join(' '));
  });
  after(async () => {
    console.error = original;
    await t?.close();
  });

  it('every connection of the running application is ppg_app, or one of at most two of ppg_login', async () => {
    await Promise.all(Array.from({ length: 12 }, () => t.api('GET', '/api/organizations', { token: alice })));
    const others = t.db.prepare("SELECT usename, application_name FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()").all();
    const count = (usename: string) => others.filter((c) => c.usename === usename && c.application_name === 'ppg').length;
    const [app, login] = [count('ppg_app'), count('ppg_login')];
    assert.ok(app > 0 && app <= 5 && login <= 2, `${app} and ${login}`);
    assert.equal(app + login, others.length);
  });

  it('only pg.ts, of all files the server loads, uses the PostgreSQL driver, and only postgres.ts uses pg.ts', () => {
    const loaded = new Set<string>();
    const drivers: string[] = [];
    const users: string[] = [];
    const visit = (file: string) => {
      if (loaded.has(file)) return;
      loaded.add(file);
      const code = readFileSync(file, 'utf8');
      for (const [, name] of code.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) {
        if (name === './pg.ts') users.push(file);
        if (name.startsWith('.')) visit(resolve(dirname(file), name));
        else if (/^pg\b/.test(name)) drivers.push(file);
      }
    };
    visit(join(src, 'server.ts'));
    assert.ok(loaded.has(join(src, 'organization-data-pg.ts')));
    assert.deepEqual([drivers, users], [[join(src, 'pg.ts')], [join(src, 'postgres.ts')]]);
  });

  it('nothing of one request reaches the next, after a save, a refusal and a fault', async () => {
    const postgres = await openPostgres(settings(), 'ppg_app', allClear);
    const state = (q: (sql: string) => Promise<any[]>) =>
      q(`SELECT (SELECT pid || ' since ' || backend_start FROM pg_stat_activity WHERE pid = pg_backend_pid()) AS pid, coalesce(current_setting('ppg.session_token', true), '') AS token, coalesce(current_setting('ppg.org_id', true), '') AS org,
           coalesce(current_setting('ppg.unit_id', true), '') AS unit, current_setting('transaction_isolation') AS isolation, current_setting('work_mem') AS mem, current_user::text AS me`).then(([r]) => r);
    try {
      const first = await postgres.transaction({ token: '' }, state);
      const clean = { token: '', org: '', unit: '', isolation: 'read committed', mem: first.mem, me: 'ppg_app' };
      const spoil = async (q: (sql: string) => Promise<any[]>) => {
        const during = await state(q);
        assert.deepEqual([during.token, during.org, during.unit], [alice, A, unitB]);
        await q("SET work_mem = '99MB'"); // forbidden for the whole session (ADR-001 §5), so it must not survive
        await q("SELECT set_config('ppg.org_id', ppg_auth.current_org()::text, false)");
        await q("SET SESSION CHARACTERISTICS AS TRANSACTION ISOLATION LEVEL SERIALIZABLE");
      };
      const context = { token: alice, organizationId: A, unitId: unitB };
      const after = async () => {
        const { pid, ...found } = await postgres.transaction({ token: '' }, state);
        assert.deepEqual(found, clean);
        return pid;
      };
      await postgres.transaction(context, spoil);
      assert.equal(await after(), first.pid); // really the same connection, used again
      await assert.rejects(postgres.transaction(context, async (q) => { await spoil(q); throw new Error('refused'); }), /refused/);
      assert.equal(await after(), first.pid);
      await assert.rejects(postgres.transaction(context, async (q) => { await spoil(q); await q('SELECT 1/0'); }), { code: '22012' });
      assert.notEqual(await after(), first.pid); // after a database error the connection is destroyed, never used again (ADR-001 §10)
      // A fault that PPG swallowed by mistake: PostgreSQL saves nothing, and PPG says so.
      await assert.rejects(postgres.transaction(context, async (q) => { await q('SELECT 1/0').catch(() => {}); }), /did not save/);
      assert.equal(JSON.stringify(errors).includes(alice), false);
    } finally {
      await postgres.close();
    }
  });

  it('an unknown organization and one of somebody else get exactly the same answer', async () => {
    const ask = async (org: string) => {
      const r = await t.api('GET', `/api/organizations/${org}/units`, { token: alice });
      return [r.status, JSON.stringify(r.json)];
    };
    const [foreign, unknown] = [await ask(B), await ask('99999999-9999-4999-8999-999999999999')];
    assert.deepEqual(foreign, unknown);
    assert.equal(foreign[0], 404);
    const unit = async (id: string) => {
      const r = await t.api('GET', `/api/organizations/${A}/units/${id}`, { token: alice });
      return [r.status, JSON.stringify(r.json)];
    };
    assert.deepEqual(await unit(unitB), await unit('99999999-9999-4999-8999-999999999999'));
    assert.equal((await unit(unitB))[0], 404);
  });

  it('a missing right in the database is a fault (500), never "not found" or "not allowed"', async () => {
    const list = () => t.api('GET', `/api/organizations/${A}/units`, { token: alice });
    const correct = () => t.api('PATCH', `/api/organizations/${B}/units/${unitB}`, { token: bob, body: { name: 'New name', reason: 'Synthetic reason' } });
    const add = () => t.api('POST', `/api/organizations/${A}/units`, { token: alice, body: { name: 'New FCP', code: 'RW9302' } });
    for (const [take, give, ask] of [
      ['REVOKE USAGE ON SCHEMA ppg FROM ppg_app', 'GRANT USAGE ON SCHEMA ppg TO ppg_app', list],
      ['REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA ppg_api FROM ppg_app', null, correct],
      ['REVOKE INSERT (organization_id, name, code) ON ppg.units FROM ppg_app', 'GRANT INSERT (organization_id, name, code) ON ppg.units TO ppg_app', add],
    ] as [string, string | null, typeof list][]) {
      const functions = t.db.prepare(`SELECT p.oid::regprocedure::text AS f FROM pg_proc p WHERE pronamespace = 'ppg_api'::regnamespace AND has_function_privilege('ppg_app', p.oid, 'EXECUTE')`).all();
      errors.length = 0;
      t.db.exec(take);
      try {
        const r = await ask();
        assert.deepEqual([r.status, r.json.error.code], [500, 'internal_error'], take);
      } finally {
        t.db.exec(give ?? functions.map((x) => `GRANT EXECUTE ON FUNCTION ${x.f} TO ppg_app`).join('; '));
      }
      // The log has the code only, and nothing of the message.
      assert.deepEqual(errors, ['Database error 42501']);
      assert.equal((await list()).status, 200);
    }
  });

  it('refuses every other database before it connects', async () => {
    const { port, password } = settings();
    for (const wrong of [{ port: 55432, database: settings().database }, { port, database: 'ppg' }, { port, database: 'postgres' }, { port, database: 'ppg_test_template' }]) {
      await assert.rejects(openPostgres({ password, ...wrong }, 'ppg_app', allClear), /not a test database of a disposable installation/);
    }
  });

  it('the real server program signs people in and out, serves the pages and records from PostgreSQL, and has them again after a restart', async () => {
    const { port, database, password, loginPassword } = settings();
    const { PPG_TEST_PG: _omit, ...rest } = process.env;
    const folder = mkdtempSync(join(tmpdir(), 'ppg-real-server-'));
    const free = createServer().listen(0, '127.0.0.1');
    await new Promise((done) => free.once('listening', done));
    const { port: web } = free.address() as AddressInfo;
    await new Promise((done) => free.close(done));
    const env = { ...rest, PORT: String(web), PPG_PG_DATABASE: database, PPG_PG_PORT: String(port), PPG_PG_PASSWORD: password, PPG_PG_LOGIN_PASSWORD: loginPassword, PPG_FAILURE_RECORD: join(folder, 'logout-failures.jsonl') };
    const once = async (work: (url: string) => Promise<void>) => {
      const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(import.meta.dirname, '..', 'server-all-clear.ts')], { env });
      const ended = new Promise((done) => server.once('exit', done));
      try {
        let out = '';
        for await (const chunk of server.stdout) if ((out += chunk).includes('Press Ctrl+C')) break;
        assert.ok(out.includes(`PostgreSQL ${database}`));
        await work(`http://127.0.0.1:${web}`);
      } finally {
        server.kill();
        await ended;
      }
    };
    let token = '';
    const ask = async (url: string, method = 'GET', body?: object) => {
      const r = await fetch(url, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
      return [r.status, await r.text()] as const;
    };
    const units = `/api/organizations/${B}/units`;
    let kept = '';
    await once(async (url) => {
      assert.deepEqual([(await ask(url))[0], (await ask(`${url}/app.js`))[0], (await ask(`${url}/api/me`))[0]], [200, 200, 401]);
      const [status, answer] = await ask(`${url}/api/login`, 'POST', { email: 'bob@example.test', password: PASSWORD });
      assert.equal(status, 200);
      token = JSON.parse(answer).token;
      assert.equal((await ask(url + units, 'POST', { name: 'Added by the real program', code: 'RW9303' }))[0], 201);
      kept = (await ask(url + units))[1];
      assert.match(kept, /Added by the real program/);
    });
    await once(async (url) => {
      assert.deepEqual(await ask(url + units), [200, kept]);
      assert.deepEqual([(await ask(`${url}/api/logout`, 'POST'))[0], (await ask(`${url}/api/me`))[0]], [204, 401]);
    });
    await removeTempDir(folder);
  });

  it('the server does not start with two databases, half a setting or a wrong password', () => {
    const { port, database, password, loginPassword } = settings();
    const all = { PPG_PG_DATABASE: database, PPG_PG_PORT: String(port), PPG_PG_PASSWORD: password, PPG_PG_LOGIN_PASSWORD: loginPassword, PPG_FAILURE_RECORD: 'NUL' };
    for (const [env, told] of [
      [{ ...all, PPG_DB_PATH: ':memory:' }, /cannot be used together with PPG_DB_PATH/],
      [{ ...all, PPG_PG_PASSWORD: '' }, /also needs PPG_PG_PORT and PPG_PG_PASSWORD/],
      [{ ...all, PPG_PG_PORT: 'x' }, /also needs PPG_PG_PORT and PPG_PG_PASSWORD/],
      [{ ...all, PPG_PG_PASSWORD: 'wrong-synthetic-password' }, /was refused \(28P01\)/],
      [{ ...all, PPG_PG_LOGIN_PASSWORD: '' }, /PPG_PG_LOGIN_PASSWORD for signing in/],
      [{ ...all, PPG_PG_LOGIN_PASSWORD: password }, /was refused \(28P01\)/], // the password of the other account
      [{ ...all, PPG_PG_DATABASE: 'ppg' }, /was refused \(this is not a test database/],
    ] as const) {
      const { PPG_TEST_PG: _omit, ...rest } = process.env;
      const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(import.meta.dirname, '..', 'server-all-clear.ts')], { env: { ...rest, ...env }, encoding: 'utf8', timeout: 20_000 });
      assert.equal(r.status, 1);
      assert.match(r.stderr, told);
      assert.equal(r.stderr.includes('wrong-synthetic-password') || r.stderr.includes(password) || r.stderr.includes(loginPassword), false);
    }
  });
});
