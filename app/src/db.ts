import { DatabaseSync } from 'node:sqlite';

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
`;

export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  addMissingColumns(db);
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
