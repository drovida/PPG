import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { addMembership } from '../src/store.ts';
import { openSignedInPage } from './browser-page.ts';
import { RWANDA, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// D-066: an organization admin can correct an FCP's name, and nothing else about the FCP.
// Every correction is a new audit event with the old name, the new name and the reason.
// Synthetic data only.

const REASON = 'Typing mistake';

/** Alice administers "Name Org A" (Carol is a member), Bob administers "Name Org B". */
async function prepare() {
  const t = await startTestServer();
  const token = {
    admin: await t.login('admin@example.test'),
    alice: await t.login('alice@example.test'),
    bob: await t.login('bob@example.test'),
    carol: await t.login('carol@example.test'),
  };
  const org = async (name: string, adminEmail: string): Promise<string> =>
    (await t.api('POST', '/api/organizations', { token: token.admin, body: { name, adminEmail, ...RWANDA } })).json.organization.id;
  const orgA = await org('Name Org A', 'alice@example.test');
  const orgB = await org('Name Org B', 'bob@example.test');
  addMembership(t.db, t.users.admin.id, orgA, t.users.carol.id, 'member');
  const unit = async (orgId: string, tok: string, name: string, code: string) => {
    const r = await t.api('POST', `/api/organizations/${orgId}/units`, { token: tok, body: { name, code } });
    assert.equal(r.status, 201);
    return r.json.unit;
  };
  const beta = await unit(orgA, token.alice, 'est FCP Beta', 'RW9002');
  await unit(orgA, token.alice, 'Test FCP Alpha', 'RW9001');
  const other = await unit(orgB, token.bob, 'FCP of B', 'RW9101');
  return { t, token, orgA, orgB, beta, other };
}

describe('correcting an FCP name', () => {
  let s: Awaited<ReturnType<typeof prepare>>;
  beforeEach(async () => {
    s = await prepare();
  });
  afterEach(async () => {
    await s.t.close();
  });

  const path = (org = s.orgA, unit = s.beta.id) => `/api/organizations/${org}/units/${unit}`;
  const correct = (token: string | undefined, body: unknown, at = path()) => s.t.api('PATCH', at, { token, body });
  const units = () => s.t.db.prepare('SELECT * FROM units ORDER BY id').all().map((r) => ({ ...r }) as Record<string, string>);
  const audit = () => s.t.db.prepare('SELECT * FROM audit_events ORDER BY id').all().map((r) => ({ ...r }) as Record<string, string>);

  it('changes only the name, and records who, when, the old and new name and the reason', async () => {
    const before = units();
    const rows = audit();
    const started = new Date().toISOString();
    const r = await correct(s.token.alice, { name: 'Test FCP Beta', reason: REASON });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.unit, { ...s.beta, name: 'Test FCP Beta' });
    assert.deepEqual(units(), before.map((u) => (u.id === s.beta.id ? { ...u, name: 'Test FCP Beta' } : u)));

    const added = audit().slice(rows.length);
    assert.equal(added.length, 1);
    const { occurred_at, details, id, ...event } = added[0];
    assert.deepEqual(event, {
      actor_user_id: s.t.users.alice.id,
      actor_role: 'org_admin',
      organization_id: s.orgA,
      action: 'unit.name_corrected',
      target_type: 'unit',
      target_id: s.beta.id,
    });
    assert.ok(occurred_at >= started && occurred_at <= new Date().toISOString());
    assert.deepEqual(JSON.parse(details), { from: 'est FCP Beta', to: 'Test FCP Beta', reason: REASON });
    // The history is kept: the event of its creation still shows the first name.
    assert.deepEqual(audit().slice(0, rows.length), rows);
  });

  it('allows a correction of letter case only, and a name used in another organization', async () => {
    assert.equal((await correct(s.token.alice, { name: 'EST FCP BETA', reason: REASON })).status, 200);
    assert.equal((await correct(s.token.alice, { name: 'FCP of B', reason: REASON })).status, 200);
  });

  for (const [label, body, status] of [
    ['a new code', { name: 'Test FCP Beta', reason: REASON, code: 'RW9777' }, 400],
    ['the same code again', { name: 'Test FCP Beta', reason: REASON, code: 'RW9002' }, 400],
    ['another organization', { name: 'Test FCP Beta', reason: REASON, organizationId: 'x' }, 400],
    ['a new creation date', { name: 'Test FCP Beta', reason: REASON, createdAt: 'x' }, 400],
    ['no name', { reason: REASON }, 400],
    ['an unreadable name', { name: 'Test​Beta', reason: REASON }, 400],
    ['no reason', { name: 'Test FCP Beta' }, 400],
    ['a blank reason', { name: 'Test FCP Beta', reason: '  ' }, 400],
    ['the name it already has', { name: 'est  FCP Beta ', reason: REASON }, 400],
    ['the name of another FCP of the organization', { name: 'TEST FCP ALPHA', reason: REASON }, 409],
  ] as const) {
    it(`refuses ${label}, and changes and records nothing`, async () => {
      const before = [units(), audit()];
      assert.equal((await correct(s.token.alice, body)).status, status);
      assert.deepEqual([units(), audit()], before);
    });
  }

  it('refuses an ordinary member, and records the refusal without the typed text', async () => {
    const before = units();
    const r = await correct(s.token.carol, { name: 'Member Was Here', reason: REASON });
    assert.equal(r.status, 403);
    assert.deepEqual(units(), before);
    const last = audit().at(-1)!;
    assert.equal(last.action, 'permission.denied');
    assert.equal(last.actor_user_id, s.t.users.carol.id);
    assert.equal(last.actor_role, 'member');
    assert.deepEqual(JSON.parse(last.details), { operation: 'unit.correct_name' });
  });

  it('answers 404 to everyone outside the organization, and for an FCP of another organization', async () => {
    const before = units();
    const body = { name: 'Outsider Was Here', reason: REASON };
    for (const r of [
      await correct(s.token.bob, body),
      await correct(s.token.admin, body),
      await correct(s.token.alice, body, path(s.orgB, s.other.id)),
      await correct(s.token.alice, body, path(s.orgA, s.other.id)),
      await correct(s.token.alice, body, path(s.orgA, '00000000-0000-4000-8000-000000000000')),
      await correct(s.token.alice, body, path(s.orgA, 'not-an-id')),
    ]) {
      assert.equal(r.status, 404);
      assert.deepEqual(r.json, { error: { code: 'not_found', message: 'Not found' } });
    }
    assert.equal((await correct(undefined, body)).status, 401);
    assert.deepEqual(units(), before);
  });

  it('does not change the name when the audit record cannot be saved', async () => {
    const before = units();
    s.t.db.exec("CREATE TRIGGER test_break BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT, 'simulated failure'); END;");
    assert.equal((await correct(s.token.alice, { name: 'Test FCP Beta', reason: REASON })).status, 500);
    assert.deepEqual(units(), before);
  });

  it('is not offered for organizations, or for a whole list of FCPs', async () => {
    const body = { name: 'New Name', reason: REASON };
    assert.equal((await correct(s.token.admin, body, `/api/organizations/${s.orgA}`)).status, 404);
    assert.equal((await correct(s.token.alice, body, `/api/organizations/${s.orgA}`)).status, 404);
    assert.equal((await correct(s.token.alice, body, `/api/organizations/${s.orgA}/units`)).status, 405);
    assert.equal((await s.t.api('DELETE', path(), { token: s.token.alice })).status, 405);
  });
});

describe('correcting an FCP name in the browser', () => {
  let s: Awaited<ReturnType<typeof prepare>>;
  before(async () => {
    s = await prepare();
  });
  after(async () => {
    await s.t.close();
  });

  async function openBeta(email: string) {
    const page = await openSignedInPage(s.t, email);
    await page.button('org-list', 'Name Org A').fire('click');
    await page.button('unit-rows', 'est FCP Beta').fire('click');
    assert.equal(page.visibleView(), 'unit-view');
    return page;
  }

  it('offers no correction to an ordinary member', async () => {
    assert.equal((await openBeta('carol@example.test')).element('unit-name-form').hidden, true);
  });

  it('explains a refused correction and keeps the screen', async () => {
    const page = await openBeta('alice@example.test');
    await page.submit('unit-name-form', { name: 'Test FCP Alpha', reason: REASON });
    assert.deepEqual(page.message(), { text: 'An FCP or branch with this name already exists in this organization', isError: true });
    assert.equal(page.visibleView(), 'unit-view');
    assert.equal(page.text('unit-title'), 'est FCP Beta');
  });

  it('does not pull the user back when the correction is saved after they left', async () => {
    const page = await openBeta('alice@example.test');
    const release = page.holdNextAnswer();
    const late = page.submit('unit-name-form', { name: 'est FCP Beta 2', reason: REASON });
    await page.element('unit-back').fire('click');
    release();
    await late;
    assert.equal(page.visibleView(), 'units-view');
    s.t.db.prepare("UPDATE units SET name = 'est FCP Beta' WHERE code = 'RW9002'").run();
  });

  it('lets the organization admin correct the name, and shows it everywhere', async () => {
    const page = await openBeta('alice@example.test');
    assert.equal(page.element('unit-name-form').hidden, false);
    assert.equal(page.element('unit-new-name').value, 'est FCP Beta');
    await page.submit('unit-name-form', { name: 'Test FCP Beta', reason: REASON });
    assert.deepEqual(page.message(), { text: 'FCP name corrected.', isError: false });
    assert.equal(page.visibleView(), 'unit-view');
    assert.equal(page.text('unit-title'), 'Test FCP Beta');
    assert.equal(page.text('unit-code'), 'RW9002');
    await page.element('unit-back').fire('click');
    page.button('unit-rows', 'Test FCP Beta');
    assert.equal(page.message().text, '');
  });
});
