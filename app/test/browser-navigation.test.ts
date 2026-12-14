import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { openSignedInPage } from './browser-page.ts';
import { RWANDA, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// Moving between organizations, FCPs and back. The screen always follows the user's latest
// click, and a message belongs only to the screen it is about. Synthetic data only.

describe('moving between screens in the browser', () => {
  let t: TestServer;
  let page: Awaited<ReturnType<typeof openSignedInPage>>;
  const ORG = 'Test Organization A';

  // Every test starts in the FCP list of Alice's organization, with one FCP.
  beforeEach(async () => {
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    const org = await t.api('POST', '/api/organizations', { token: admin, body: { name: ORG, adminEmail: 'alice@example.test', ...RWANDA } });
    const token = await t.login('alice@example.test');
    const body = { name: 'Test FCP Alpha', code: 'RW9001' };
    assert.equal((await t.api('POST', `/api/organizations/${org.json.organization.id}/units`, { token, body })).status, 201);
    page = await openSignedInPage(t, 'alice@example.test');
    await page.button('org-list', ORG).fire('click');
    assert.equal(page.visibleView(), 'units-view');
  });
  afterEach(async () => {
    await t.close();
  });

  const back = () => page.element('back').fire('click');

  it('returns to the organizations list, and the organization can be opened again', async () => {
    await back();
    assert.equal(page.visibleView(), 'orgs-view');
    await page.button('org-list', ORG).fire('click');
    assert.equal(page.visibleView(), 'units-view');
  });

  it('returns to the organizations list after an FCP was opened and closed', async () => {
    await page.button('unit-rows', 'Test FCP Alpha').fire('click');
    await page.element('unit-back').fire('click');
    await back();
    assert.equal(page.visibleView(), 'orgs-view');
  });

  it('confirms a new FCP, and the message is gone on the next screen', async () => {
    await page.submit('unit-form', { name: 'Test FCP Beta', code: 'RW9002' });
    assert.deepEqual(page.message(), { text: 'FCP / branch added.', isError: false });
    page.button('unit-rows', 'Test FCP Beta');
    await back();
    assert.equal(page.visibleView(), 'orgs-view');
    assert.equal(page.message().text, '');
  });

  it('does not carry an error to the next screen', async () => {
    await page.submit('unit-form', { name: 'Test FCP Alpha', code: 'RW9001' });
    assert.equal(page.message().isError, true);
    await back();
    assert.equal(page.visibleView(), 'orgs-view');
    assert.equal(page.message().text, '');
  });

  it('stays in the organizations list when an earlier answer arrives late', async () => {
    await back();
    const release = page.holdNextAnswer();
    const late = page.button('org-list', ORG).fire('click');
    await page.button('org-list', ORG).fire('click');
    await back();
    assert.equal(page.visibleView(), 'orgs-view');
    release();
    await late;
    assert.equal(page.visibleView(), 'orgs-view');
  });

  it('does not pull the user back when a new FCP is saved after they left', async () => {
    const release = page.holdNextAnswer();
    const late = page.submit('unit-form', { name: 'Test FCP Beta', code: 'RW9002' });
    await back();
    release();
    await late;
    assert.equal(page.visibleView(), 'orgs-view');
    assert.deepEqual(page.message(), { text: 'FCP / branch added.', isError: false });
  });

  it('shows no records when an answer arrives after signing out', async () => {
    await back();
    const release = page.holdNextAnswer();
    const late = page.button('org-list', ORG).fire('click');
    await page.element('logout').fire('click');
    release();
    await late;
    assert.equal(page.visibleView(), 'login-view');
    assert.deepEqual(page.message(), { text: 'Signed out.', isError: false });
  });

  it('says so when the server cannot be reached, and the screen still works afterwards', async () => {
    page.setOffline(true);
    await back();
    assert.equal(page.visibleView(), 'units-view');
    assert.equal(page.message().isError, true);
    assert.notEqual(page.message().text, '');
    page.setOffline(false);
    await page.submit('unit-form', { name: 'Test FCP Beta', code: 'RW9002' });
    assert.deepEqual(page.message(), { text: 'FCP / branch added.', isError: false });
    await back();
    assert.equal(page.visibleView(), 'orgs-view');
  });
});
