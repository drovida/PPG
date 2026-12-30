import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { CODE_FORMATS } from '../src/code-formats.ts';
import { APPROVED_COUNTRIES } from '../src/countries.ts';
import { publicDir } from '../src/config.ts';
import { openDatabase } from '../src/db.ts';
import { addMembership } from '../src/store.ts';
import { openSignedInPage } from './browser-page.ts';
import { onPostgres, refusedToPpg, removeTempDir, RWANDA, startTestServer, words } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// D-068: an organization has one country and one approved FCP code format. Both are chosen from
// approved lists by a platform administrator, at creation or once where missing, and never change.
// Which countries are approved is tested in country-approval.test.ts (D-070).
// Synthetic data only.

const OLD_ORG = '10000000-0000-4000-8000-000000000001';
const OLD_USER = '10000000-0000-4000-8000-000000000002';
const FCP_ID = (n: number) => `20000000-0000-4000-8000-00000000000${n}`;
const REASON = 'Country confirmed by the Product Owner';
const SET_BUTTON = 'Set country and code format';

/** A database as the build before D-068 left it: one organization with four FCPs. scripts/pg-groups.ts has the same records for PostgreSQL. */
function createOlderDatabase(file: string) {
  const db = openDatabase(file);
  db.exec(`
    DROP TRIGGER organizations_country_required; DROP TRIGGER organizations_country_fixed;
    DROP TRIGGER organizations_format_needs_country; DROP TRIGGER organizations_country_no_delete;
    DROP TRIGGER organizations_country_approved_insert; DROP TRIGGER organizations_country_approved_update;
    ALTER TABLE organizations DROP COLUMN fcp_code_format;
    ALTER TABLE organizations DROP COLUMN country;
    INSERT INTO users VALUES ('${OLD_USER}', 'earlier@example.test', 'Earlier (synthetic)', 'x', 0, '2026-12-13T08:00:00.000Z');
    INSERT INTO organizations (id, name, created_at, created_by, name_key)
      VALUES ('${OLD_ORG}', 'Older Org', '2026-12-13T08:00:00.000Z', '${OLD_USER}', 'older org');
  `);
  const insert = db.prepare(`INSERT INTO units VALUES (?, '${OLD_ORG}', ?, ?, '2026-12-13T09:00:00.000Z', '${OLD_USER}')`);
  [
    ['Older FCP', 'RW0101'],
    ['Test FCP Alpha', 'TEST-001'],
    ['Test FCP Beta', 'TEST-002'],
    ['Test FCP Gamma', 'TEST-003'],
  ].forEach(([name, code], i) => insert.run(FCP_ID(i + 1), name, code));
  db.close();
}

const rows = (db: DatabaseSync, table: string) =>
  db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all().map((r) => ({ ...r }) as Record<string, string | null>);

describe('approved FCP code formats', () => {
  it('never changes an approved version: a new rule needs a new version and a new decision', () => {
    const { id, country, profile, version, pattern, example, decision } = CODE_FORMATS[0];
    assert.deepEqual(
      { id, country, profile, version, pattern, example, decision },
      { id: 'compassion-rw-v1', country: 'RW', profile: 'Compassion/FCP', version: 1, pattern: 'RW[0-9]{4}', example: 'RW0259', decision: 'D-067' },
    );
  });
});

describe('country and code format of an organization', () => {
  let t: TestServer;
  let dir: string;
  let admin: string;
  let alice: string;
  let bob: string;
  let carol: string;
  let older: Record<string, string | null>[]; // the FCP records before the upgrade

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'ppg-country-'));
    const file = join(dir, 'older.sqlite');
    if (!onPostgres) {
      createOlderDatabase(file);
      const before = new DatabaseSync(file);
      older = rows(before, 'units');
      assert.equal(before.prepare('PRAGMA table_info(organizations)').all().some((c) => c.name === 'country'), false);
      before.close();
    }
    t = await startTestServer({ databaseFile: file });
    if (onPostgres) older = rows(t.db, 'units');
    addMembership(t.db, t.users.admin.id, OLD_ORG, t.users.alice.id, 'org_admin');
    addMembership(t.db, t.users.admin.id, OLD_ORG, t.users.carol.id, 'member');
    admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    bob = await t.login('bob@example.test');
    carol = await t.login('carol@example.test');
  });
  afterEach(async () => {
    await t.close();
    await removeTempDir(dir);
  });

  const create = (body: object) =>
    t.api('POST', '/api/organizations', { token: admin, body: { name: 'New Org', adminEmail: 'alice@example.test', ...body } });
  const addFcp = (code: string, org = OLD_ORG) =>
    t.api('POST', `/api/organizations/${org}/units`, { token: alice, body: { name: `FCP ${code}`, code } });
  const assign = (body: object = {}, token: string = admin, org = OLD_ORG) =>
    t.api('POST', `/api/organizations/${org}/country-and-format`, {
      token,
      body: { ...RWANDA, reason: REASON, confirmName: 'Older Org', ...body },
    });
  const org = (id = OLD_ORG) => rows(t.db, 'organizations').find((o) => o.id === id)!;
  const audit = () => rows(t.db, 'audit_events');
  const state = () => [rows(t.db, 'organizations'), rows(t.db, 'units'), audit().length];

  // ---------- Creating an organization ----------

  for (const [label, body] of [
    ['no country', {}],
    ['an empty country', { country: '' }],
    ['a country that is not on the approved list', { country: 'XX' }],
    ['a typed country name', { country: 'Rwanda' }],
    ['a country in small letters', { country: 'rw' }],
    ['a format that is not on the approved list', { country: 'RW', codeFormat: 'compassion-rw-v2' }],
    ['a typed format', { country: 'RW', codeFormat: 'RW[0-9]{5}' }],
    ['a country in which PPG is not approved to operate', { country: 'UG' }],
    ['such a country and the format of Rwanda', { country: 'KE', codeFormat: 'compassion-rw-v1' }],
  ] as [string, object][]) {
    it(`does not create an organization with ${label}`, async () => {
      const before = state();
      assert.equal((await create(body)).status, 400);
      assert.deepEqual(state(), before);
    });
  }

  it('creates an organization with country and format, shows both and records both', async () => {
    const r = await create(RWANDA);
    assert.equal(r.status, 201);
    const { id, country, codeFormat } = r.json.organization;
    assert.deepEqual({ country, codeFormat }, RWANDA);
    for (const token of [admin, alice]) {
      const listed = (await t.api('GET', '/api/organizations', { token })).json.organizations.find((o: any) => o.id === id);
      assert.deepEqual([listed.country, listed.codeFormat], ['RW', 'compassion-rw-v1']);
    }
    const event = audit().find((e) => e.action === 'organization.created' && e.target_id === id)!;
    assert.deepEqual(JSON.parse(event.details!), { name: 'New Org', ...RWANDA });
  });

  it('an organization in Rwanda without an approved format can exist, but no FCP can be added', async () => {
    // "Does not use an approved format" is said on purpose (null). A format that was only forgotten is refused.
    const empty = state();
    for (const body of [{ country: 'RW' }, { country: 'RW', codeFormat: '' }]) {
      const r = await create(body);
      assert.deepEqual([r.status, r.json.error.code], [400, 'invalid_field']);
      assert.match(r.json.error.message, /does not use an approved format/);
    }
    assert.deepEqual(state(), empty);
    const { id } = (await create({ country: 'RW', codeFormat: null })).json.organization;
    assert.equal(org(id).fcp_code_format, null);
    const event = audit().find((e) => e.action === 'organization.created' && e.target_id === id)!;
    assert.deepEqual(JSON.parse(event.details!), { name: 'New Org', country: 'RW', codeFormat: null });
    const before = state();
    for (const code of ['RW0259', 'UG0259', 'KE0259']) {
      const r = await addFcp(code, id);
      assert.deepEqual([r.status, r.json.error.code], [409, 'code_format_missing']);
    }
    assert.deepEqual(state(), before);
    assert.equal((await t.api('GET', `/api/organizations/${id}/units`, { token: alice })).status, 200);
  });

  it('gives the approved lists to signed-in users only', async () => {
    assert.equal((await t.api('GET', '/api/code-formats')).status, 401);
    assert.equal((await t.api('POST', '/api/code-formats', { token: admin, body: {} })).status, 405);
    const r = await t.api('GET', '/api/code-formats', { token: carol });
    assert.deepEqual(r.json.countries, APPROVED_COUNTRIES);
    assert.deepEqual(r.json.formats.map((f: any) => [f.id, f.country, f.pattern]), [['compassion-rw-v1', 'RW', 'RW[0-9]{4}']]);
  });

  // ---------- An existing organization ----------

  it('upgrades an older database without changing an FCP and without guessing a country', async () => {
    assert.deepEqual(rows(t.db, 'units'), older);
    assert.deepEqual([org().country, org().fcp_code_format, org().name], [null, null, 'Older Org']);
    // Reading and name correction still work; new FCPs wait.
    const path = `/api/organizations/${OLD_ORG}/units/${FCP_ID(2)}`;
    assert.equal((await t.api('GET', path, { token: carol })).json.unit.code, 'TEST-001');
    assert.equal((await t.api('PATCH', path, { token: alice, body: { name: 'Test FCP Alfa', reason: 'Typing mistake' } })).status, 200);
    assert.equal((await addFcp('RW0259')).json.error.code, 'code_format_missing');
  });

  it('lets the platform administrator set both once, changes no FCP, and records who, when and why', async () => {
    const orgBefore = org();
    const eventsBefore = audit().length;
    const started = new Date().toISOString();
    const r = await assign();
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.organization, { id: OLD_ORG, name: 'Older Org', createdAt: '2026-12-13T08:00:00.000Z', myRole: null, ...RWANDA });
    assert.deepEqual(org(), { ...orgBefore, country: 'RW', fcp_code_format: 'compassion-rw-v1' });
    assert.deepEqual(rows(t.db, 'units'), older);

    const added = audit().slice(eventsBefore);
    assert.equal(added.length, 1);
    const { id, occurred_at, details, ...event } = added[0];
    assert.deepEqual(event, {
      actor_user_id: t.users.admin.id,
      actor_role: 'platform_admin',
      organization_id: OLD_ORG,
      action: 'organization.country_and_format_set',
      target_type: 'organization',
      target_id: OLD_ORG,
    });
    assert.ok(occurred_at! >= started);
    // Only the number of older codes outside the format is kept, never the codes, and it is not shown.
    assert.deepEqual(JSON.parse(details!), {
      from: { country: null, codeFormat: null },
      to: RWANDA,
      reason: REASON,
      existingCodesOutsideFormat: 3,
    });
    assert.doesNotMatch(JSON.stringify(r.json), /TEST-|OutsideFormat/);

    // From now on the format applies, to new FCPs only.
    assert.equal((await addFcp('RW0259')).status, 201);
    for (const code of ['TEST-004', 'RW025900006', 'KE0012']) assert.equal((await addFcp(code)).status, 400);
    assert.deepEqual(rows(t.db, 'units').filter((u) => u.code !== 'RW0259'), older);
    const path = `/api/organizations/${OLD_ORG}/units/${FCP_ID(2)}`;
    const corrected = await t.api('PATCH', path, { token: alice, body: { name: 'Test FCP Alfa', reason: 'Typing mistake' } });
    assert.equal(corrected.json.unit.code, 'TEST-001');
  });

  it('never changes a value that is already set', async () => {
    assert.equal((await assign()).status, 200);
    const before = state();
    for (const body of [{}, { codeFormat: null }, { codeFormat: '' }]) {
      const r = await assign(body);
      assert.deepEqual([r.status, r.json.error.code], [409, 'already_set']);
    }
    for (const country of ['UG', 'KE']) assert.equal((await assign({ country, codeFormat: null })).status, 400);
    assert.deepEqual(state(), before);
  });

  it('can set the country first and the format later, each once', async () => {
    assert.equal((await assign({ codeFormat: null })).status, 200);
    assert.deepEqual([org().country, org().fcp_code_format], ['RW', null]);
    assert.equal((await addFcp('RW0259')).status, 409);
    assert.equal((await assign({ codeFormat: null })).status, 409); // nothing new to set
    assert.equal((await assign({ country: 'UG', codeFormat: null })).status, 400);
    assert.equal((await assign()).status, 200);
    assert.deepEqual([org().country, org().fcp_code_format], ['RW', 'compassion-rw-v1']);
    assert.equal((await assign()).status, 409);
    assert.equal(audit().filter((e) => e.action === 'organization.country_and_format_set').length, 2);
  });

  for (const [label, body] of [
    ['another organization name as confirmation', { confirmName: 'Other Org' }],
    ['the name in other letter case', { confirmName: 'older org' }],
    ['no confirmation', { confirmName: undefined }],
    ['no reason', { reason: undefined }],
    ['a blank reason', { reason: '  ' }],
    ['no country', { country: undefined }],
    ['an unknown country', { country: 'XX', codeFormat: null }],
    ['a country in which PPG is not approved to operate', { country: 'KE', codeFormat: null }],
    ['a format that is not approved', { codeFormat: 'RW[0-9]{4}' }],
    ['such a country and the format of Rwanda', { country: 'UG' }],
    ['a new organization name', { name: 'Renamed' }],
  ] as [string, object][]) {
    it(`refuses ${label}, and changes and records nothing`, async () => {
      const before = state();
      assert.equal((await assign(body)).status, 400);
      assert.deepEqual(state(), before);
    });
  }

  it('is refused to everyone else, and the refusal is recorded', async () => {
    const before = [rows(t.db, 'organizations'), rows(t.db, 'units')];
    for (const [who, token, status, action, role] of [
      ['alice', alice, 403, 'permission.denied', 'org_admin'],
      ['carol', carol, 403, 'permission.denied', 'member'],
      ['bob', bob, 404, 'access.denied', null],
    ] as const) {
      assert.equal((await assign({}, token)).status, status);
      const last = audit().at(-1)!;
      assert.deepEqual([last.action, last.actor_user_id, last.actor_role], [action, t.users[who].id, role]);
    }
    assert.deepEqual(JSON.parse(audit().at(-2)!.details!), { operation: 'organization.set_country_and_format' });
    assert.equal((await t.api('POST', `/api/organizations/${OLD_ORG}/country-and-format`, { body: {} })).status, 401);
    for (const unknown of ['00000000-0000-4000-8000-000000000000', 'not-an-id']) {
      assert.equal((await assign({}, admin, unknown)).status, 404);
    }
    assert.equal((await t.api('GET', `/api/organizations/${OLD_ORG}/country-and-format`, { token: admin })).status, 405);
    assert.deepEqual([rows(t.db, 'organizations'), rows(t.db, 'units')], before);
  });

  it('gives the platform administrator no access to FCP records', async () => {
    await assign();
    assert.equal((await t.api('GET', `/api/organizations/${OLD_ORG}/units`, { token: admin })).status, 404);
  });

  it('saves nothing when the audit record cannot be saved', async () => {
    const before = state();
    t.breakOn('audit_events', 'INSERT');
    assert.equal((await assign()).status, 500);
    assert.deepEqual(state(), before);
  });

  it('adds no FCP when the saved format is unknown to this version of PPG', async () => {
    t.db.exec(`UPDATE organizations SET country = 'RW', fcp_code_format = 'unknown-v9' WHERE id = '${OLD_ORG}'`);
    assert.equal((await addFcp('RW0259')).json.error.code, 'code_format_missing');
  });

  it('the database itself refuses to change, clear or work around the values', async () => {
    await assign();
    const before = rows(t.db, 'organizations');
    const fields = 'id, name, created_at, created_by, name_key';
    for (const sql of [
      "UPDATE organizations SET country = 'UG'",
      'UPDATE organizations SET country = NULL',
      "UPDATE organizations SET fcp_code_format = 'other'",
      'UPDATE organizations SET fcp_code_format = NULL',
      ...(onPostgres ? [] : [`INSERT OR REPLACE INTO organizations (${fields}, country) SELECT ${fields}, 'UG' FROM organizations WHERE id = '${OLD_ORG}'`]),
      `DELETE FROM organizations WHERE id = '${OLD_ORG}'`,
      `INSERT INTO organizations (${fields}) VALUES ('${FCP_ID(9)}', 'No Country', '2026-12-13T08:00:00.000Z', '${OLD_USER}', 'no country')`,
    ]) {
      refusedToPpg(sql);
      const told = onPostgres && sql.startsWith('DELETE') ? /violates foreign key constraint/ : /country/;
      assert.throws(() => t.db.exec(sql), told, sql);
    }
    assert.deepEqual(rows(t.db, 'organizations'), before);
  });

  it('the database refuses a format without a country', () => {
    assert.throws(() => t.db.exec("UPDATE organizations SET fcp_code_format = 'compassion-rw-v1'"), words(/needs a country/, /violates check constraint "organizations_format_needs_country"/));
  });

  // ---------- In the browser ----------

  it('lets the administrator set the values of an older organization in the browser, once', async () => {
    const page = await openSignedInPage(t, 'admin@example.test');
    await page.button('org-list', SET_BUTTON).fire('click');
    assert.equal(page.visibleView(), 'country-view');
    assert.match(page.text('country-title'), /Older Org/);
    await page.submit('country-form', { ...RWANDA, reason: REASON, confirmName: 'Wrong' });
    assert.equal(page.message().isError, true);
    assert.equal(page.visibleView(), 'country-view');
    await page.submit('country-form', { ...RWANDA, reason: REASON, confirmName: 'Older Org' });
    assert.deepEqual(page.message(), { text: 'Country and code format saved.', isError: false });
    assert.equal(page.visibleView(), 'orgs-view');
    assert.throws(() => page.button('org-list', SET_BUTTON));
    assert.match(page.element('org-list').children[0].children.map((c: any) => c.textContent ?? c).join(''), /Rwanda · Compassion Rwanda, version 1/);
    assert.deepEqual([org().country, org().fcp_code_format], ['RW', 'compassion-rw-v1']);
  });

  it('offers Rwanda as the only country, and its format only once the country is chosen', async () => {
    const page = await openSignedInPage(t, 'admin@example.test');
    const offered = (id: string) => page.element(id).children.map((o: any) => o.value);
    assert.deepEqual([offered('org-country'), offered('org-format')], [['', 'RW'], ['', 'none']]);
    page.element('org-country').value = 'RW';
    await page.element('org-country').fire('change');
    assert.deepEqual(offered('org-format'), ['', 'compassion-rw-v1', 'none']);
    // An approved format exists in Rwanda, but not every organization there uses it (D-070).
    assert.equal(page.element('org-format').children[2].textContent, 'This organization does not use an approved format: FCPs cannot be added until one is set');
    assert.match(readFileSync(join(publicDir, 'index.html'), 'utf8'), /<select id="org-format" name="codeFormat" required>/);
    assert.ok(!page.element('org-format').value); // nothing is selected automatically, not even "none"
    const form = { name: 'Form Org', adminEmail: 'alice@example.test', country: 'RW' };
    await page.submit('org-form', { ...form, codeFormat: '' });
    assert.match(page.message().text, /does not use an approved format/);
    await page.submit('org-form', { ...form, codeFormat: 'none' });
    assert.equal(page.message().text, 'Organization created.');
    assert.equal(rows(t.db, 'organizations').find((o) => o.name === 'Form Org')!.fcp_code_format, null);
  });

  it('shows an organization admin why FCPs cannot be added yet, and never offers them the setting', async () => {
    const page = await openSignedInPage(t, 'alice@example.test');
    assert.throws(() => page.button('org-list', SET_BUTTON));
    await page.button('org-list', 'Older Org').fire('click');
    assert.match(page.text('units-format'), /cannot be added/);
    assert.equal(page.element('unit-form').hidden, true);
    page.button('unit-rows', 'Test FCP Alpha');

    await assign();
    await page.element('back').fire('click');
    await page.button('org-list', 'Older Org').fire('click');
    assert.match(page.text('units-format'), /Rwanda.*RW0259/);
    assert.equal(page.element('unit-form').hidden, false);
  });
});
