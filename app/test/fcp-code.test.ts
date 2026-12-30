import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, describe, it } from 'node:test';
import { CODE_FORMATS } from '../src/code-formats.ts';
import { publicDir } from '../src/config.ts';
import { openDatabase } from '../src/db.ts';
import { validCode } from '../src/validation.ts';
import { openSignedInPage } from './browser-page.ts';
import { onPostgres, refusedToPpg, removeTempDir, RWANDA, startTestServer, words } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// D-065: every FCP has an official code assigned by the responsible organization. PPG never
// invents one. A code is unique across all of PPG, and once given it is never free again.
// Synthetic data only.

// A good code with one of these before it, and with one after it: space, tab, every line break
// (LF, CR, CRLF, U+0085, U+2028, U+2029), no-break space, the zero-width characters, byte-order mark.
const AROUND = [' ', '\t', '\n', '\r', '\r\n', '\u0085', '\u2028', '\u2029', '\u00A0', '\u200B', '\u200C', '\u200D', '\u2060', '\uFEFF']
  .flatMap((c) => [`${c}RW0258`, `RW0258${c}`]);

describe('official FCP codes', () => {
  let t: TestServer;
  let alice: string;
  let bob: string;
  let orgA: string;
  let orgB: string;
  before(async () => {
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    bob = await t.login('bob@example.test');
    const org = async (name: string, adminEmail: string) =>
      (await t.api('POST', '/api/organizations', { token: admin, body: { name, adminEmail, ...RWANDA } })).json.organization.id;
    orgA = await org('Code Org A', 'alice@example.test');
    orgB = await org('Code Org B', 'bob@example.test');
    assert.equal((await add({ name: 'First FCP', code: 'RW9001' })).status, 201);
  });
  after(async () => {
    await t.close();
  });

  const add = (body: unknown, org = orgA, token = alice) => t.api('POST', `/api/organizations/${org}/units`, { token, body });
  const count = (table: string) => (t.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
  const first = () => ({ ...t.db.prepare("SELECT * FROM units WHERE code = 'RW9001'").get() }) as Record<string, string>;

  for (const [label, body] of [
    ['no code', { name: 'No Code FCP' }],
    ['an empty code', { name: 'No Code FCP', code: '' }],
    ['a code of spaces only', { name: 'No Code FCP', code: '   ' }],
    ['a null code', { name: 'No Code FCP', code: null }],
  ] as const) {
    it(`refuses an FCP with ${label}, saves nothing and invents nothing`, async () => {
      const before = [count('units'), count('audit_events')];
      const r = await add(body);
      assert.equal(r.status, 400);
      assert.equal(r.json.error.code, 'invalid_field');
      assert.match(r.json.error.message, /code is required/);
      assert.deepEqual([count('units'), count('audit_events')], before);
    });
  }

  it('stores exactly the code that was entered, and records it in the audit trail', async () => {
    const r = await add({ name: 'Second FCP', code: 'RW9002' });
    assert.equal(r.status, 201);
    assert.equal(r.json.unit.code, 'RW9002');
    const audit = t.db.prepare("SELECT details FROM audit_events WHERE action = 'unit.created' AND target_id = ?").get(r.json.unit.id) as { details: string };
    assert.deepEqual(JSON.parse(audit.details), { name: 'Second FCP', code: 'RW9002' });
  });

  it('refuses a code that is already used anywhere in PPG, and saves nothing', async () => {
    const before = [count('units'), count('audit_events')];
    const own = await add({ name: 'Another FCP', code: 'RW9001' });
    const other = await add({ name: 'FCP of B', code: 'RW9001' }, orgB, bob);
    assert.equal(own.status, 409);
    assert.match(own.json.error.message, /code is already assigned/);
    // Word for word the same answer: it never says whose code it is.
    assert.deepEqual([other.status, other.json], [own.status, own.json]);
    assert.deepEqual([count('units'), count('audit_events')], before);
  });

  // D-067: a Rwanda FCP code is exactly RW and four digits. A longer one is a child code:
  // the FCP code followed by the identifier of one child.
  it('accepts a Rwanda FCP code and keeps every zero, in the record, the list and the audit trail', async () => {
    for (const code of ['RW0259', 'RW0007', 'RW0100']) {
      const r = await add({ name: `FCP ${code}`, code });
      assert.equal(r.status, 201);
      const saved = t.db.prepare('SELECT code FROM units WHERE id = ?').get(r.json.unit.id) as { code: string };
      const audit = t.db.prepare("SELECT details FROM audit_events WHERE action = 'unit.created' AND target_id = ?").get(r.json.unit.id) as { details: string };
      const listed = (await t.api('GET', `/api/organizations/${orgA}/units`, { token: alice })).json.units.find((u: { id: string }) => u.id === r.json.unit.id);
      assert.deepEqual([r.json.unit.code, saved.code, JSON.parse(audit.details).code, listed.code], [code, code, code, code]);
    }
    // The same code stays taken for every organization.
    assert.equal((await add({ name: 'Copy in A', code: 'RW0259' })).status, 409);
    assert.equal((await add({ name: 'Copy in B', code: 'RW0259' }, orgB, bob)).status, 409);
  });

  for (const code of ['RW025900006', 'RW0259-00006', 'RW0259.00006', 'RW0259_00006', 'rw025900006', 'RW031', 'RW02590', 'RW-0259', 'RW', 'RWABCD', 'rw0258', 'Rw0258', '0258', 'KE0012', 'TEST-004', 'XRW025900006', 'has spaces']) {
    it(`refuses ${code}: it is not a Rwanda FCP code. Saves nothing and does not repeat it`, async () => {
      const before = [count('units'), count('audit_events')];
      const r = await add({ name: 'Not an FCP code', code });
      assert.equal(r.status, 400);
      assert.equal(r.json.error.code, 'invalid_field');
      assert.match(r.json.error.message, /child code/);
      if (code.length > 2) assert.ok(!JSON.stringify(r.json).includes(code));
      assert.deepEqual([count('units'), count('audit_events')], before);
    });
  }

  // D-067: PPG never trims a code. RW0258 is free here, so a trimmed copy would be accepted.
  for (const code of [...AROUND, 'RW 0258', 'RW\uFF10\uFF12\uFF15\uFF18', 258]) {
    it(`refuses ${JSON.stringify(code)} instead of changing it. Saves nothing and does not repeat it`, async () => {
      const before = [count('units'), count('audit_events')];
      const r = await add({ name: 'Changed code', code });
      assert.equal(r.status, 400);
      assert.equal(r.json.error.code, 'invalid_field');
      assert.ok(!JSON.stringify(r.json).includes('0258'));
      assert.deepEqual([count('units'), count('audit_events')], before);
    });
  }

  it('keeps an FCP that already has another form of code: shown as it is, and its name can be corrected', async () => {
    t.withoutRules([], "INSERT INTO units SELECT 'f0000000-0000-4000-8000-000000000001', organization_id, 'Earlier FCP', 'RW099900001', created_at, created_by FROM units WHERE code = 'RW9001'");
    const path = `/api/organizations/${orgA}/units/f0000000-0000-4000-8000-000000000001`;
    assert.equal((await t.api('GET', path, { token: alice })).json.unit.code, 'RW099900001');
    const r = await t.api('PATCH', path, { token: alice, body: { name: 'Earlier FCP 1', reason: 'Typing mistake' } });
    assert.deepEqual([r.status, r.json.unit.code], [200, 'RW099900001']);
  });

  it('checks the code in the form by the same rule as the server', async () => {
    const page = await openSignedInPage(t, 'alice@example.test');
    await page.button('org-list', 'Code Org A').fire('click');
    const inForm = new RegExp(`^(?:${page.element('unit-new-code').pattern})$`, 'v'); // how a browser reads the attribute
    for (const code of ['RW0259', 'RW0007', '0007', 'KE0012', 'TEST-004', 'XRW1', 'R', 'RW025900006', 'RW0259-00006', 'RW025', 'RW', 'rw0259', 'rW0259', 'has spaces', ...AROUND]) {
      let onServer = true;
      try {
        validCode(code, CODE_FORMATS[0]);
      } catch {
        onServer = false;
      }
      assert.equal(inForm.test(code), onServer, code);
    }
  });

  it('still allows the same FCP name in another organization, with its own code', async () => {
    assert.equal((await add({ name: 'First FCP', code: 'RW9101' }, orgB, bob)).status, 201);
    assert.equal((await add({ name: 'first fcp', code: 'RW9099' })).json.error.message, 'An FCP or branch with this name already exists in this organization');
  });

  const NEW = '99999999-0000-4000-8000-000000000001';
  for (const [what, sql, told = /FCP/] of [
    ['deleting the FCP', "DELETE FROM units WHERE code = 'RW9001'"],
    ['changing its code', "UPDATE units SET code = 'OTHER-1' WHERE code = 'RW9001'"],
    ['clearing its code', "UPDATE units SET code = NULL WHERE code = 'RW9001'"],
    ['moving it to another organization', "UPDATE units SET organization_id = 'ORG_B' WHERE code = 'RW9001'"],
    [
      'replacing the FCP',
      "INSERT OR REPLACE INTO units (id, organization_id, name, code, created_at, created_by) SELECT 'new', organization_id, 'Taken Over', code, created_at, created_by FROM units WHERE code = 'RW9001'",
    ],
    [
      'adding an FCP without a code',
      `INSERT INTO units (id, organization_id, name, code, created_at, created_by) SELECT '${NEW}', organization_id, 'No Code', NULL, created_at, created_by FROM units WHERE code = 'RW9001'`,
      words(/FCP/, /null value in column "code"/),
    ],
    ['changing its identity', `UPDATE units SET id = '${NEW}' WHERE code = 'RW9001'`],
    ['changing its creation date', "UPDATE units SET created_at = '2026-12-01T00:00:00.000Z' WHERE code = 'RW9001'"],
    ['changing who created it', `UPDATE units SET created_by = '${NEW}' WHERE code = 'RW9001'`],
  ] as [what: string, sql: string, told?: RegExp][]) {
    it(`the database itself refuses ${what}`, () => {
      const before = [first(), count('units')];
      const statement = sql.replace('ORG_B', orgB);
      refusedToPpg(statement);
      // PostgreSQL has no rule against deleting: only the right is missing, and a superuser needs none.
      if (!onPostgres || !sql.startsWith('DELETE')) assert.throws(() => t.db.exec(statement), told);
      assert.deepEqual([first(), count('units')], before);
    });
  }

  it('asks for the code in the form and no longer calls it optional', () => {
    const form = readFileSync(join(publicDir, 'index.html'), 'utf8').match(/<form id="unit-form"[\s\S]*?<\/form>/)![0];
    assert.match(form, / name="code" required/);
    assert.doesNotMatch(form, /optional/i);
  });

  it('tells the user when the code is missing or already used', async () => {
    const page = await openSignedInPage(t, 'alice@example.test');
    await page.button('org-list', 'Code Org A').fire('click');
    const before = count('units');
    await page.submit('unit-form', { name: 'Form FCP', code: ' ' });
    assert.match(page.message().text, /code is required/);
    assert.equal(page.message().isError, true);
    await page.submit('unit-form', { name: 'Form FCP', code: 'RW9001' });
    assert.match(page.message().text, /code is already assigned/);
    assert.equal(count('units'), before);
  });

  /** A database from a build in which a code was optional and unique only within its organization. */
  async function withOlderDatabase(rows: string, check: (file: string) => void) {
    const dir = mkdtempSync(join(tmpdir(), 'ppg-fcp-code-'));
    try {
      const file = join(dir, 'older.sqlite');
      const old = new DatabaseSync(file);
      old.exec(`
        CREATE TABLE units (
          id TEXT PRIMARY KEY, organization_id TEXT NOT NULL, name TEXT NOT NULL COLLATE NOCASE, code TEXT COLLATE NOCASE,
          created_at TEXT NOT NULL, created_by TEXT NOT NULL, UNIQUE (organization_id, name), UNIQUE (organization_id, code));
        INSERT INTO units VALUES ${rows};
      `);
      old.close();
      check(file);
    } finally {
      await removeTempDir(dir);
    }
  }
  const CREATED = "'2026-11-30T00:00:00.000Z', 'u1'";
  const records = (db: DatabaseSync) => db.prepare('SELECT * FROM units ORDER BY id').all().map((r) => ({ ...r }));
  const recordsIn = (file: string) => {
    const db = new DatabaseSync(file);
    try {
      return records(db);
    } finally {
      db.close();
    }
  };

  it('opens an older database without changing a record, then refuses codes used in any organization', () =>
    withOlderDatabase(`('f1', 'o1', 'Older FCP', NULL, ${CREATED}), ('f2', 'o2', 'Other FCP', NULL, ${CREATED}), ('f3', 'o1', 'Coded FCP', 'OLD-1', ${CREATED})`, (file) => {
      const before = recordsIn(file);
      const db = openDatabase(file);
      try {
        assert.deepEqual(records(db), before);
        assert.throws(() => db.exec("DELETE FROM units WHERE id = 'f1'"), /FCP/);
        db.exec('PRAGMA foreign_keys = OFF'); // only the code rule is tested here
        assert.throws(() => db.exec(`INSERT INTO units VALUES ('f4', 'o2', 'New FCP', 'old-1', ${CREATED})`), /UNIQUE constraint failed: units\.code/);
      } finally {
        db.close();
      }
    }));

  it('does not open an older database in which two organizations use one code, and changes no record', () =>
    withOlderDatabase(`('f1', 'o1', 'FCP One', 'SAME-1', ${CREATED}), ('f2', 'o2', 'FCP Two', 'same-1', ${CREATED})`, (file) => {
      const before = recordsIn(file);
      for (let i = 0; i < 2; i++) {
        assert.throws(
          () => openDatabase(file),
          (err: Error) => /f1/.test(err.message) && /f2/.test(err.message) && /D-065/.test(err.message),
        );
      }
      assert.deepEqual(recordsIn(file), before);
    }));
});
