import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { RWANDA, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

describe('organizations and FCPs / branches', () => {
  let t: TestServer;
  let adminToken: string;
  let aliceToken: string;
  let orgId: string;

  before(async () => {
    t = await startTestServer();
    adminToken = await t.login('admin@example.test');
    aliceToken = await t.login('alice@example.test');
  });
  after(async () => {
    await t.close();
  });

  it('lets a platform administrator create an organization with an organization admin', async () => {
    const r = await t.api('POST', '/api/organizations', {
      token: adminToken,
      body: { name: '  Synthetic Org One  ', adminEmail: 'ALICE@example.test', ...RWANDA },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.organization.name, 'Synthetic Org One');
    orgId = r.json.organization.id;
  });

  it('does not let an ordinary user create an organization', async () => {
    const r = await t.api('POST', '/api/organizations', {
      token: aliceToken,
      body: { name: 'Not Allowed Org', adminEmail: 'alice@example.test', ...RWANDA },
    });
    assert.equal(r.status, 403);
  });

  it('rejects a duplicate organization name (case-insensitive)', async () => {
    const r = await t.api('POST', '/api/organizations', {
      token: adminToken,
      body: { name: 'synthetic org one', adminEmail: 'bob@example.test', ...RWANDA },
    });
    assert.equal(r.status, 409);
  });

  it('rejects an unknown admin email', async () => {
    const r = await t.api('POST', '/api/organizations', {
      token: adminToken,
      body: { name: 'Synthetic Org Two', adminEmail: 'nobody@example.test', ...RWANDA },
    });
    assert.equal(r.status, 422);
  });

  it('shows the organization to its admin with the org_admin role', async () => {
    const r = await t.api('GET', '/api/organizations', { token: aliceToken });
    assert.equal(r.status, 200);
    assert.deepEqual(
      r.json.organizations.map((o: any) => [o.id, o.myRole]),
      [[orgId, 'org_admin']],
    );
  });

  it('lets the organization admin create and view FCPs / branches', async () => {
    const a = await t.api('POST', `/api/organizations/${orgId}/units`, {
      token: aliceToken,
      body: { name: 'Synthetic FCP North', code: 'RW9011' },
    });
    const b = await t.api('POST', `/api/organizations/${orgId}/units`, {
      token: aliceToken,
      body: { name: 'Synthetic Branch East', code: 'RW9012' },
    });
    assert.equal(a.status, 201);
    assert.equal(b.status, 201);
    assert.equal(a.json.unit.organizationId, orgId);
    assert.equal(b.json.unit.code, 'RW9012');

    const list = await t.api('GET', `/api/organizations/${orgId}/units`, { token: aliceToken });
    assert.equal(list.status, 200);
    assert.deepEqual(
      list.json.units.map((u: any) => u.name),
      ['Synthetic Branch East', 'Synthetic FCP North'],
    );

    const one = await t.api('GET', `/api/organizations/${orgId}/units/${a.json.unit.id}`, { token: aliceToken });
    assert.equal(one.status, 200);
    assert.equal(one.json.unit.code, 'RW9011');
  });

  it('rejects a duplicate FCP name or code within the same organization', async () => {
    const sameName = await t.api('POST', `/api/organizations/${orgId}/units`, {
      token: aliceToken,
      body: { name: 'SYNTHETIC FCP NORTH', code: 'RW9013' },
    });
    const sameCode = await t.api('POST', `/api/organizations/${orgId}/units`, {
      token: aliceToken,
      body: { name: 'Another Name', code: 'RW9011' },
    });
    assert.equal(sameName.status, 409);
    assert.equal(sameCode.status, 409);
  });

  it('lets an ordinary member view FCPs but not create them', async () => {
    const { addMembership } = await import('../src/store.ts');
    addMembership(t.db, t.users.admin.id, orgId, t.users.carol.id, 'member');
    const carolToken = await t.login('carol@example.test');

    const list = await t.api('GET', `/api/organizations/${orgId}/units`, { token: carolToken });
    assert.equal(list.status, 200);
    assert.equal(list.json.units.length, 2);

    const create = await t.api('POST', `/api/organizations/${orgId}/units`, {
      token: carolToken,
      body: { name: 'Member Attempt' },
    });
    assert.equal(create.status, 403);
  });

  it('records audit events for organization, membership and FCP creation', () => {
    const actions = (
      t.db.prepare('SELECT action FROM audit_events WHERE organization_id = ? ORDER BY id').all(orgId) as {
        action: string;
      }[]
    ).map((r) => r.action);
    assert.deepEqual(actions, [
      'membership.granted',
      'organization.created',
      'unit.created',
      'unit.created',
      'membership.granted',
      'permission.denied',
    ]);
  });

  it("records each actor's role at the time of the event (BR-AUD-02)", () => {
    const rows = t.db
      .prepare('SELECT action, actor_user_id, actor_role FROM audit_events WHERE organization_id = ? ORDER BY id')
      .all(orgId) as { action: string; actor_user_id: string; actor_role: string | null }[];
    assert.deepEqual(
      rows.map((r) => [r.action, r.actor_user_id, r.actor_role]),
      [
        ['membership.granted', t.users.admin.id, 'platform_admin'],
        ['organization.created', t.users.admin.id, 'platform_admin'],
        ['unit.created', t.users.alice.id, 'org_admin'],
        ['unit.created', t.users.alice.id, 'org_admin'],
        ['membership.granted', t.users.admin.id, 'platform_admin'],
        ['permission.denied', t.users.carol.id, 'member'],
      ],
    );
  });
});
