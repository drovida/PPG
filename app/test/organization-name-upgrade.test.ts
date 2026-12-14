import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, describe, it } from 'node:test';
import { openDatabase } from '../src/db.ts';
import { removeTempDir } from './helpers.ts';

// D-052: a database file created by an earlier Feature 01 build has no
// organizations.name_key. Opening it must add the key without changing any name,
// and must stop if two existing names differ only in letter case. Synthetic data only.
describe('organization name upgrade for an existing development database', () => {
  let dir: string;
  before(() => {
    dir = mkdtempSync(join(tmpdir(), 'ppg-name-upgrade-'));
  });
  after(() => removeTempDir(dir));

  function legacyDatabase(fileName: string, names: string[]): string {
    const file = join(dir, fileName);
    const db = new DatabaseSync(file);
    db.exec(`
      CREATE TABLE users (
        id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL, is_platform_admin INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
      CREATE TABLE organizations (
        id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, created_at TEXT NOT NULL,
        created_by TEXT NOT NULL REFERENCES users(id));
      INSERT INTO users VALUES ('u1', 'admin@example.test', 'Admin (synthetic)', 'x', 1, '2026-11-30T00:00:00.000Z');
    `);
    const insert = db.prepare("INSERT INTO organizations VALUES (?, ?, '2026-11-30T00:00:00.000Z', 'u1')");
    names.forEach((name, i) => insert.run(`org-${i + 1}`, name));
    db.close();
    return file;
  }

  const columns = (db: DatabaseSync): string[] =>
    (db.prepare('PRAGMA table_info(organizations)').all() as { name: string }[]).map((c) => c.name);

  it('keeps every name unchanged and then refuses a name that differs only in letter case', () => {
    const file = legacyDatabase('clean.sqlite', ['Paroisse Bénie', 'Grace Church']);
    const db = openDatabase(file);
    try {
      const rows = db.prepare('SELECT id, name, created_at, created_by FROM organizations ORDER BY id').all();
      assert.deepEqual(
        rows.map((r) => ({ ...r })),
        [
          { id: 'org-1', name: 'Paroisse Bénie', created_at: '2026-11-30T00:00:00.000Z', created_by: 'u1' },
          { id: 'org-2', name: 'Grace Church', created_at: '2026-11-30T00:00:00.000Z', created_by: 'u1' },
        ],
      );
      const { name_key } = db.prepare("SELECT name_key FROM organizations WHERE id = 'org-1'").get() as { name_key: string };
      assert.throws(
        () => db.prepare('INSERT INTO organizations (id, name, name_key, created_at, created_by, country) VALUES (?, ?, ?, ?, ?, ?)').run('org-3', 'PAROISSE BÉNIE', name_key, 'x', 'u1', 'RW'),
        /UNIQUE constraint failed/,
      );
    } finally {
      db.close();
    }
    // Opening again is a no-op.
    const again = openDatabase(file);
    try {
      assert.equal((again.prepare('SELECT COUNT(*) AS n FROM organizations').get() as { n: number }).n, 2);
    } finally {
      again.close();
    }
  });

  it('stops with a clear message, and changes nothing, when two existing names clash', () => {
    const file = legacyDatabase('clash.sqlite', ['Paroisse Bénie', 'PAROISSE BÉNIE', 'Grace Church']);
    assert.throws(
      () => openDatabase(file),
      (err: Error) => /differ only in letter case/.test(err.message) && err.message.includes('org-1') && err.message.includes('org-2') && !err.message.includes('org-3'),
    );
    const db = new DatabaseSync(file);
    try {
      const names = (db.prepare('SELECT name FROM organizations ORDER BY id').all() as { name: string }[]).map((r) => r.name);
      assert.deepEqual(names, ['Paroisse Bénie', 'PAROISSE BÉNIE', 'Grace Church']);
      assert.ok(!columns(db).includes('name_key'), 'the upgrade must be undone completely');
    } finally {
      db.close();
    }
  });
});
