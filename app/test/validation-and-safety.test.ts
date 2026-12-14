import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { RWANDA, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

describe('input validation, error handling and safety', () => {
  let t: TestServer;
  let admin: string;
  let alice: string;
  let orgId: string;

  before(async () => {
    t = await startTestServer();
    admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    orgId = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Validation Org (synthetic)', adminEmail: 'alice@example.test', ...RWANDA } })).json.organization.id;
  });
  after(async () => {
    await t.close();
  });

  const unitsPath = () => `/api/organizations/${orgId}/units`;

  for (const [label, body] of [
    ['missing name', { code: 'RW9031' }],
    ['name too short', { name: 'A', code: 'RW9031' }],
    ['name too long', { name: 'x'.repeat(201), code: 'RW9031' }],
    ['name not text', { name: 42, code: 'RW9031' }],
    ['control characters in name', { name: 'Bad\u0007Name', code: 'RW9031' }],
    ['invalid code', { name: 'Valid Name', code: 'has spaces' }],
    ['unknown field', { name: 'Valid Name', extra: true }],
  ] as const) {
    it(`rejects ${label} with 400`, async () => {
      const r = await t.api('POST', unitsPath(), { token: alice, body });
      assert.equal(r.status, 400);
      assert.equal(typeof r.json.error.message, 'string');
    });
  }

  it('rejects invalid JSON with 400', async () => {
    const r = await t.api('POST', unitsPath(), { token: alice, rawBody: '{"name": ' });
    assert.equal(r.status, 400);
    assert.equal(r.json.error.code, 'invalid_json');
  });

  it('rejects a JSON array body with 400', async () => {
    const r = await t.api('POST', unitsPath(), { token: alice, rawBody: '[]' });
    assert.equal(r.status, 400);
  });

  it('rejects a non-JSON content type with 415', async () => {
    const r = await t.api('POST', unitsPath(), { token: alice, rawBody: 'name=x', headers: { 'content-type': 'application/x-www-form-urlencoded' } });
    assert.equal(r.status, 415);
  });

  it('rejects an oversized body with 413', async () => {
    const r = await t.api('POST', unitsPath(), { token: alice, body: { name: 'x'.repeat(20_000) } });
    assert.equal(r.status, 413);
  });

  it('rejects a malformed organization id with 404', async () => {
    assert.equal((await t.api('GET', '/api/organizations/not-a-uuid/units', { token: alice })).status, 404);
    assert.equal((await t.api('GET', `/api/organizations/${orgId}/units/not-a-uuid`, { token: alice })).status, 404);
  });

  it('rejects unsupported methods with 405', async () => {
    assert.equal((await t.api('DELETE', unitsPath(), { token: alice })).status, 405);
    assert.equal((await t.api('PUT', '/api/organizations', { token: admin })).status, 405);
  });

  it('returns 404 for unknown routes', async () => {
    assert.equal((await t.api('GET', '/api/unknown', { token: alice })).status, 404);
    assert.equal((await t.api('GET', '/secret.txt')).status, 404);
    assert.equal((await t.api('GET', '/../package.json')).status, 404);
  });

  it('sends security headers and no-store on API responses', async () => {
    const r = await t.api('GET', '/api/organizations', { token: alice });
    assert.match(r.headers.get('content-security-policy') ?? '', /script-src 'self'/);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('cache-control'), 'no-store');
  });

  it('serves the web page', async () => {
    const res = await fetch(t.baseUrl + '/');
    assert.equal(res.status, 200);
    assert.match(await res.text(), /Organizations &amp; FCPs/);
  });

  it('keeps the audit trail append-only at the database level', () => {
    assert.throws(() => t.db.exec('UPDATE audit_events SET action = \'tampered\''), /append-only/);
    assert.throws(() => t.db.exec('DELETE FROM audit_events'), /append-only/);
  });

  it('stores passwords hashed and session tokens hashed, never in plain text', async () => {
    const token = await t.login('bob@example.test');
    const user = t.db.prepare("SELECT password_hash FROM users WHERE email = 'bob@example.test'").get() as { password_hash: string };
    assert.match(user.password_hash, /^scrypt\$/);
    const stored = t.db.prepare('SELECT token_hash FROM sessions').all() as { token_hash: string }[];
    assert.ok(stored.every((s) => s.token_hash !== token));
  });
});
