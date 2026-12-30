import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { RWANDA, startTestServer } from '../helpers.ts';
import type { TestServer } from '../helpers.ts';
import { during } from './relay.ts';

// The session ends, or the role is taken away, while a request of the same person waits for the database (T16.2). The answer must
// be true, and nothing may be saved. The superuser takes the session away here; sign-out.ts does it with a real sign-out.

describe('the session or the role ends in the middle of a request', () => {
  let t: TestServer;
  let A: string;
  let N: string;
  let unit: string;
  before(async () => {
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    const org = async (name: string, format: object) => (await t.api('POST', '/api/organizations', { token: admin, body: { name, adminEmail: 'alice@example.test', ...format } })).json.organization.id;
    [A, N] = [await org('Partner A (synthetic)', RWANDA), await org('Partner N (synthetic)', { country: 'RW', codeFormat: null })];
    unit = (await t.api('POST', `/api/organizations/${A}/units`, { token: await t.login('alice@example.test'), body: { name: 'FCP One', code: 'RW9801' } })).json.unit.id;
  });
  after(async () => {
    await t?.close();
  });
  const saved = () => JSON.stringify(['organizations', 'units', 'memberships', 'audit_events'].map((x) => t.db.prepare(`SELECT * FROM ${x} WHERE ${x === 'audit_events' ? "action NOT LIKE 'auth.%'" : 'true'} ORDER BY 1, 2`).all()));
  const end = (token: string) => t.db.exec(`DELETE FROM sessions WHERE token_hash = '${createHash('sha256').update(token).digest('hex')}'`);

  const REQUESTS: [name: string, person: string, table: string, method: string, path: () => string, body: object][] = [
    ['adding an organization', 'admin@example.test', 'ppg.organizations', 'POST', () => '/api/organizations', { name: 'Never Added Org', adminEmail: 'bob@example.test', ...RWANDA }],
    ['setting country and format', 'admin@example.test', 'ppg.organizations', 'POST', () => `/api/organizations/${N}/country-and-format`, { ...RWANDA, reason: 'Synthetic', confirmName: 'Partner N (synthetic)' }],
    ['adding an FCP', 'alice@example.test', 'ppg.units', 'POST', () => `/api/organizations/${A}/units`, { name: 'Never Added FCP', code: 'RW9802' }],
    ['correcting an FCP name', 'alice@example.test', 'ppg.units', 'PATCH', () => `/api/organizations/${A}/units/${unit}`, { name: 'Never Corrected', reason: 'Synthetic' }],
  ];
  for (const [name, person, table, method, path, body] of REQUESTS) {
    it(`${name}: the answer is "sign in", and nothing is saved`, async (c) => {
      const warning = c.mock.method(console, 'error', () => {});
      const token = await t.login(person);
      const before = saved();
      const r = await during(`LOCK TABLE ${table} IN EXCLUSIVE MODE`, () => t.api(method, path(), { token, body }), () => end(token));
      assert.deepEqual([r.status, r.json.error.code], [401, 'unauthenticated']);
      assert.equal(saved(), before);
      assert.equal(warning.mock.callCount(), 0);
    });
  }

  for (const [name, , table, method, path, body] of REQUESTS.slice(2)) {
    it(`${name} while the role is taken away: the same answer as for a stranger, and nothing is saved`, async (c) => {
      c.mock.method(console, 'error', () => {});
      const token = await t.login('alice@example.test');
      const before = saved();
      const members = `memberships WHERE organization_id = '${A}'`;
      const [{ user_id, created_by }] = t.db.prepare(`SELECT user_id, created_by FROM ${members}`).all();
      const r = await during(`LOCK TABLE ${table} IN EXCLUSIVE MODE`, () => t.api(method, path(), { token, body }), () => t.db.exec(`DELETE FROM ${members}`));
      assert.deepEqual([r.status, r.json.error.code], [404, 'not_found']);
      t.db.prepare("INSERT INTO memberships (user_id, organization_id, role, created_by) VALUES (?, ?, 'org_admin', ?)").run(String(user_id), A, String(created_by));
      const without = (text: string) => text.replaceAll(/"created_at":"[^"]*"/g, '');
      assert.equal(without(saved()), without(before));
    });
  }
});
