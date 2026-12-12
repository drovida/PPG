import { DatabaseSync } from 'node:sqlite';
import { nameKey } from './validation.ts';

// Every organization-owned table carries organization_id. Units (FCPs / branches)
// can only be reached through queries that also filter on organization_id
// (see store.ts). The audit table is append-only at the database level.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id                TEXT PRIMARY KEY,
  email             TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name      TEXT NOT NULL,
  password_hash     TEXT NOT NULL,
  is_platform_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_platform_admin IN (0, 1)),
  created_at        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organizations (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS memberships (
  user_id         TEXT NOT NULL REFERENCES users(id),
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  role            TEXT NOT NULL CHECK (role IN ('org_admin', 'member')),
  created_at      TEXT NOT NULL,
  created_by      TEXT NOT NULL REFERENCES users(id),
  PRIMARY KEY (user_id, organization_id)
);

CREATE TABLE IF NOT EXISTS units (
  id              TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  name            TEXT NOT NULL COLLATE NOCASE,
  code            TEXT COLLATE NOCASE,
  created_at      TEXT NOT NULL,
  created_by      TEXT NOT NULL REFERENCES users(id),
  UNIQUE (organization_id, name),
  UNIQUE (organization_id, code)
);
CREATE INDEX IF NOT EXISTS units_by_organization ON units(organization_id);

CREATE TABLE IF NOT EXISTS audit_events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  occurred_at     TEXT NOT NULL,
  actor_user_id   TEXT,
  actor_role      TEXT CHECK (actor_role IN ('platform_admin', 'org_admin', 'member')),
  organization_id TEXT,
  action          TEXT NOT NULL,
  target_type     TEXT,
  target_id       TEXT,
  details         TEXT
);
CREATE TRIGGER IF NOT EXISTS audit_events_no_update BEFORE UPDATE ON audit_events
BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_events_no_delete BEFORE DELETE ON audit_events
BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
-- INSERT OR REPLACE removes the old row without firing the delete trigger above.
CREATE TRIGGER IF NOT EXISTS audit_events_no_replace BEFORE INSERT ON audit_events
WHEN EXISTS (SELECT 1 FROM audit_events WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
-- A new event is always the last one: it cannot be slipped in before an older event.
CREATE TRIGGER IF NOT EXISTS audit_events_in_order AFTER INSERT ON audit_events
WHEN NEW.id < 1 OR NEW.id < (SELECT MAX(id) FROM audit_events)
BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
`;

export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  try {
    db.exec(SCHEMA);
    addMissingColumns(db);
    withTransaction(db, () => requireUniqueNameKeys(db));
  } catch (err) {
    db.close();
    throw err;
  }
  return db;
}

/**
 * Brings a database created by an earlier build up to date. Columns are only added;
 * existing rows are never changed (older audit events keep actor_role NULL = not recorded).
 */
function addMissingColumns(db: DatabaseSync): void {
  const auditColumns = db.prepare('PRAGMA table_info(audit_events)').all() as { name: string }[];
  if (!auditColumns.some((c) => c.name === 'actor_role')) {
    db.exec(
      "ALTER TABLE audit_events ADD COLUMN actor_role TEXT CHECK (actor_role IN ('platform_admin', 'org_admin', 'member'))",
    );
  }
}

/**
 * Organization names are unique regardless of letter case (D-052). The rule is enforced on
 * name_key, the comparison form of the name. A database from an earlier build gets the
 * column and its keys here. No name is ever changed: if two existing names clash, opening
 * stops, nothing is kept, and a person must decide which organization to rename.
 */
function requireUniqueNameKeys(db: DatabaseSync): void {
  const columns = db.prepare('PRAGMA table_info(organizations)').all() as { name: string }[];
  if (!columns.some((c) => c.name === 'name_key')) {
    db.exec('ALTER TABLE organizations ADD COLUMN name_key TEXT');
    const idByKey = new Map<string, string>();
    const setKey = db.prepare('UPDATE organizations SET name_key = ? WHERE id = ?');
    for (const org of db.prepare('SELECT id, name FROM organizations ORDER BY id').all() as { id: string; name: string }[]) {
      const key = nameKey(org.name);
      const other = idByKey.get(key);
      if (other) {
        throw new Error(
          `The database was not opened: the names of organizations ${other} and ${org.id} differ only in letter case. ` +
            'Nothing was changed. One of them must be renamed first (D-052).',
        );
      }
      idByKey.set(key, org.id);
      setKey.run(key, org.id);
    }
  }
  // SQLite cannot add a NOT NULL column to a table with rows, so triggers require the key.
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS organizations_name_key ON organizations(name_key);
    CREATE TRIGGER IF NOT EXISTS organizations_name_key_insert BEFORE INSERT ON organizations
    WHEN NEW.name_key IS NULL BEGIN SELECT RAISE(ABORT, 'organizations.name_key is required'); END;
    CREATE TRIGGER IF NOT EXISTS organizations_name_key_update BEFORE UPDATE ON organizations
    WHEN NEW.name_key IS NULL BEGIN SELECT RAISE(ABORT, 'organizations.name_key is required'); END;
  `);
}

export function withTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/.test(err.message);
}
