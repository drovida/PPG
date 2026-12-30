import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { openSignedInPage } from './browser-page.ts';
import { onPostgres, RWANDA, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// Clicking an FCP in the list opens its details, or says why it cannot. Synthetic data only.

describe('opening FCP details in the browser', () => {
  let t: TestServer;
  let page: Awaited<ReturnType<typeof openSignedInPage>>;

  // Every test starts in the FCP list of Alice's organization, with two FCPs.
  beforeEach(async () => {
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    const org = await t.api('POST', '/api/organizations', {
      token: admin,
      body: { name: 'Test Organization A', adminEmail: 'alice@example.test', ...RWANDA },
    });
    const token = await t.login('alice@example.test');
    for (const body of [{ name: 'Test FCP Alpha', code: 'RW9001' }, { name: 'Test FCP Beta', code: 'RW9002' }]) {
      assert.equal((await t.api('POST', `/api/organizations/${org.json.organization.id}/units`, { token, body })).status, 201);
    }
    page = await openSignedInPage(t, 'alice@example.test');
    await page.button('org-list', 'Test Organization A').fire('click');
    assert.equal(page.visibleView(), 'units-view');
  });
  afterEach(async () => {
    await t.close();
  });

  const codeCell = (name: string) => page.button('unit-rows', name).parent.parent.children[1];

  it('opens the details of the FCP whose code is clicked', async () => {
    assert.equal(codeCell('Test FCP Alpha').textContent, 'RW9001');
    await codeCell('Test FCP Alpha').fire('click');
    assert.equal(page.visibleView(), 'unit-view');
    assert.equal(page.text('unit-title'), 'Test FCP Alpha');
    assert.equal(page.text('unit-organization'), 'Test Organization A');
    assert.equal(page.text('unit-code'), 'RW9001');
    assert.notEqual(page.text('unit-created'), '');
  });

  it('opens the details from a real button, so the keyboard works too', async () => {
    await page.button('unit-rows', 'Test FCP Beta').fire('click');
    assert.equal(page.visibleView(), 'unit-view');
    assert.equal(page.text('unit-title'), 'Test FCP Beta');
    assert.equal(page.text('unit-code'), 'RW9002');
  });

  it('goes back to the FCP list', async () => {
    await codeCell('Test FCP Alpha').fire('click');
    await page.element('unit-back').fire('click');
    assert.equal(page.visibleView(), 'units-view');
    assert.equal(page.element('unit-rows').children.length, 2);
  });

  it('says so and stays in the list when the server does not find the FCP', async () => {
    // PPG never deletes an FCP. The rule is switched off here only to see what the page does.
    t.withoutRules(['units_no_delete'], "DELETE FROM units WHERE code = 'RW9001'");
    await codeCell('Test FCP Alpha').fire('click');
    assert.equal(page.visibleView(), 'units-view');
    assert.deepEqual(page.message(), { text: 'Not found', isError: true });
  });

  it('shows no details to a user who is no longer a member', async () => {
    t.db.exec('DELETE FROM memberships');
    await codeCell('Test FCP Alpha').fire('click');
    assert.equal(page.visibleView(), 'units-view');
    assert.deepEqual(page.message(), { text: 'Not found', isError: true });
    assert.equal(page.text('unit-title'), '');
  });

  it('shows an error when the server cannot be reached, and clears it when the next try works', async () => {
    page.setOffline(true);
    await codeCell('Test FCP Alpha').fire('click');
    assert.equal(page.visibleView(), 'units-view');
    assert.equal(page.message().isError, true);
    assert.notEqual(page.message().text, '');
    page.setOffline(false);
    await codeCell('Test FCP Alpha').fire('click');
    assert.equal(page.visibleView(), 'unit-view');
    assert.equal(page.message().text, '');
  });

  it('asks the user to sign in again when the session has ended', async () => {
    // Signing out is not on PostgreSQL yet (M1), so there the session is ended in the database.
    if (onPostgres) t.db.exec('DELETE FROM sessions');
    else assert.equal((await t.api('POST', '/api/logout', { token: page.token })).status, 204);
    await codeCell('Test FCP Alpha').fire('click');
    assert.equal(page.visibleView(), 'login-view');
    assert.deepEqual(page.message(), { text: 'Sign in required', isError: true });
  });
});
