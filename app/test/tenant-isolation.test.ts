import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import * as store from '../src/store.ts';
import { resolveTenantContext } from '../src/tenancy.ts';
import { RWANDA, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// Two synthetic organizations: A (admin Alice) and B (admin Bob).
// Every test checks that one organization cannot read or write the other's records.
describe('tenant isolation between organizations', () => {
  let t: TestServer;
  let admin: string;
  let alice: string;
  let bob: string;
  let orgA: string;
  let orgB: string;
  let unitA: string;
  let unitB: string;

  before(async () => {
    t = await startTestServer();
    admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    bob = await t.login('bob@example.test');
    const a = await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Org A (synthetic)', adminEmail: 'alice@example.test', ...RWANDA } });
    const b = await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Org B (synthetic)', adminEmail: 'bob@example.test', ...RWANDA } });
    orgA = a.json.organization.id;
    orgB = b.json.organization.id;
    unitA = (await t.api('POST', `/api/organizations/${orgA}/units`, { token: alice, body: { name: 'A-only FCP', code: 'RW9021' } })).json.unit.id;
    unitB = (await t.api('POST', `/api/organizations/${orgB}/units`, { token: bob, body: { name: 'B-only FCP', code: 'RW9022' } })).json.unit.id;
  });
  after(async () => {
    await t.close();
  });

  it('lists only the organizations the user belongs to', async () => {
    const forAlice = await t.api('GET', '/api/organizations', { token: alice });
    const forBob = await t.api('GET', '/api/organizations', { token: bob });
    assert.deepEqual(forAlice.json.organizations.map((o: any) => o.id), [orgA]);
    assert.deepEqual(forBob.json.organizations.map((o: any) => o.id), [orgB]);
  });

  it("does not let A's admin list B's FCPs (404, existence not revealed)", async () => {
    const r = await t.api('GET', `/api/organizations/${orgB}/units`, { token: alice });
    assert.equal(r.status, 404);
    assert.doesNotMatch(JSON.stringify(r.json), /B-only/);
  });

  it("returns the same 404 for another organization's id and for an id that does not exist", async () => {
    const other = await t.api('GET', `/api/organizations/${orgB}/units`, { token: alice });
    const missing = await t.api('GET', '/api/organizations/00000000-0000-4000-8000-000000000000/units', { token: alice });
    assert.equal(other.status, 404);
    assert.deepEqual(other.json, missing.json);
  });

  it("does not let A's admin create an FCP inside B", async () => {
    const r = await t.api('POST', `/api/organizations/${orgB}/units`, { token: alice, body: { name: 'Injected FCP' } });
    assert.equal(r.status, 404);
    const bUnits = await t.api('GET', `/api/organizations/${orgB}/units`, { token: bob });
    assert.deepEqual(bUnits.json.units.map((u: any) => u.name), ['B-only FCP']);
  });

  it("does not let A read B's FCP through B's path", async () => {
    const r = await t.api('GET', `/api/organizations/${orgB}/units/${unitB}`, { token: alice });
    assert.equal(r.status, 404);
  });

  it("does not let A read B's FCP by putting B's unit id under A's own path", async () => {
    const r = await t.api('GET', `/api/organizations/${orgA}/units/${unitB}`, { token: alice });
    assert.equal(r.status, 404);
    const own = await t.api('GET', `/api/organizations/${orgA}/units/${unitA}`, { token: alice });
    assert.equal(own.status, 200);
  });

  it('rejects an organizationId smuggled into the request body', async () => {
    const r = await t.api('POST', `/api/organizations/${orgA}/units`, {
      token: alice,
      body: { name: 'Smuggled FCP', organizationId: orgB },
    });
    assert.equal(r.status, 400);
    assert.equal(r.json.error.code, 'unknown_field');
    const bUnits = await t.api('GET', `/api/organizations/${orgB}/units`, { token: bob });
    assert.equal(bUnits.json.units.length, 1);
  });

  it("gives the platform administrator organization provisioning data (id, name, createdAt) with myRole null, not any organization's FCPs", async () => {
    const list = await t.api('GET', '/api/organizations', { token: admin });
    assert.deepEqual(
      list.json.organizations.map((o: any) => [o.id, o.myRole]).sort(),
      [[orgA, null], [orgB, null]].sort(),
    );
    assert.equal((await t.api('GET', `/api/organizations/${orgA}/units`, { token: admin })).status, 404);
    assert.equal((await t.api('POST', `/api/organizations/${orgA}/units`, { token: admin, body: { name: 'Admin FCP' } })).status, 404);
  });

  it('logs every denied cross-organization attempt in the audit trail', () => {
    const denied = t.db
      .prepare("SELECT actor_user_id, organization_id FROM audit_events WHERE action = 'access.denied'")
      .all() as { actor_user_id: string; organization_id: string | null }[];
    assert.ok(denied.some((d) => d.actor_user_id === t.users.alice.id && d.organization_id === orgB));
    assert.ok(denied.some((d) => d.actor_user_id === t.users.admin.id && d.organization_id === orgA));
  });

  it('records the denied actor\'s role in that organization: none for a non-member, platform_admin for the admin', () => {
    const roles = (actor: string, org: string) =>
      (
        t.db
          .prepare("SELECT DISTINCT actor_role FROM audit_events WHERE action = 'access.denied' AND actor_user_id = ? AND organization_id = ?")
          .all(actor, org) as { actor_role: string | null }[]
      ).map((r) => r.actor_role);
    assert.deepEqual(roles(t.users.alice.id, orgB), [null]);
    assert.deepEqual(roles(t.users.admin.id, orgA), ['platform_admin']);
  });

  describe('data-access layer (below the HTTP layer)', () => {
    it("a tenant context for A never returns B's rows", async () => {
      if (t.postgres) {
        return t.postgres.request(alice, orgA, async (data) => {
          assert.ok(await data.enter(orgA));
          assert.deepEqual((await data.listUnits()).map((u) => u.organizationId), [orgA]);
          assert.equal(await data.getUnit(unitB), null);
        });
      }
      const ctxA = resolveTenantContext(t.db, t.users.alice.id, orgA);
      assert.ok(ctxA);
      assert.deepEqual(store.listUnits(t.db, ctxA).map((u) => u.organizationId), [orgA]);
      assert.equal(store.getUnit(t.db, ctxA, unitB), null);
    });

    it('no tenant context is issued to a non-member', async () => {
      if (t.postgres) {
        assert.equal(await t.postgres.request(alice, orgB, (data) => data.enter(orgB)), null);
        assert.equal(await t.postgres.request(admin, orgA, (data) => data.enter(orgA)), null);
        return;
      }
      assert.equal(resolveTenantContext(t.db, t.users.alice.id, orgB), null);
      assert.equal(resolveTenantContext(t.db, t.users.admin.id, orgA), null);
    });

    it('rejects a hand-made tenant context, even one with real ids', async () => {
      if (t.postgres) {
        // PostgreSQL has no such object. The same mistake there: A's request that names B's organization.
        const bs = async () => (await t.api('GET', `/api/organizations/${orgB}/units`, { token: bob })).json;
        const before = await bs();
        assert.ok(before.units.length > 0);
        const listed = await t.postgres.request(alice, orgA, async (data) => {
          await data.enter(orgB);
          return data.listUnits();
        });
        assert.deepEqual(listed, []);
        await assert.rejects(
          t.postgres.request(alice, orgA, async (data) => {
            await data.enter(orgB);
            return data.createUnit({ name: 'Forged', code: 'RW9025' });
          }),
          { status: 404, code: 'not_found' },
        );
        assert.deepEqual(await bs(), before);
        return;
      }
      const forged = { organizationId: orgB, userId: t.users.alice.id, role: 'org_admin' as const };
      assert.throws(() => store.listUnits(t.db, forged), /TenantContext/);
      assert.throws(() => store.createUnit(t.db, forged, { name: 'Forged', code: 'RW9025' }), /TenantContext/);
    });

    it("writes new FCPs into the context's organization only", async () => {
      const input = { name: 'Layer test FCP', code: 'RW9023' };
      const unit = t.postgres
        ? await t.postgres.request(alice, orgA, async (data) => {
            await data.enter(orgA);
            return (await data.createUnit(input)) as store.Unit;
          })
        : store.createUnit(t.db, resolveTenantContext(t.db, t.users.alice.id, orgA)!, input);
      const row = t.db.prepare('SELECT organization_id FROM units WHERE id = ?').get(unit.id) as { organization_id: string };
      assert.equal(row.organization_id, orgA);
    });

    it("never corrects the name of B's FCP with A's context, and records no correction", async () => {
      const state = () => JSON.stringify([
        t.db.prepare('SELECT * FROM units ORDER BY id').all(),
        t.db.prepare('SELECT * FROM audit_events ORDER BY id').all(),
      ]);
      const before = state();
      if (t.postgres) {
        const ofB = (await t.api('GET', `/api/organizations/${orgB}/units/${unitB}`, { token: bob })).json.unit;
        await assert.rejects(
          t.postgres.request(alice, orgA, async (data) => {
            await data.enter(orgA);
            return data.correctUnitName(ofB, 'Changed by A', 'Synthetic reason');
          }),
          { code: 'P0002', message: 'not_found' },
        );
      } else {
        const ctxA = resolveTenantContext(t.db, t.users.alice.id, orgA)!;
        const ofB = store.getUnit(t.db, resolveTenantContext(t.db, t.users.bob.id, orgB)!, unitB)!;
        assert.throws(() => store.correctUnitName(t.db, ctxA, ofB, 'Changed by A', 'Synthetic reason'), /not in this organization/);
      }
      assert.equal(state(), before);
    });
  });
});

// Regression: a signed-in user with no membership in any organization (Bob here)
// must not reach another organization's FCPs through direct API requests.
describe('signed-in user who belongs to zero organizations', () => {
  let t: TestServer;
  let alice: string;
  let bob: string;
  let orgA: string;
  let unitA: string;

  const notFoundBody = { error: { code: 'not_found', message: 'Not found' } };
  const unitCount = () => (t.db.prepare('SELECT COUNT(*) AS n FROM units').get() as { n: number }).n;

  before(async () => {
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    bob = await t.login('bob@example.test');
    orgA = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Org A (synthetic)', adminEmail: 'alice@example.test', ...RWANDA } })).json.organization.id;
    unitA = (await t.api('POST', `/api/organizations/${orgA}/units`, { token: alice, body: { name: 'A-only FCP', code: 'RW9021' } })).json.unit.id;
    const memberships = t.db.prepare('SELECT COUNT(*) AS n FROM memberships WHERE user_id = ?').get(t.users.bob.id) as { n: number };
    assert.equal(memberships.n, 0, 'precondition: Bob belongs to no organization');
  });
  after(async () => {
    await t.close();
  });

  it('sees an empty organization list', async () => {
    const r = await t.api('GET', '/api/organizations', { token: bob });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, { organizations: [] });
  });

  it("cannot list another organization's FCPs (404, nothing exposed)", async () => {
    const r = await t.api('GET', `/api/organizations/${orgA}/units`, { token: bob });
    assert.equal(r.status, 404);
    assert.deepEqual(r.json, notFoundBody);
  });

  it("cannot read another organization's FCP by id (404, nothing exposed)", async () => {
    const r = await t.api('GET', `/api/organizations/${orgA}/units/${unitA}`, { token: bob });
    assert.equal(r.status, 404);
    assert.deepEqual(r.json, notFoundBody);
  });

  it('cannot create an FCP inside another organization (404, no row written)', async () => {
    const before = unitCount();
    const r = await t.api('POST', `/api/organizations/${orgA}/units`, { token: bob, body: { name: 'Injected FCP', code: 'RW9024' } });
    assert.equal(r.status, 404);
    assert.deepEqual(r.json, notFoundBody);
    assert.equal(unitCount(), before);
    const aUnits = await t.api('GET', `/api/organizations/${orgA}/units`, { token: alice });
    assert.deepEqual(aUnits.json.units.map((u: any) => u.name), ['A-only FCP']);
  });

  it('gets the same 404 for a real organization as for one that does not exist', async () => {
    const real = await t.api('GET', `/api/organizations/${orgA}/units`, { token: bob });
    const missing = await t.api('GET', '/api/organizations/00000000-0000-4000-8000-000000000000/units', { token: bob });
    assert.equal(real.status, missing.status);
    assert.deepEqual(real.json, missing.json);
  });

  it('is never issued a tenant context and every denial is audited', async () => {
    const context = t.postgres ? await t.postgres.request(bob, orgA, (data) => data.enter(orgA)) : resolveTenantContext(t.db, t.users.bob.id, orgA);
    assert.equal(context, null);
    const denied = t.db
      .prepare("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'access.denied' AND actor_user_id = ? AND organization_id = ?")
      .get(t.users.bob.id, orgA) as { n: number };
    assert.ok(denied.n >= 3, `expected at least 3 audited denials, got ${denied.n}`);
  });
});
