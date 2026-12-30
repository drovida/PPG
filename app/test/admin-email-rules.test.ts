import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { hashPassword } from '../src/auth.ts';
import * as store from '../src/store.ts';
import { resolveTenantContext } from '../src/tenancy.ts';
import { onPostgres, PASSWORD, RWANDA, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

describe('adminEmail input rules', () => {
  let t: TestServer;
  let admin: string;
  let n = 0;
  const create = (adminEmail: unknown) =>
    t.api('POST', '/api/organizations', { token: admin, body: { name: `Email Rule Org ${++n}`, adminEmail, ...RWANDA } });

  before(async () => {
    t = await startTestServer();
    admin = await t.login('admin@example.test');
  });
  after(async () => {
    await t.close();
  });

  for (const [label, value] of [
    ['a zero-width space (U+200B)', 'bob@example.test​'],
    ['a zero-width space inside the address', 'bob@exam​ple.test'],
    ['a no-break space (U+00A0)', 'bob@example.test x'],
    ['a byte-order mark (U+FEFF)', '﻿bob@example.test'],
    ['a right-to-left mark (U+200F)', 'bob@example.test‏'],
    ['a control character (BEL)', 'bob@example.te\u0007st'],
    ['a non-ASCII look-alike letter (Cyrillic "о")', 'bоb@example.test'],
    ['an accented letter', 'böb@example.test'],
  ] as const) {
    it(`rejects ${label} with a clear message that does not repeat the address`, async () => {
      const r = await create(value);
      assert.equal(r.status, 400);
      assert.equal(r.json.error.code, 'invalid_field');
      assert.match(r.json.error.message, /invisible or unsupported characters/);
      assert.doesNotMatch(JSON.stringify(r.json), /bob|example/i);
    });
  }

  it('does not repeat an unknown address in the "no user" message', async () => {
    const r = await create('bob@example.com');
    assert.equal(r.status, 422);
    assert.equal(r.json.error.code, 'admin_user_not_found');
    assert.doesNotMatch(JSON.stringify(r.json), /bob|example\.com/i);
  });

  it('does not repeat a badly formatted address in the error message', async () => {
    const r = await create('not-an-email');
    assert.equal(r.status, 400);
    assert.doesNotMatch(JSON.stringify(r.json), /not-an-email/);
  });

  it('accepts a normal valid email, ignoring case and surrounding spaces', async () => {
    const r = await create('  Bob@Example.TEST ');
    assert.equal(r.status, 201);
    const bobOrgs = await t.api('GET', '/api/organizations', { token: await t.login('bob@example.test') });
    assert.ok(bobOrgs.json.organizations.some((o: any) => o.id === r.json.organization.id && o.myRole === 'org_admin'));
  });

  it('accepts ordinary punctuation that is valid in addresses (plus, dot, dash, underscore)', async () => {
    store.insertUser(t.db, {
      email: 'first.last+uat_1@sub-domain.example.test',
      displayName: 'Punctuation User (synthetic)',
      passwordHash: 'scrypt$unused',
      isPlatformAdmin: false,
    });
    const r = await create('first.last+uat_1@sub-domain.example.test');
    assert.equal(r.status, 201);
  });

  it('applies the same character rule at login', async () => {
    const r = await t.api('POST', '/api/login', { body: { email: 'alice@example.test​', password: 'x' } });
    assert.equal(r.status, 400);
    assert.match(r.json.error.message, /invisible or unsupported characters/);
  });
});

describe('Security Governance §2: no routine organization access for platform administrators', () => {
  let t: TestServer;
  let admin: string;

  before(async () => {
    t = await startTestServer();
    admin = await t.login('admin@example.test');
  });
  after(async () => {
    await t.close();
  });

  it('refuses to make a platform administrator the organization admin, and creates nothing', async () => {
    const before = t.db.prepare('SELECT count(*) AS n FROM organizations').get() as { n: number };
    const r = await t.api('POST', '/api/organizations', {
      token: admin,
      body: { name: 'Should Not Exist', adminEmail: 'admin@example.test', ...RWANDA },
    });
    assert.equal(r.status, 422);
    assert.equal(r.json.error.code, 'platform_admin_not_allowed');
    assert.doesNotMatch(JSON.stringify(r.json), /admin@example\.test/);
    const after = t.db.prepare('SELECT count(*) AS n FROM organizations').get() as { n: number };
    assert.equal(after.n, before.n);
  });

  it('refuses another platform administrator too, not only the one making the request', async () => {
    store.insertUser(t.db, {
      email: 'ops2@example.test',
      displayName: 'Second Platform Admin (synthetic)',
      passwordHash: 'scrypt$unused',
      isPlatformAdmin: true,
    });
    const r = await t.api('POST', '/api/organizations', {
      token: admin,
      body: { name: 'Also Should Not Exist', adminEmail: 'ops2@example.test', ...RWANDA },
    });
    assert.equal(r.status, 422);
    assert.equal(r.json.error.code, 'platform_admin_not_allowed');
  });

  it('still lets a platform administrator create an organization for an ordinary user', async () => {
    const r = await t.api('POST', '/api/organizations', {
      token: admin,
      body: { name: 'Allowed Org (synthetic)', adminEmail: 'alice@example.test', ...RWANDA },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.organization.myRole, null);
  });

  describe('data-access layer (below the HTTP layer)', () => {
    it('refuses to create an organization with a platform administrator as its admin', async () => {
      if (t.postgres) {
        await assert.rejects(
          t.postgres.request(admin, undefined, async (data) => {
            throw new Error(String(await data.createOrganization('Layer Bypass Org', 'admin@example.test', RWANDA)));
          }),
          /^Error: platform_admin_not_allowed$/,
        );
      } else {
        assert.throws(
          () => store.createOrganization(t.db, t.users.admin.id, 'Layer Bypass Org', t.users.admin.id, RWANDA),
          store.PlatformAdminMembershipError,
        );
      }
      const row = t.db.prepare("SELECT count(*) AS n FROM organizations WHERE name = 'Layer Bypass Org'").get() as { n: number };
      assert.equal(row.n, 0, 'the whole transaction must roll back');
    });

    it('refuses any membership role for a platform administrator', () => {
      const org = store.createOrganization(t.db, t.users.admin.id, 'Membership Rule Org', t.users.bob.id, RWANDA);
      for (const role of ['org_admin', 'member'] as const) {
        if (onPostgres) {
          const insert = t.db.prepare('INSERT INTO memberships (user_id, organization_id, role, created_by) VALUES (?, ?, ?, ?)');
          assert.throws(() => insert.run(t.users.admin.id, org.id, role, t.users.bob.id), /A platform administrator cannot be given routine access/);
        } else {
          assert.throws(() => store.addMembership(t.db, t.users.bob.id, org.id, t.users.admin.id, role), store.PlatformAdminMembershipError);
        }
      }
      const n = t.db
        .prepare('SELECT count(*) AS n FROM memberships WHERE organization_id = ? AND user_id = ?')
        .get(org.id, t.users.admin.id) as { n: number };
      assert.equal(n.n, 0);
    });

    it('denies a member who later becomes a platform administrator, at both layers', async () => {
      const dave = store.insertUser(t.db, {
        email: 'dave@example.test',
        displayName: 'Dave (synthetic)',
        passwordHash: hashPassword(PASSWORD),
        isPlatformAdmin: false,
      });
      const org = store.createOrganization(t.db, t.users.admin.id, 'Promotion Rule Org', dave.id, RWANDA);
      const daveToken = await t.login('dave@example.test');
      const context = async () =>
        t.postgres ? t.postgres.request(daveToken, org.id, (data) => data.enter(org.id)) : resolveTenantContext(t.db, dave.id, org.id);
      assert.ok(await context());
      assert.equal((await t.api('GET', `/api/organizations/${org.id}/units`, { token: daveToken })).status, 200);

      // Simulates a change made outside the API (no endpoint can do this in Feature 01).
      t.db.prepare('UPDATE users SET is_platform_admin = TRUE WHERE id = ?').run(dave.id);

      assert.equal(await context(), null);
      assert.equal((await t.api('GET', `/api/organizations/${org.id}/units`, { token: daveToken })).status, 404);

      // The organization list must not show a role that access would then refuse.
      const listed = (await t.api('GET', '/api/organizations', { token: daveToken })).json.organizations.find(
        (o: any) => o.id === org.id,
      );
      assert.ok(listed, 'a platform administrator still sees the organization name');
      assert.equal(listed.myRole, null);
    });
  });
});
