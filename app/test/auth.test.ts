import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { PASSWORD, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

describe('authentication', () => {
  let t: TestServer;
  before(async () => {
    t = await startTestServer();
  });
  after(async () => {
    await t.close();
  });

  it('signs in with correct synthetic credentials and returns the user without the password hash', async () => {
    const r = await t.api('POST', '/api/login', { body: { email: 'alice@example.test', password: PASSWORD } });
    assert.equal(r.status, 200);
    assert.match(r.json.token, /^[A-Za-z0-9_-]{40,}$/);
    assert.equal(r.json.user.email, 'alice@example.test');
    assert.equal(r.json.user.passwordHash, undefined);
  });

  it('rejects a wrong password and an unknown email with the same response', async () => {
    const wrong = await t.api('POST', '/api/login', { body: { email: 'alice@example.test', password: 'wrong-password' } });
    const unknown = await t.api('POST', '/api/login', { body: { email: 'nobody@example.test', password: PASSWORD } });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.deepEqual(wrong.json, unknown.json);
  });

  it('requires a session for every organization endpoint', async () => {
    for (const [method, path] of [
      ['GET', '/api/me'],
      ['GET', '/api/organizations'],
      ['POST', '/api/organizations'],
      ['GET', '/api/organizations/00000000-0000-4000-8000-000000000000/units'],
    ]) {
      const r = await t.api(method, path);
      assert.equal(r.status, 401, `${method} ${path}`);
    }
  });

  it('rejects malformed and made-up tokens', async () => {
    assert.equal((await t.api('GET', '/api/me', { headers: { authorization: 'Bearer short' } })).status, 401);
    assert.equal((await t.api('GET', '/api/me', { token: 'x'.repeat(43) })).status, 401);
  });

  it('ends the session on logout', async () => {
    const token = await t.login('bob@example.test');
    assert.equal((await t.api('GET', '/api/me', { token })).status, 200);
    assert.equal((await t.api('POST', '/api/logout', { token })).status, 204);
    assert.equal((await t.api('GET', '/api/me', { token })).status, 401);
  });

});

describe('authentication with a session that has ended', () => {
  it('rejects an expired session', async () => {
    const short = await startTestServer({ sessionTtlMs: 1 });
    try {
      const token = await short.login('alice@example.test');
      await new Promise((r) => setTimeout(r, 10));
      assert.equal((await short.api('GET', '/api/me', { token })).status, 401);
    } finally {
      await short.close();
    }
  });
});
