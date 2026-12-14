import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { CODE_FORMATS } from '../src/code-formats.ts';
import { APPROVED_COUNTRIES, COUNTRY_CATALOGUE } from '../src/countries.ts';
import { openDatabase } from '../src/db.ts';
import { openSignedInPage } from './browser-page.ts';
import { removeTempDir, startTestServer } from './helpers.ts';

// D-070: the ISO 3166-1 catalogue, the approval to operate in a country and the FCP code formats
// are separate. Only Rwanda is approved. Synthetic data only.

describe('country catalogue and approval', () => {
  it('holds every officially assigned ISO 3166-1 code once, and no other code', () => {
    const codes = COUNTRY_CATALOGUE.map((c) => c.code);
    assert.equal(codes.length, 249);
    assert.deepEqual(codes, [...new Set(codes)].sort());
    assert.ok(COUNTRY_CATALOGUE.every((c) => /^[A-Z]{2}$/.test(c.code) && c.name.trim() === c.name && c.name.length > 2));
    for (const code of ['RW', 'UG', 'KE', 'TW']) assert.ok(codes.includes(code), code);
    // Reserved, private or withdrawn codes that other lists mix in.
    for (const code of ['EU', 'UK', 'UN', 'XK', 'AN', 'AC', 'TA', 'AA', 'ZZ']) assert.ok(!codes.includes(code), code);
    // Fails when a code is added, removed or mistyped. Change it only with a checked ISO update.
    assert.equal(createHash('sha256').update(codes.join(' ')).digest('hex'), 'e1c950d24ceb933ac49eaa44de8d1a7ffb6bf40bfe519a5a99d791cb50332197');
  });

  it('approves Rwanda only, from the catalogue, and approves no format with it', () => {
    assert.deepEqual(APPROVED_COUNTRIES, [{ code: 'RW', name: 'Rwanda' }]);
    assert.ok(APPROVED_COUNTRIES.every((c) => COUNTRY_CATALOGUE.includes(c)));
    assert.deepEqual(CODE_FORMATS.map((f) => [f.id, f.country]), [['compassion-rw-v1', 'RW']]);
  });

  it('the server refuses a new organization in every country of the catalogue except Rwanda', async () => {
    const t = await startTestServer();
    try {
      const token = await t.login('admin@example.test');
      const create = (country: string) =>
        t.api('POST', '/api/organizations', { token, body: { name: `Org ${country}`, adminEmail: 'alice@example.test', country, codeFormat: null } });
      const organizations = () => t.db.prepare('SELECT country FROM organizations').all().map((o) => o.country);
      for (const { code, name } of COUNTRY_CATALOGUE.filter((c) => c.code !== 'RW')) {
        const r = await create(code);
        assert.deepEqual([r.status, r.json.error.message], [400, `PPG is not approved to operate in ${name}`]);
      }
      assert.deepEqual(organizations(), []);
      assert.equal((await create('RW')).status, 201);
      assert.deepEqual(organizations(), ['RW']);
    } finally {
      await t.close();
    }
  });
});

describe('the database allows approved countries only', () => {
  const rows = (db: DatabaseSync) =>
    ['users', 'organizations', 'memberships', 'units', 'audit_events'].map((t) => db.prepare(`SELECT rowid AS n, * FROM ${t} ORDER BY rowid`).all().map((r) => ({ ...r })));

  /** As an earlier build could leave it: one organization without a country, one in Rwanda, one in Uganda. */
  async function withDatabase(work: (file: string) => void | Promise<void>) {
    const dir = mkdtempSync(join(tmpdir(), 'ppg-approval-'));
    try {
      const file = join(dir, 'countries.sqlite');
      const db = openDatabase(file);
      db.exec(`
        DROP TRIGGER organizations_country_required;
        DROP TRIGGER organizations_country_approved_insert; DROP TRIGGER organizations_country_approved_update;
        INSERT INTO users VALUES ('u1', 'earlier@example.test', 'Earlier (synthetic)', 'x', 0, 'x');
        INSERT INTO organizations (id, name, name_key, created_at, created_by, country) VALUES
          ('none', 'No Country', 'no country', 'x', 'u1', NULL), ('rw', 'In Rwanda', 'in rwanda', 'x', 'u1', 'RW'), ('ug', 'In Uganda', 'in uganda', 'x', 'u1', 'UG');
        INSERT INTO memberships VALUES ('u1', 'ug', 'org_admin', 'x', 'u1');
        INSERT INTO units VALUES ('f1', 'none', 'Older FCP', 'TEST-001', 'x', 'u1'), ('f2', 'ug', 'Uganda FCP', 'TEST-002', 'x', 'u1');
        INSERT INTO audit_events (occurred_at, action) VALUES ('x', 'synthetic.event');
      `);
      db.close();
      await work(file);
    } finally {
      await removeTempDir(dir);
    }
  }

  const insert = (country: string, verb = 'INSERT') =>
    `${verb} INTO organizations (id, name, name_key, created_at, created_by, country) VALUES ('new', 'New', 'new', 'x', 'u1', ${country})`;
  const REFUSED = [
    ...["'UG'", "'KE'", "'ZZ'", "'rw'", "'RW '", "''", '1', "x'5257'"].map((country) => insert(country)),
    insert("'UG'", 'INSERT OR REPLACE'),
    insert("'UG'", 'INSERT OR IGNORE'),
    "UPDATE organizations SET country = 'UG' WHERE id = 'none'",
    "UPDATE OR IGNORE organizations SET country = 'KE' WHERE id = 'none'",
    "UPDATE OR REPLACE organizations SET country = 'ZZ' WHERE id = 'none'",
  ];

  it('refuses any other country from any program, and changes nothing', () =>
    withDatabase((file) => {
      openDatabase(file).close();
      const db = new DatabaseSync(file); // any other program, with none of PPG's settings
      try {
        db.exec('PRAGMA foreign_keys = OFF');
        const original = rows(db);
        for (const sql of REFUSED) {
          assert.throws(() => db.exec(sql), /PPG is not approved to operate in this country/, sql);
          assert.deepEqual(rows(db), original);
        }
        db.exec(insert("'RW'"));
        db.exec("UPDATE organizations SET country = 'RW' WHERE id = 'none'");
      } finally {
        db.close();
      }
    }));

  it('upgrades again and again without changing, checking or removing a record, and restores a removed rule', () =>
    withDatabase((file) => {
      const before = new DatabaseSync(file);
      const original = rows(before);
      before.close();
      for (let start = 1; start <= 3; start++) {
        const db = openDatabase(file);
        try {
          assert.deepEqual(rows(db), original);
          assert.equal(db.prepare('PRAGMA integrity_check').get()!.integrity_check, 'ok');
          assert.throws(() => db.exec(insert("'UG'")), /not approved/);
          db.exec("UPDATE organizations SET created_at = created_at WHERE id = 'ug'"); // an older organization is not checked again
          db.exec('DROP TRIGGER organizations_country_approved_insert');
        } finally {
          db.close();
        }
      }
    }));
});

describe('an organization that an earlier build created in another country', () => {
  it('stays as it is and readable, cannot add FCPs, and is shown with its own country code', async () => {
    const t = await startTestServer();
    try {
      const id = 'a0000000-0000-4000-8000-000000000001';
      t.db.exec(`
        DROP TRIGGER organizations_country_approved_insert;
        INSERT INTO organizations (id, name, name_key, created_at, created_by, country) VALUES ('${id}', 'In Uganda', 'in uganda', 'x', '${t.users.admin.id}', 'UG');
        INSERT INTO memberships VALUES ('${t.users.alice.id}', '${id}', 'org_admin', 'x', '${t.users.admin.id}');
      `);
      const token = await t.login('alice@example.test');
      assert.equal((await t.api('GET', `/api/organizations/${id}/units`, { token })).status, 200);
      const added = await t.api('POST', `/api/organizations/${id}/units`, { token, body: { name: 'New FCP', code: 'RW0259' } });
      assert.deepEqual([added.status, added.json.error.code], [409, 'code_format_missing']);
      const page = await openSignedInPage(t, 'alice@example.test');
      await page.button('org-list', 'In Uganda').fire('click');
      assert.match(page.text('units-format'), /^UG · New FCPs cannot be added/);
    } finally {
      await t.close();
    }
  });
});
