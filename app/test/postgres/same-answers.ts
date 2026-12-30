import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { addMembership } from '../../src/store.ts';
import { PASSWORD, RWANDA, startSqliteServer, startTestServer } from '../helpers.ts';
import type { ApiResult, TestServer } from '../helpers.ts';

// M1, criterion B1: every address of organizations and FCPs gives the same answer on PostgreSQL as on
// SQLite. The same requests go to both, in the same order. Only IDs and times may differ, and one
// decided thing: PostgreSQL does not say when an FCP was created (D-098).

type Caller = 'nobody' | 'made-up token' | 'admin' | 'alice' | 'bob' | 'carol';
type Side = { t: TestServer; tokens: Record<Caller, string | undefined>; names: Map<string, string>; ids: Record<string, string> };

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
const TIME = /\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z/g;
const UNKNOWN = '99999999-9999-4999-8999-999999999999';

describe('the same answers on both databases', () => {
  let postgres: Side;
  let sqlite: Side;

  async function prepare(t: TestServer): Promise<Side> {
    const [admin, alice, bob, carol] = [await t.login('admin@example.test'), await t.login('alice@example.test'), await t.login('bob@example.test'), await t.login('carol@example.test')];
    const org = async (name: string, adminEmail: string, format: object = RWANDA) =>
      (await t.api('POST', '/api/organizations', { token: admin, body: { name, adminEmail, ...format } })).json.organization.id as string;
    const unit = async (token: string, orgId: string, name: string, code: string) =>
      (await t.api('POST', `/api/organizations/${orgId}/units`, { token, body: { name, code } })).json.unit.id as string;
    const A = await org('Partner A (synthetic)', 'alice@example.test');
    const B = await org('Partner B (synthetic)', 'bob@example.test');
    const N = await org('partner without a format', 'alice@example.test', { country: 'RW', codeFormat: null });
    addMembership(t.db, t.users.alice.id, A, t.users.carol.id, 'member');
    const ids = { A, B, N, unitA: await unit(alice, A, 'Test FCP One', 'RW9101'), unitB: await unit(bob, B, 'Test FCP Two', 'RW9102') };
    const names = new Map(Object.entries(ids).map(([name, id]) => [id, name]));
    for (const [name, user] of Object.entries(t.users)) names.set(user.id, name);
    return { t, tokens: { nobody: undefined, 'made-up token': 'x'.repeat(43), admin, alice, bob, carol }, names, ids };
  }

  before(async () => {
    [postgres, sqlite] = [await prepare(await startTestServer()), await prepare(await startSqliteServer())];
    assert.ok(postgres.t.postgres && !sqlite.t.postgres);
  });
  after(async () => {
    await postgres.t.close();
    await sqlite.t.close();
  });

  /** An answer with the IDs and times replaced by names, so that the two can be compared. */
  function neutral(side: Side, { status, json, headers }: ApiResult) {
    const text = (JSON.stringify(json) ?? 'none')
      .replace(UUID, (id) => side.names.get(id) ?? (side.names.set(id, `new ${side.names.size}`), side.names.get(id)!))
      .replace(TIME, 'a time');
    return { status, type: headers.get('content-type'), cache: headers.get('cache-control'), body: JSON.parse(text === 'none' ? 'null' : text) };
  }

  let compared = 0;
  const statuses = new Set<number>();
  async function same(caller: Caller, method: string, path: string, opts: { body?: unknown; rawBody?: string; headers?: Record<string, string> } = {}) {
    const ask = async (side: Side) =>
      neutral(side, await side.t.api(method, path.replace(/\{(\w+)\}/g, (_, name) => side.ids[name]), { ...opts, token: side.tokens[caller] }));
    const [pg, expected] = [await ask(postgres), await ask(sqlite)];
    for (const unit of [expected.body?.unit, ...(expected.body?.units ?? [])]) {
      if (!unit) continue;
      assert.equal(unit.createdAt, 'a time');
      delete unit.createdAt; // D-098
    }
    assert.deepEqual(pg, expected, `${caller}: ${method} ${path} ${JSON.stringify(opts).slice(0, 200)}`);
    compared++;
    statuses.add(pg.status);
    return pg;
  }

  const CALLERS: Caller[] = ['nobody', 'made-up token', 'admin', 'alice', 'bob', 'carol'];
  const PATHS = [
    '/api/code-formats', '/api/organizations', '/api/organizations/', '/api/organizations/{A}', '/api/nothing-here',
    ...['{A}', '{B}', '{N}', UNKNOWN, 'not-an-id', '%7BA%7D', '{unitA}'].flatMap((org) => [`/api/organizations/${org}/units`, `/api/organizations/${org}/country-and-format`]),
    ...['{unitA}', '{unitB}', UNKNOWN, 'not-an-id', '{A}'].map((unit) => `/api/organizations/{A}/units/${unit}`),
    '/api/organizations/{B}/units/{unitB}', '/api/organizations/{A}/units/{unitA}/more', '/api/organizations/{A}/other',
    '/api/organizations?x=%', '/api/organizations/{A}/units?x=%', '/api/organizations/%', // unusual, as in malformed-address.test.ts
  ];

  it('for every address, method and caller, without a body', async () => {
    for (const path of PATHS) for (const method of ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']) for (const caller of CALLERS) await same(caller, method, path);
    assert.equal(compared, PATHS.length * 5 * CALLERS.length);
  });

  it('for every kind of body, for every caller', async () => {
    const units = '/api/organizations/{A}/units';
    const bodies: [string, string, unknown][] = [
      ...[{}, { name: 'X' }, { name: 'New FCP', code: 'RW9101' }, { name: 'test fcp ONE', code: 'RW9103' }, { name: 'New FCP', code: 'rw 9104' }, { name: 'New FCP', code: 'TEST-1' },
        { name: 'New FCP', code: 'RW9105', organizationId: UNKNOWN }, { name: 5, code: 'RW9105' }, { name: '  ', code: 'RW9105' }, { name: 'x'.repeat(300), code: 'RW9105' }, [], 'text', null,
        { name: 'New\u0000FCP', code: 'RW9105' }, { name: "O'Brien; DROP TABLE units; --", code: 'RW9106' }, { name: 'Synthetic FCP É', code: 'RW9107' }].map((b) => ['POST', units, b] as [string, string, unknown]),
      ['POST', '/api/organizations/{B}/units', { name: 'New FCP', code: 'RW9108' }],
      ['POST', '/api/organizations/{N}/units', { name: 'New FCP', code: 'RW9109' }],
      ...[{ name: 'Test FCP One' }, { name: 'Test FCP One', reason: 'Synthetic' }, { name: 'Corrected FCP', reason: 'Synthetic' }, { name: 'SYNTHETIC FCP É', reason: 'Synthetic' }, { name: 'Y', code: 'RW9110', reason: 'Synthetic' }]
        .map((b) => ['PATCH', `${units}/{unitA}`, b] as [string, string, unknown]),
      ['PATCH', `${units}/{unitB}`, { name: 'Corrected FCP', reason: 'Synthetic' }],
      ['PATCH', `${units}/${UNKNOWN}`, { name: 'Corrected FCP', reason: 'Synthetic' }],
      ...[{}, { name: 'partner a (SYNTHETIC)', adminEmail: 'bob@example.test', ...RWANDA }, { name: 'New Org', adminEmail: 'nobody@example.test', ...RWANDA }, { name: 'New Org', adminEmail: 'admin@example.test', ...RWANDA },
        { name: 'New Org', adminEmail: 'bob@example.test', country: 'KE', codeFormat: null }, { name: 'New Org', adminEmail: 'bob@example.test', country: 'RW' }, { name: 'New Org', adminEmail: 'BOB@example.test', ...RWANDA }]
        .map((b) => ['POST', '/api/organizations', b] as [string, string, unknown]),
      ...[{}, { ...RWANDA, reason: 'Synthetic', confirmName: 'wrong' }, { ...RWANDA, reason: 'Synthetic', confirmName: 'partner without a format' }, { ...RWANDA, reason: 'Synthetic', confirmName: 'partner without a format' }]
        .map((b) => ['POST', '/api/organizations/{N}/country-and-format', b] as [string, string, unknown]),
      ['POST', '/api/organizations/{N}/units', { name: 'New FCP', code: 'RW9111' }],
    ];
    for (const [method, path, body] of bodies) for (const caller of CALLERS) await same(caller, method, path, { body });
    for (const caller of CALLERS) {
      await same(caller, 'POST', units, { rawBody: '{"name":' });
      await same(caller, 'POST', units, { rawBody: '{}', headers: { 'content-type': 'text/plain' } });
      await same(caller, 'POST', units, { rawBody: JSON.stringify({ name: 'x'.repeat(20_000), code: 'RW9112' }) });
      await same(caller, 'GET', units);
      await same(caller, 'GET', '/api/organizations');
    }
    for (const status of [200, 201, 400, 401, 403, 404, 405, 409, 413, 415, 422]) assert.ok(statuses.has(status), `no request led to ${status}`);
  });

  it('and the same events in the audit trail, in the same order', () => {
    const events = (side: Side) =>
      side.t.db.prepare("SELECT action, actor_user_id, actor_role, target_type FROM audit_events WHERE action NOT LIKE 'auth.%' ORDER BY id").all()
        .map((e) => ({ ...e, actor_user_id: side.names.get(String(e.actor_user_id)) }));
    const pg = events(postgres);
    assert.ok(pg.length > 200);
    assert.deepEqual(pg, events(sqlite));
  });

  it('and for signing in, signing out and "who am I?"', async () => {
    const logins: unknown[] = [{}, { email: 'alice@example.test' }, { email: 'x', password: 'y' }, { email: 'alice@example.test', password: 'wrong' }, { email: 'nobody@example.test', password: PASSWORD },
      { email: 'alice@example.test', password: PASSWORD, extra: 1 }, { email: 'alice@example.test', password: 'x'.repeat(2000) }];
    for (const body of logins) await same('nobody', 'POST', '/api/login', { body });
    for (const method of ['GET', 'PUT', 'DELETE']) await same('nobody', method, '/api/login');
    for (const caller of CALLERS) for (const [method, path] of [['GET', '/api/me'], ['POST', '/api/me'], ['GET', '/api/logout'], ['GET', '/api/me/x'], ['POST', '/api/logout/x']]) await same(caller, method, path);
    const signIn = async (side: Side) => (await side.t.api('POST', '/api/login', { body: { email: 'ALICE@example.test', password: PASSWORD } })).json;
    const [pg, expected] = [await signIn(postgres), await signIn(sqlite)];
    assert.deepEqual({ ...pg.user, id: postgres.names.get(pg.user.id) }, { ...expected.user, id: sqlite.names.get(expected.user.id) });
    // Signing out, twice with the same token. The second time nobody is signed in any more.
    for (const caller of ['alice', 'bob', 'carol', 'admin', 'alice'] as const) await same(caller, 'POST', '/api/logout');
    for (const caller of CALLERS) await same(caller, 'GET', '/api/me');
  });
});
