import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { RWANDA, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// Text that is not valid UTF-8 must be refused. Decoding it anyway would silently replace
// the damaged letters with U+FFFD and store a wrong name for good. Synthetic names only.
describe('text encoding of requests', () => {
  let t: TestServer;
  let admin: string;
  let alice: string;
  let orgId: string;

  before(async () => {
    t = await startTestServer();
    admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    orgId = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Encoding Org', adminEmail: 'alice@example.test', ...RWANDA } })).json.organization.id;
  });
  after(async () => {
    await t.close();
  });

  const state = () =>
    ['organizations', 'units', 'memberships', 'audit_events', 'sessions'].map(
      (table) => (t.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n,
    );
  const post = async (path: string, token: string | null, body: Buffer) => {
    const res = await fetch(t.baseUrl + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: new Uint8Array(body),
    });
    return { status: res.status, json: (await res.json()) as any };
  };
  /** Puts raw bytes inside a JSON text. */
  const withBytes = (start: string, bytes: number[], end: string) => Buffer.concat([Buffer.from(start), Buffer.from(bytes), Buffer.from(end)]);

  for (const [label, bytes] of [
    ['a Latin-1 é', [0xe9]],
    ['a cut-off UTF-8 letter', [0xc3]],
    ['a stray continuation byte', [0xa9]],
    ['an overlong form', [0xc0, 0xaf]],
    ['an encoded surrogate', [0xed, 0xa0, 0x80]],
  ] as [string, number[]][]) {
    it(`refuses names that contain ${label}, and saves nothing`, async () => {
      const before = state();
      for (const r of [
        await post('/api/organizations', admin, withBytes('{"name":"Paroisse B', bytes, 'nie","adminEmail":"alice@example.test","country":"RW"}')),
        await post(`/api/organizations/${orgId}/units`, alice, withBytes('{"name":"FCP B', bytes, 'nie","code":"RW9033"}')),
      ]) {
        assert.equal(r.status, 400);
        assert.deepEqual(r.json, { error: { code: 'invalid_encoding', message: 'Request body is not valid UTF-8 text' } });
      }
      assert.deepEqual(state(), before);
    });
  }

  it('refuses a sign-in request that is not valid UTF-8', async () => {
    const before = state();
    const r = await post('/api/login', null, withBytes('{"email":"alice@example.test","password":"x', [0xff], '"}'));
    assert.equal(r.status, 400);
    assert.equal(r.json.error.code, 'invalid_encoding');
    assert.deepEqual(state(), before);
  });

  it('refuses a name that was already damaged before it was sent', async () => {
    const before = state();
    const org = await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Paroisse B\uFFFDnie', adminEmail: 'alice@example.test', ...RWANDA } });
    const unit = await t.api('POST', `/api/organizations/${orgId}/units`, { token: alice, body: { name: 'FCP B\uFFFDnie', code: 'RW9033' } });
    for (const r of [org, unit]) {
      assert.equal(r.status, 400);
      assert.equal(r.json.error.code, 'invalid_field');
    }
    assert.deepEqual(state(), before);
  });

  it('still accepts correctly encoded letters from any language, sent directly or escaped', async () => {
    const direct = await post('/api/organizations', admin, Buffer.from('{"name":"Paroisse Bénie – Ishuri ry’Abana 教会","adminEmail":"alice@example.test","country":"RW","codeFormat":null}'));
    assert.equal(direct.status, 201);
    assert.equal(direct.json.organization.name, 'Paroisse Bénie – Ishuri ry’Abana 教会');
    const escaped = await post(`/api/organizations/${orgId}/units`, alice, Buffer.from('{"name":"FCP B\\u00e9nie","code":"RW9033"}'));
    assert.equal(escaped.status, 201);
    assert.equal(escaped.json.unit.name, 'FCP Bénie');
  });
});
