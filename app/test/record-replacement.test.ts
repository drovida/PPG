import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, beforeEach, describe, it } from 'node:test';
import { openDatabase } from '../src/db.ts';
import { removeTempDir, RWANDA, startTestServer } from './helpers.ts';

// D-065, D-068: an organization and an FCP are never replaced. SQLite's REPLACE removes the old
// row first, and the delete triggers notice that only when the program that does it has turned
// recursive_triggers on. So replacing has its own protection. Synthetic data only.

const NEW_TRIGGERS = ['organizations_no_replace', 'organizations_no_replace_update', 'units_no_replace', 'units_no_replace_update'];
const TABLES = ['users', 'organizations', 'memberships', 'units', 'audit_events', 'sessions'];

/** Every row of every table, with the hidden row number that REPLACE can also conflict on. */
const rows = (db: DatabaseSync, columns = '*') => TABLES.map((t) => db.prepare(`SELECT rowid AS n, ${columns} FROM ${t} ORDER BY rowid`).all().map((r) => ({ ...r })));
const triggers = (db: DatabaseSync) => db.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger' ORDER BY name").all().map((r) => r.name as string);

/** Organization o1 is complete; o2 and the FCP f3 are as an earlier build could leave them. */
function fill(db: DatabaseSync) {
  db.exec(`
    DROP TRIGGER organizations_country_required;
    DROP TRIGGER units_code_required;
    INSERT INTO users VALUES ('u1', 'alice@example.test', 'Alice (synthetic)', 'x', 0, 'x');
    INSERT INTO organizations (id, name, name_key, created_at, created_by, country, fcp_code_format) VALUES
      ('o1', 'Org One', 'org one', 'x', 'u1', 'RW', 'compassion-rw-v1'), ('o2', 'Org Two', 'org two', 'x', 'u1', NULL, NULL);
    INSERT INTO memberships VALUES ('u1', 'o1', 'org_admin', 'x', 'u1');
    INSERT INTO units VALUES ('f1', 'o1', 'FCP One', 'RW9001', 'x', 'u1'), ('f2', 'o1', 'FCP Two', 'TEST-001', 'x', 'u1'), ('f3', 'o1', 'No Code', NULL, 'x', 'u1');
    INSERT INTO audit_events (occurred_at, action) VALUES ('x', 'synthetic.event');
  `);
}

const ppg = openDatabase;
/** Any other program that opens the file, with none of PPG's settings. */
const otherProgram = (file: string) => {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = OFF');
  return db;
};

function using<T>(open: (file: string) => DatabaseSync, file: string, work: (db: DatabaseSync) => T): T {
  const db = open(file);
  try {
    return work(db);
  } finally {
    db.close();
  }
}

describe('organizations and FCPs are never replaced', () => {
  let dir: string;
  let file: string;
  let n = 0;
  before(() => {
    dir = mkdtempSync(join(tmpdir(), 'ppg-replace-'));
  });
  after(() => removeTempDir(dir));
  beforeEach(() => {
    file = join(dir, `records-${++n}.sqlite`);
    using(ppg, file, fill);
  });

  const org = (into: string, values: string) => `INSERT OR REPLACE INTO organizations (${into}name, name_key, created_at, created_by, country) VALUES (${values}, 'x', 'u1', 'RW')`;
  const fcp = (into: string, values: string) => `INSERT OR REPLACE INTO units (${into}organization_id, name, code, created_at, created_by) VALUES (${values}, 'x', 'u1')`;
  const attacks: [string, string][] = [
    ['an organization by its id', org('id, ', "'o1', 'Org One', 'org one'")],
    ['an organization by its name, in another letter case', org('id, ', "'new', 'ORG ONE', 'other key'")],
    ['an organization by its row number', org('rowid, id, ', "1, 'new', 'New', 'new'")],
    ['an organization by renaming another', "UPDATE OR REPLACE organizations SET name = 'Org One', name_key = 'org one' WHERE id = 'o2'"],
    ['an organization by giving another its id', "UPDATE OR REPLACE organizations SET id = 'o1' WHERE id = 'o2'"],
    ['an organization by giving another its row number', "UPDATE OR REPLACE organizations SET rowid = 1 WHERE id = 'o2'"],
    ['an FCP by its id', fcp('id, ', "'f1', 'o1', 'FCP One', 'RW9999'")],
    ['an FCP by its code, in another letter case', fcp('id, ', "'new', 'o2', 'New', 'rw9001'")],
    ['an FCP by its name', fcp('id, ', "'new', 'o1', 'fcp one', 'RW9999'")],
    ['an FCP by its row number', fcp('rowid, id, ', "'1', 'new', 'o1', 'New', 'RW9999'")],
    ['an FCP by renaming another', "UPDATE OR REPLACE units SET name = 'FCP One' WHERE id = 'f2'"],
    ['an FCP by giving another its row number', "UPDATE OR REPLACE units SET rowid = 1 WHERE id = 'f2'"],
    ['an FCP by giving its code to an older FCP without one', "UPDATE OR REPLACE units SET code = 'RW9001' WHERE id = 'f3'"],
  ];
  for (const [what, sql] of attacks) {
    it(`refuses to replace ${what}, from PPG and from any other program, and changes nothing`, () => {
      const original = using(otherProgram, file, rows);
      for (const open of [otherProgram, ppg]) {
        using(open, file, (db) => assert.throws(() => db.exec(sql), /UNIQUE constraint failed: .*never replaced/));
        assert.deepEqual(using(otherProgram, file, rows), original);
      }
    });
  }

  it('refuses the whole statement when only one of its rows would replace a record', () => {
    const original = using(otherProgram, file, rows);
    using(otherProgram, file, (db) =>
      assert.throws(() => db.exec("INSERT OR REPLACE INTO units VALUES ('new', 'o1', 'New', 'RW9002', 'x', 'u1'), ('f1', 'o1', 'FCP One', 'RW9999', 'x', 'u1')"), /never replaced/),
    );
    assert.deepEqual(using(otherProgram, file, rows), original);
  });

  for (const [build, undo] of [
    ['the previous build', NEW_TRIGGERS.map((t) => `DROP TRIGGER ${t};`).join('')],
    [
      'an early build, without name keys, countries or rules',
      `ALTERS DROP INDEX organizations_name_key; DROP INDEX units_code;
       ALTER TABLE organizations DROP COLUMN name_key; ALTER TABLE organizations DROP COLUMN country; ALTER TABLE organizations DROP COLUMN fcp_code_format;`,
    ],
  ]) {
    it(`upgrades a database from ${build} again and again without changing a record`, () => {
      const original = using(otherProgram, file, (db) => {
        db.exec(undo.replace('ALTERS', triggers(db).map((t) => `DROP TRIGGER ${t};`).join('')));
        return rows(db);
      });
      let first: unknown;
      for (let start = 1; start <= 3; start++) {
        const now = using(ppg, file, (db) => {
          assert.deepEqual(NEW_TRIGGERS.filter((t) => !triggers(db).includes(t)), []);
          assert.equal(db.prepare('PRAGMA integrity_check').get()!.integrity_check, 'ok');
          return { rows: rows(db), schema: db.prepare('SELECT type, name, sql FROM sqlite_master ORDER BY name').all() };
        });
        // An upgrade may add empty columns and the name key; what was there stays the same.
        now.rows.forEach((table, t) => table.forEach((row, i) => assert.deepEqual({ ...row, ...original[t][i] }, row)));
        assert.deepEqual(now.rows.map((table) => table.length), original.map((table) => table.length));
        first ??= now;
        assert.deepEqual(now, first);
      }
      using(otherProgram, file, (db) => assert.throws(() => db.exec(attacks[0][1]), /never replaced/));
    });
  }
});

describe('the replacement rules do not stand in the way of normal work', () => {
  it('adds, corrects and completes records, and still explains a duplicate', async () => {
    const t = await startTestServer();
    try {
      const admin = await t.login('admin@example.test');
      const alice = await t.login('alice@example.test');
      const send = async (method: string, path: string, token: string, body: unknown) => {
        const r = await t.api(method, `/api/organizations${path}`, { token, body });
        return [r.status, r.json.error?.message ?? Object.values(r.json as Record<string, { id: string }>)[0].id];
      };
      const addOrg = (name: string) => send('POST', '', admin, { name, adminEmail: 'alice@example.test', ...RWANDA });
      const [, one] = await addOrg('Normal One');
      const [created, two] = await addOrg('Normal Two');
      assert.equal(created, 201);
      assert.deepEqual(await addOrg('NORMAL one'), [409, 'An organization with this name already exists']);

      const addFcp = (id: string, name: string, code: string) => send('POST', `/${id}/units`, alice, { name, code });
      const [, first] = await addFcp(one, 'Same Name', 'RW9001');
      assert.equal((await addFcp(two, 'Same Name', 'RW9002'))[0], 201);
      assert.equal((await addFcp(one, 'Other Name', 'RW9003'))[0], 201);
      const CODE_USED = 'This FCP code is already assigned in PPG and can never be used again';
      const NAME_USED = 'An FCP or branch with this name already exists in this organization';
      assert.deepEqual(await addFcp(two, 'New Name', 'RW9001'), [409, CODE_USED]);
      assert.deepEqual(await addFcp(one, 'Same Name', 'RW9001'), [409, CODE_USED]);
      assert.deepEqual(await addFcp(one, 'same name', 'RW9004'), [409, NAME_USED]);

      const correct = (name: string) => send('PATCH', `/${one}/units/${first}`, alice, { name, reason: 'Synthetic correction' });
      assert.equal((await correct('SAME NAME'))[0], 200);
      assert.equal((await correct('Corrected Name'))[0], 200);
      assert.deepEqual(await correct('other name'), [409, NAME_USED]);

      // An organization from an earlier build, completed once by the platform administrator.
      const older = 'a0000000-0000-4000-8000-000000000001';
      t.withoutRules(
        ['organizations_country_required'],
        `INSERT INTO organizations (id, name, name_key, created_at, created_by) VALUES ('${older}', 'Older', 'older', '2026-12-13T08:00:00.000Z', '${t.users.admin.id}')`,
      );
      assert.deepEqual(await send('POST', `/${older}/country-and-format`, admin, { ...RWANDA, reason: 'Synthetic', confirmName: 'Older' }), [200, older]);

      assert.deepEqual(
        t.db.prepare('SELECT name, code FROM units ORDER BY code').all().map((r) => `${r.code} ${r.name}`),
        ['RW9001 Corrected Name', 'RW9002 Same Name', 'RW9003 Other Name'],
      );
    } finally {
      await t.close();
    }
  });
});
