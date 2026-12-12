import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createContext, runInContext } from 'node:vm';
import { publicDir } from '../src/config.ts';
import { startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// D-054: after signing out, the user is told what really happened. These tests run the real
// browser script (public/app.js) against a real test server. Only the page is a stand-in.
// Synthetic users only.

type FakeElement = Record<string, any>;

function fakePage() {
  const create = (): FakeElement => {
    const listeners: Record<string, (event: unknown) => unknown> = {};
    return {
      hidden: true, // as in index.html: nothing shows until the script decides
      textContent: '',
      className: '',
      addEventListener: (type: string, fn: (event: unknown) => unknown) => (listeners[type] = fn),
      fire: (type: string) => listeners[type]({ preventDefault() {} }),
      append() {},
      replaceChildren() {},
    };
  };
  const byId = new Map<string, FakeElement>();
  const element = (id: string): FakeElement => {
    if (!byId.has(id)) byId.set(id, create());
    return byId.get(id)!;
  };
  return { element, document: { getElementById: element, createElement: create } };
}

describe('signing out in the browser', () => {
  let t: TestServer;
  before(async () => {
    t = await startTestServer();
  });
  after(async () => {
    await t.close();
  });

  const breakOn = (table: string, event: string) =>
    t.db.exec(`CREATE TRIGGER test_break BEFORE ${event} ON ${table} BEGIN SELECT RAISE(ABORT, 'simulated failure'); END;`);
  const repair = () => t.db.exec('DROP TRIGGER IF EXISTS test_break');
  const sessionWorks = async (token: string) => (await t.api('GET', '/api/me', { token })).status === 200;
  const logoutRows = () => (t.db.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'auth.logout'").get() as { n: number }).n;

  /** Opens the page with a signed-in user. `offline()` then makes every request fail. */
  async function openSignedInPage() {
    const token = await t.login('alice@example.test');
    const store = new Map([['ppg.token', token]]);
    const page = fakePage();
    let offline = false;
    runInContext(
      readFileSync(join(publicDir, 'app.js'), 'utf8'),
      createContext({
        document: page.document,
        sessionStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
          removeItem: (k: string) => store.delete(k),
        },
        fetch: (path: string, init: RequestInit) =>
          offline ? Promise.reject(new TypeError('Failed to fetch')) : fetch(t.baseUrl + path, init),
        FormData,
      }),
    );
    for (let i = 0; i < 200 && page.element('orgs-view').hidden !== false; i++) await new Promise((r) => setTimeout(r, 10));
    assert.match(page.element('who').textContent, /alice@example\.test/);
    return {
      token,
      goOffline: () => (offline = true),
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
