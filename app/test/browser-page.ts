import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createContext, runInContext } from 'node:vm';
import { publicDir } from '../src/config.ts';
import type { TestServer } from './helpers.ts';

// Runs the real browser script (public/app.js) against a real test server.
// Only the page is a stand-in. Synthetic users only.

type FakeElement = Record<string, any>;

function fakePage() {
  const html = readFileSync(join(publicDir, 'index.html'), 'utf8');
  const create = (): FakeElement => {
    const listeners: Record<string, (event: unknown) => unknown> = {};
    const el: FakeElement = {
      hidden: true, // as in index.html: nothing shows until the script decides
      textContent: '',
      className: '',
      children: [],
      listeners,
      addEventListener: (type: string, fn: (event: unknown) => unknown) => (listeners[type] = fn),
      // Like a real click, the event continues to the elements around this one.
      fire: async (type: string) => {
        for (let at: FakeElement | undefined = el; at; at = at.parent) await at.listeners[type]?.({ preventDefault() {}, target: el });
      },
      // A form: `values` is what the user typed.
      values: {},
      reset: () => (el.values = {}),
      append: (...nodes: (FakeElement | string)[]) => {
        for (const node of nodes) {
          if (typeof node !== 'string') node.parent = el;
          el.children.push(node);
        }
      },
      replaceChildren: (...nodes: (FakeElement | string)[]) => {
        el.children = [];
        el.append(...nodes);
      },
    };
    return el;
  };
  const byId = new Map<string, FakeElement>();
  const element = (id: string): FakeElement => {
    assert.ok(html.includes(`id="${id}"`), `index.html has no element with id "${id}"`);
    if (!byId.has(id)) byId.set(id, create());
    return byId.get(id)!;
  };
  return { element, document: { getElementById: element, createElement: create } };
}

/**
 * Opens the page with a signed-in user. `setOffline(true)` then makes every request fail.
 * `holdNextAnswer()` keeps the answer to the next request back until the returned function is called.
 */
export async function openSignedInPage(t: TestServer, email: string) {
  const token = await t.login(email);
  const store = new Map([['ppg.token', token]]);
  const page = fakePage();
  let offline = false;
  let hold: Promise<void> | null = null;
  runInContext(
    readFileSync(join(publicDir, 'app.js'), 'utf8'),
    createContext({
      document: page.document,
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
      fetch: async (path: string, init: RequestInit) => {
        if (offline) throw new TypeError('Failed to fetch');
        const wait = hold;
        hold = null;
        const answer = await fetch(t.baseUrl + path, init);
        await wait;
        return answer;
      },
      FormData: class {
        form: FakeElement;
        constructor(form: FakeElement) {
          this.form = form;
        }
        get(name: string) {
          return this.form.values[name] ?? null;
        }
      },
    }),
  );
  for (let i = 0; i < 200 && page.element('orgs-view').hidden !== false; i++) await new Promise((r) => setTimeout(r, 10));
  assert.ok(page.element('who').textContent.includes(email));
  const { element } = page;
  return {
    token,
    store,
    element,
    setOffline: (value: boolean) => (offline = value),
    holdNextAnswer: () => {
      let release!: () => void;
      hold = new Promise<void>((resolve) => (release = resolve));
      return release;
    },
    text: (id: string) => element(id).textContent as string,
    message: () => ({ text: element('message').textContent as string, isError: element('message').className === 'error' }),
    visibleView: () =>
      ['login-view', 'orgs-view', 'country-view', 'units-view', 'unit-view'].filter((id) => element(id).hidden === false).join(),
    /** The button of an organization or FCP in the list shown. */
    button: (listId: string, name: string): FakeElement => {
      const all = (el: any): any[] => [el, ...(el.children ?? []).flatMap(all)];
      const found = all(element(listId)).find((el) => el.type === 'button' && el.textContent === name);
      assert.ok(found, `no button "${name}" in ${listId}`);
      return found;
    },
    submit: (formId: string, values: Record<string, string>) => {
      element(formId).values = values;
      return element(formId).fire('submit');
    },
  };
}
