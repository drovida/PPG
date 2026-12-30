import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { addMembership } from '../src/store.ts';
import { PASSWORD, RWANDA, startTestServer, words } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// Review finding L3: refused actions (403), sign-ins and logouts are audited.
// Synthetic users and passwords only.

type AuditRow = {
  id: number;
  occurred_at: string;
  actor_user_id: string | null;
  actor_role: string | null;
  organization_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: string | null;
};

const rowsAfter = (t: TestServer, lastId: number): AuditRow[] =>
  t.db.prepare('SELECT * FROM audit_events WHERE id > ? ORDER BY id').all(lastId) as AuditRow[];
const lastAuditId = (t: TestServer): number =>
  (t.db.prepare('SELECT COALESCE(MAX(id), 0) AS id FROM audit_events').get() as { id: number }).id;
const sessionCount = (t: TestServer, userId: string): number =>
  (t.db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?').get(userId) as { n: number }).n;

describe('audit of refused actions, sign-ins and logouts', () => {
  let t: TestServer;
  let admin: string;
  let alice: string;
  let carol: string;
  let orgId: string;

  before(async () => {
    t = await startTestServer();
    admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    orgId = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Audit Events Org', adminEmail: 'alice@example.test', ...RWANDA } })).json.organization.id;
    addMembership(t.db, t.users.admin.id, orgId, t.users.carol.id, 'member');
    carol = await t.login('carol@example.test');
  });
  after(async () => {
    await t.close();
  });

  describe('refused actions (403)', () => {
    it('records a member refused from adding an FCP, with role member, and creates nothing', async () => {
      const before = lastAuditId(t);
      const r = await t.api('POST', `/api/organizations/${orgId}/units`, { token: carol, body: { name: 'Member Attempt FCP' } });
      assert.equal(r.status, 403);
      const rows = rowsAfter(t, before);
      assert.equal(rows.length, 1);
      assert.deepEqual(
        { ...rows[0], id: 0, occurred_at: '' },
        {
          id: 0,
          occurred_at: '',
          actor_user_id: t.users.carol.id,
          actor_role: 'member',
          organization_id: orgId,
          action: 'permission.denied',
          target_type: 'unit',
          target_id: null,
          details: JSON.stringify({ operation: 'unit.create' }),
        },
      );
      const units = t.db.prepare("SELECT COUNT(*) AS n FROM units WHERE name = 'Member Attempt FCP'").get() as { n: number };
      assert.equal(units.n, 0);
    });

    it('records an ordinary user refused from creating an organization, with no organization and no role', async () => {
      const before = lastAuditId(t);
      const r = await t.api('POST', '/api/organizations', { token: alice, body: { name: 'Not Allowed Org', adminEmail: 'bob@example.test', ...RWANDA } });
      assert.equal(r.status, 403);
      const rows = rowsAfter(t, before);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].action, 'permission.denied');
      assert.equal(rows[0].actor_user_id, t.users.alice.id);
      assert.equal(rows[0].actor_role, null);
      assert.equal(rows[0].organization_id, null);
      assert.equal(rows[0].target_type, 'organization');
      assert.equal(rows[0].target_id, null);
      assert.deepEqual(JSON.parse(rows[0].details!), { operation: 'organization.create' });
      const orgs = t.db.prepare("SELECT COUNT(*) AS n FROM organizations WHERE name = 'Not Allowed Org'").get() as { n: number };
      assert.equal(orgs.n, 0);
    });

    it('takes the actor role from the database, not from anything the caller sends', async () => {
      const before = lastAuditId(t);
      const r = await t.api('POST', `/api/organizations/${orgId}/units`, {
        token: carol,
        body: { name: 'Role Smuggle FCP' },
        headers: { 'x-role': 'org_admin' },
      });
      assert.equal(r.status, 403);
      assert.equal(rowsAfter(t, before)[0].actor_role, 'member');
    });
  });

  // D-055: a refused access is recorded, but never with raw text typed by the caller.
  describe('refused access to an organization (404)', () => {
    const deniedRow = async (path: string): Promise<AuditRow> => {
      const before = lastAuditId(t);
      const r = await t.api('GET', path, { token: carol });
      assert.equal(r.status, 404);
      assert.deepEqual(r.json, { error: { code: 'not_found', message: 'Not found' } });
      const rows = rowsAfter(t, before);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].action, 'access.denied');
      assert.equal(rows[0].actor_user_id, t.users.carol.id);
      assert.equal(rows[0].target_type, 'organization');
      return rows[0];
    };

    it('records an invalid organization address without any of the typed text', async () => {
      for (const typed of [
        'password=Synthetic-Secret-1',
        'synthetic.person@example.test',
        '%C3%89glise%20secret',
        'x'.repeat(200),
        // A real ID with one extra character is still not an ID.
        `${orgId}x`,
      ]) {
        const row = await deniedRow(`/api/organizations/${typed}/units`);
        assert.equal(row.target_id, null);
        assert.equal(row.organization_id, null);
        // D-102: PostgreSQL also records the operation and a fixed reason, still nothing that was typed.
        assert.deepEqual(JSON.parse(row.details ?? 'null'), words(null, { operation: 'units.list', reason: 'malformed_id' }));
      }
    });

    it('still records the ID when it is valid but no such organization exists', async () => {
      const unknownId = '00000000-0000-4000-8000-000000000000';
      const row = await deniedRow(`/api/organizations/${unknownId}/units`);
      assert.equal(row.target_id, unknownId);
      assert.equal(row.organization_id, words(unknownId, null)); // D-102: no such organization, so none is named
    });

    it('still records the ID of an existing organization the user does not belong to', async () => {
      const other = await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Not Carols Org', adminEmail: 'bob@example.test', ...RWANDA } });
      assert.equal(other.status, 201);
      const row = await deniedRow(`/api/organizations/${other.json.organization.id}/units`);
      assert.equal(row.target_id, other.json.organization.id);
      assert.equal(row.organization_id, other.json.organization.id);
      assert.equal(row.actor_role, null);
    });
  });

  // A member who tries the ID of an FCP outside their organization is refused, and that is recorded.
  describe('refused access to an FCP through an own organization (404)', () => {
    it('records the same for another organization\'s FCP and an unknown ID, and nothing that was typed', async () => {
      const otherOrg = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Other FCP Org', adminEmail: 'bob@example.test', ...RWANDA } })).json.organization.id;
      const bob = await t.login('bob@example.test');
      const foreign = (await t.api('POST', `/api/organizations/${otherOrg}/units`, { token: bob, body: { name: 'Hidden FCP', code: 'RW9001' } })).json.unit;
      const correction = { name: 'Synthetic-Secret-Name', reason: 'Synthetic-Secret-Reason' };
      for (const [unitId, target] of [
        [foreign.id, foreign.id],
        ['00000000-0000-4000-8000-000000000000', '00000000-0000-4000-8000-000000000000'],
        ['password=Synthetic-Secret-1', null],
      ]) {
        for (const [method, token, user, role, body] of [
          ['GET', carol, t.users.carol, 'member', undefined],
          ['GET', alice, t.users.alice, 'org_admin', undefined],
          ['PATCH', alice, t.users.alice, 'org_admin', correction],
        ] as const) {
          const before = lastAuditId(t);
          const r = await t.api(method, `/api/organizations/${orgId}/units/${unitId}`, { token, body });
          assert.deepEqual([r.status, r.json], [404, { error: { code: 'not_found', message: 'Not found' } }]);
          const rows = rowsAfter(t, before);
          assert.equal(rows.length, 1);
          const { id, occurred_at, details, ...event } = rows[0];
          assert.deepEqual(event, {
            actor_user_id: user.id,
            actor_role: role,
            organization_id: orgId,
            action: 'access.denied',
            target_type: 'unit',
            target_id: words(target, null),
          });
          // D-102: PostgreSQL does not keep the ID, and records the operation and a fixed reason.
          const operation = method === 'GET' ? 'units.read' : 'units.correct_name';
          assert.deepEqual(JSON.parse(details ?? 'null'), words(null, { operation, reason: target ? 'not_found' : 'malformed_id' }));
        }
      }
      assert.equal(t.db.prepare('SELECT name FROM units WHERE id = ?').get(foreign.id)!.name, 'Hidden FCP');
    });

    it('records nothing extra when a member opens an FCP of their own organization', async () => {
      const own = (await t.api('POST', `/api/organizations/${orgId}/units`, { token: alice, body: { name: 'Own FCP', code: 'RW9002' } })).json.unit;
      const before = lastAuditId(t);
      assert.equal((await t.api('GET', `/api/organizations/${orgId}/units/${own.id}`, { token: carol })).status, 200);
      assert.deepEqual(rowsAfter(t, before), []);
    });
  });

  describe('sign-in and logout', () => {
    it('records a successful sign-in with the user as actor and target', async () => {
      const before = lastAuditId(t);
      await t.login('bob@example.test');
      const rows = rowsAfter(t, before);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].action, 'auth.login.succeeded');
      assert.equal(rows[0].actor_user_id, t.users.bob.id);
      assert.equal(rows[0].actor_role, null);
      assert.equal(rows[0].organization_id, null);
      assert.equal(rows[0].target_type, 'user');
      assert.equal(rows[0].target_id, t.users.bob.id);
    });

    it("records a platform administrator's sign-in with role platform_admin", async () => {
      const before = lastAuditId(t);
      await t.login('admin@example.test');
      const rows = rowsAfter(t, before);
      assert.equal(rows[0].action, 'auth.login.succeeded');
      assert.equal(rows[0].actor_role, 'platform_admin');
    });

    it('records a wrong password for a known account with only that account id as target', async () => {
      const before = lastAuditId(t);
      const r = await t.api('POST', '/api/login', { body: { email: 'bob@example.test', password: 'wrong-synthetic-password' } });
      assert.equal(r.status, 401);
      const rows = rowsAfter(t, before);
      assert.equal(rows.length, 1);
      assert.deepEqual(
        { ...rows[0], id: 0, occurred_at: '' },
        {
          id: 0,
          occurred_at: '',
          actor_user_id: null,
          actor_role: null,
          organization_id: null,
          action: 'auth.login.failed',
          target_type: 'user',
          target_id: t.users.bob.id,
          details: JSON.stringify({ reason: 'invalid_credentials' }),
        },
      );
    });

    it('records an unknown email with no actor and no target', async () => {
      const before = lastAuditId(t);
      const r = await t.api('POST', '/api/login', { body: { email: 'nobody@example.test', password: 'wrong-synthetic-password' } });
      assert.equal(r.status, 401);
      const rows = rowsAfter(t, before);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].action, 'auth.login.failed');
      assert.equal(rows[0].actor_user_id, null);
      assert.equal(rows[0].actor_role, null);
      assert.equal(rows[0].target_type, null);
      assert.equal(rows[0].target_id, null);
    });

    it('gives the same 401 response for an unknown email and a wrong password', async () => {
      const known = await t.api('POST', '/api/login', { body: { email: 'bob@example.test', password: 'wrong-synthetic-password' } });
      const unknown = await t.api('POST', '/api/login', { body: { email: 'nobody@example.test', password: 'wrong-synthetic-password' } });
      assert.equal(known.status, 401);
      assert.equal(unknown.status, 401);
      assert.deepEqual(known.json, unknown.json);
    });

    it('does not audit a malformed sign-in request that never reaches the password check', async () => {
      const before = lastAuditId(t);
      const r = await t.api('POST', '/api/login', { body: { email: 'not-an-email', password: 'x' } });
      assert.equal(r.status, 400);
      assert.equal(rowsAfter(t, before).length, 0);
    });

    it('records a logout and ends the session', async () => {
      const token = await t.login('bob@example.test');
      const before = lastAuditId(t);
      assert.equal((await t.api('POST', '/api/logout', { token })).status, 204);
      const rows = rowsAfter(t, before);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].action, 'auth.logout');
      assert.equal(rows[0].actor_user_id, t.users.bob.id);
      assert.equal(rows[0].target_id, t.users.bob.id);
      assert.equal((await t.api('GET', '/api/me', { token })).status, 401);
    });
  });

  describe('no credentials in the audit trail', () => {
    it('never stores a submitted email, password, session token or token hash', async () => {
      const before = lastAuditId(t);
      const secretPassword = 'synthetic-Secret-Pass-987';
      const unknownEmail = 'Mystery.Person@Example.Test';
      await t.api('POST', '/api/login', { body: { email: 'BOB@example.test', password: secretPassword } });
      await t.api('POST', '/api/login', { body: { email: unknownEmail, password: secretPassword } });
      const token = await t.login('bob@example.test');
      await t.api('POST', '/api/logout', { token });

      const text = JSON.stringify(rowsAfter(t, before)).toLowerCase();
      assert.ok(text.length > 0);
      for (const forbidden of [
        'bob@example.test',
        unknownEmail.toLowerCase(),
        secretPassword.toLowerCase(),
        PASSWORD.toLowerCase(),
        token.toLowerCase(),
        createHash('sha256').update(token).digest('hex'),
      ]) {
        assert.ok(!text.includes(forbidden), 'audit rows must not contain credentials or submitted emails');
      }
    });
  });

  describe('append-only', () => {
    it('refuses to update or delete the new audit events', () => {
      for (const action of ['permission.denied', 'auth.login.succeeded', 'auth.login.failed', 'auth.logout']) {
        assert.throws(() => t.db.prepare("UPDATE audit_events SET details = 'x' WHERE action = ?").run(action), /append-only/);
        assert.throws(() => t.db.prepare('DELETE FROM audit_events WHERE action = ?').run(action), /append-only/);
      }
    });
  });
});

// A test-only trigger makes chosen audit inserts fail, to show that a failed audit
// write never turns into an allowed action.
describe('fail-closed when the audit write fails', () => {
  let t: TestServer;
  let orgId: string;

  let restoreAudit = () => {};
  const failAuditFor = (action: string) => {
    const repair = t.breakOn('audit_events', 'INSERT', action);
    restoreAudit = () => {
      restoreAudit = () => {};
      repair();
    };
  };

  before(async () => {
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    orgId = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Fail Closed Org', adminEmail: 'alice@example.test', ...RWANDA } })).json.organization.id;
    addMembership(t.db, t.users.admin.id, orgId, t.users.carol.id, 'member');
  });
  after(async () => {
    restoreAudit();
    await t.close();
  });

  it('does not sign in, create a session or return a token when the sign-in audit fails', async () => {
    const sessionsBefore = sessionCount(t, t.users.bob.id);
    failAuditFor('auth.login.succeeded');
    try {
      const r = await t.api('POST', '/api/login', { body: { email: 'bob@example.test', password: PASSWORD } });
      assert.equal(r.status, 500);
      assert.equal(r.json?.token, undefined);
      assert.equal(sessionCount(t, t.users.bob.id), sessionsBefore);
    } finally {
      restoreAudit();
    }
  });

  it('still refuses a failed sign-in with a 500 and no session when its audit fails', async () => {
    const allSessions = () => t.db.prepare('SELECT token_hash FROM sessions ORDER BY token_hash').all();
    const sessionsBefore = allSessions();
    failAuditFor('auth.login.failed');
    try {
      for (const email of ['bob@example.test', 'nobody@example.test']) {
        const r = await t.api('POST', '/api/login', { body: { email, password: 'wrong-synthetic-password' } });
        assert.equal(r.status, 500);
        assert.equal(r.json?.token, undefined);
      }
      // No session row of any kind was created, for any user.
      assert.deepEqual(allSessions(), sessionsBefore);
    } finally {
      restoreAudit();
    }
  });

  it('still refuses the action and creates nothing when the permission.denied audit fails', async () => {
    const carol = await t.login('carol@example.test');
    failAuditFor('permission.denied');
    try {
      const r = await t.api('POST', `/api/organizations/${orgId}/units`, { token: carol, body: { name: 'Fail Closed FCP' } });
      assert.equal(r.status, 500);
      assert.deepEqual(r.json, { error: { code: 'internal_error', message: 'Internal server error' } });
      const units = t.db.prepare("SELECT COUNT(*) AS n FROM units WHERE name = 'Fail Closed FCP'").get() as { n: number };
      assert.equal(units.n, 0);
    } finally {
      restoreAudit();
    }
  });

  it('still ends the session when the logout audit fails', async () => {
    const token = await t.login('bob@example.test');
    const before = lastAuditId(t);
    failAuditFor('auth.logout');
    try {
      const r = await t.api('POST', '/api/logout', { token });
      assert.equal(r.status, 500);
      // D-054: the caller can tell "signed out, but not recorded" from any other failure.
      assert.equal(r.json.error.code, 'logout_audit_failed');
      assert.match(r.json.error.message, /You are signed out, but .* could not be saved/);
    } finally {
      restoreAudit();
    }
    assert.equal((await t.api('GET', '/api/me', { token })).status, 401);
    assert.deepEqual(rowsAfter(t, before), []);
  });

  it('does not say the user is signed out, and records no logout, when the session could not be ended', async () => {
    const token = await t.login('bob@example.test');
    const before = lastAuditId(t);
    const repair = t.breakOn('sessions', 'DELETE');
    // On PostgreSQL the user hears that the session may still be open, and whether that is on record (Decision B, 30 Dec 2026).
    const message = words('Internal server error', 'Your session may still be open on the server until it expires. The failed sign-out was NOT recorded, so please tell your administrator.');
    try {
      const r = await t.api('POST', '/api/logout', { token });
      assert.equal(r.status, 500);
      assert.deepEqual(r.json, { error: { code: 'internal_error', message } });
    } finally {
      repair();
    }
    assert.deepEqual(rowsAfter(t, before), []);
    assert.equal((await t.api('GET', '/api/me', { token })).status, 200);
  });
});
