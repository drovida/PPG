import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { openSignedInPage as openPage } from './browser-page.ts';
import { onPostgres, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// D-054: after signing out, the user is told what really happened. These tests run the real
// browser script (public/app.js) against a real test server. Only the page is a stand-in.
// Synthetic users only.

describe('signing out in the browser', () => {
  let t: TestServer;
  before(async () => {
    t = await startTestServer();
  });
  after(async () => {
    await t.close();
  });

  let repair = () => {};
  const breakOn = (table: string, event: 'INSERT' | 'DELETE') => {
    const undo = t.breakOn(table, event);
    repair = () => {
      repair = () => {};
      undo();
    };
  };
  const sessionWorks = async (token: string) => (await t.api('GET', '/api/me', { token })).status === 200;
  const logoutRows = () => (t.db.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'auth.logout'").get() as { n: number }).n;

  async function openSignedInPage() {
    const page = await openPage(t, 'alice@example.test');
    const { token, store } = page;
    return {
      token,
      goOffline: () => page.setOffline(true),
      signOut: async () => {
        await page.element('logout').fire('click');
        const { textContent, className } = page.element('message');
        // Whatever happened on the server, this device must no longer hold the session.
        assert.equal(store.has('ppg.token'), false);
        assert.equal(page.element('login-view').hidden, false);
        assert.equal(page.element('session').hidden, true);
        return { message: textContent as string, isError: className === 'error' };
      },
    };
  }

  it('says "Signed out." when the server ended the session and recorded it', async () => {
    const page = await openSignedInPage();
    const rows = logoutRows();
    assert.deepEqual(await page.signOut(), { message: 'Signed out.', isError: false });
    assert.equal(await sessionWorks(page.token), false);
    assert.equal(logoutRows(), rows + 1);
  });

  it('says that the sign-out was not recorded when the audit record could not be saved', async () => {
    const page = await openSignedInPage();
    const rows = logoutRows();
    breakOn('audit_events', 'INSERT');
    try {
      const r = await page.signOut();
      assert.equal(r.isError, true);
      assert.match(r.message, /You are signed out/);
      assert.match(r.message, /could not be saved/);
    } finally {
      repair();
    }
    assert.equal(await sessionWorks(page.token), false);
    assert.equal(logoutRows(), rows);
  });

  for (const [name, fail] of [
    ['the server cannot be reached', (page: { goOffline: () => void }) => page.goOffline()],
    ['the server fails before ending the session', () => breakOn('sessions', 'DELETE')],
  ] as const) {
    it(`does not claim that the server signed the user out when ${name}`, async () => {
      const page = await openSignedInPage();
      try {
        fail(page);
        const r = await page.signOut();
        assert.equal(r.isError, true);
        assert.match(r.message, /signed out on this device/);
        assert.match(r.message, /server did not confirm/);
        // This server has no file for failed sign-outs, and the user hears that too (Product Owner, 30 Dec 2026).
        if (onPostgres && name.startsWith('the server fails')) assert.match(r.message, /session may still be open .* was NOT recorded, .* Error code: internal_error\.$/);
      } finally {
        repair();
      }
      assert.equal(await sessionWorks(page.token), true, 'this is why the user must be told');
    });
  }

  it('says that the session had already ended when it was no longer valid', async () => {
    const page = await openSignedInPage();
    assert.equal((await t.api('POST', '/api/logout', { token: page.token })).status, 204);
    const r = await page.signOut();
    assert.deepEqual(r, { message: 'Your session had already ended. You are signed out.', isError: false });
  });
});
