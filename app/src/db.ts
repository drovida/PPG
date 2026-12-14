import { DatabaseSync } from 'node:sqlite';
import { APPROVED_COUNTRIES } from './countries.ts';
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
-- Every FCP has an official code, and a code once given is never free again, not even after
-- the FCP is phased out (D-065). So an FCP is never deleted or moved, and its code never
-- changes. Only its name can be corrected (D-066).
-- Triggers also cover older databases, where an FCP may still have no code.
CREATE TRIGGER IF NOT EXISTS units_code_required BEFORE INSERT ON units
WHEN NEW.code IS NULL BEGIN SELECT RAISE(ABORT, 'An FCP needs an official code'); END;
CREATE TRIGGER IF NOT EXISTS units_code_fixed BEFORE UPDATE OF organization_id, code ON units
WHEN NEW.organization_id IS NOT OLD.organization_id OR (OLD.code IS NOT NULL AND NEW.code IS NOT OLD.code)
BEGIN SELECT RAISE(ABORT, 'The organization and code of an FCP never change'); END;
CREATE TRIGGER IF NOT EXISTS units_identity_fixed BEFORE UPDATE OF id, created_at, created_by ON units
BEGIN SELECT RAISE(ABORT, 'The identity and creation record of an FCP never change'); END;
CREATE TRIGGER IF NOT EXISTS units_no_delete BEFORE DELETE ON units
BEGIN SELECT RAISE(ABORT, 'An FCP is never deleted'); END;
-- REPLACE removes an FCP without firing the delete trigger, unless the program that does it has
-- turned recursive_triggers on. So every value an FCP can conflict on is checked here as well.
-- The messages start like SQLite's own: the server then reports an ordinary duplicate as always.
CREATE TRIGGER IF NOT EXISTS units_no_replace BEFORE INSERT ON units
WHEN EXISTS (SELECT 1 FROM units WHERE rowid = NEW.rowid OR id = NEW.id OR code = NEW.code
  OR (organization_id = NEW.organization_id AND name = NEW.name))
BEGIN SELECT CASE WHEN EXISTS (SELECT 1 FROM units WHERE code = NEW.code)
  THEN RAISE(ABORT, 'UNIQUE constraint failed: units.code (an FCP is never replaced)')
  ELSE RAISE(ABORT, 'UNIQUE constraint failed: units (an FCP is never replaced)') END; END;
CREATE TRIGGER IF NOT EXISTS units_no_replace_update BEFORE UPDATE ON units
WHEN EXISTS (SELECT 1 FROM units WHERE rowid <> OLD.rowid AND (rowid = NEW.rowid OR id = NEW.id OR code = NEW.code
  OR (organization_id = NEW.organization_id AND name = NEW.name)))
BEGIN SELECT CASE WHEN EXISTS (SELECT 1 FROM units WHERE rowid <> OLD.rowid AND code = NEW.code)
  THEN RAISE(ABORT, 'UNIQUE constraint failed: units.code (an FCP is never replaced)')
  ELSE RAISE(ABORT, 'UNIQUE constraint failed: units (an FCP is never replaced)') END; END;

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

/**
 * How long SQLite itself waits for another program's write to finish. PPG's own writes take
 * milliseconds, so this is generous. It is also short enough for a development server:
 * while SQLite waits, the server cannot answer other requests.
 */
const LOCK_WAIT_MS = 2000;

export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path, { timeout: LOCK_WAIT_MS });
  db.exec('PRAGMA foreign_keys = ON;');
  // INSERT OR REPLACE then also fires the delete triggers, so it cannot remove an FCP silently.
  db.exec('PRAGMA recursive_triggers = ON;');
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  try {
    db.exec(SCHEMA);
    addMissingColumns(db);
    withTransaction(db, () => {
      requireUniqueNameKeys(db);
      requireUniqueCodes(db);
      addCountryAndFormat(db);
    });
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
  // The last two keep REPLACE from removing an organization and its country (see units_no_replace).
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS organizations_name_key ON organizations(name_key);
    CREATE TRIGGER IF NOT EXISTS organizations_name_key_insert BEFORE INSERT ON organizations
    WHEN NEW.name_key IS NULL BEGIN SELECT RAISE(ABORT, 'organizations.name_key is required'); END;
    CREATE TRIGGER IF NOT EXISTS organizations_name_key_update BEFORE UPDATE ON organizations
    WHEN NEW.name_key IS NULL BEGIN SELECT RAISE(ABORT, 'organizations.name_key is required'); END;
    CREATE TRIGGER IF NOT EXISTS organizations_no_replace BEFORE INSERT ON organizations
    WHEN EXISTS (SELECT 1 FROM organizations WHERE rowid = NEW.rowid OR id = NEW.id OR name = NEW.name OR name_key = NEW.name_key)
    BEGIN SELECT RAISE(ABORT, 'UNIQUE constraint failed: organizations (an organization and its country are never replaced)'); END;
    CREATE TRIGGER IF NOT EXISTS organizations_no_replace_update BEFORE UPDATE ON organizations
    WHEN EXISTS (SELECT 1 FROM organizations WHERE rowid <> OLD.rowid
      AND (rowid = NEW.rowid OR id = NEW.id OR name = NEW.name OR name_key = NEW.name_key))
    BEGIN SELECT RAISE(ABORT, 'UNIQUE constraint failed: organizations (an organization and its country are never replaced)'); END;
  `);
}

/**
 * An FCP code is unique across all of PPG, whatever its letter case (D-065). Earlier builds
 * allowed one code in two organizations. No record is ever changed: if a code is used twice,
 * opening stops and a person must decide.
 */
function requireUniqueCodes(db: DatabaseSync): void {
  const clash = db
    .prepare('SELECT group_concat(id) AS ids FROM units WHERE code IS NOT NULL GROUP BY code HAVING COUNT(*) > 1 LIMIT 1')
    .get() as { ids: string } | undefined;
  if (clash) {
    throw new Error(
      `The database was not opened: the FCPs ${clash.ids.split(',').join(' and ')} have the same code. ` +
        'No record was changed. A person must decide which FCP the code belongs to (D-065).',
    );
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS units_code ON units(code)');
}

/**
 * An organization has one country and one approved FCP code format (D-068). A database from an
 * earlier build gets two empty columns here: no country is guessed and no record is checked or
 * changed. Each value can be filled once and then never changes, because FCP codes, which are
 * permanent, depend on it. Which formats are approved is checked by the server (code-formats.ts).
 *
 * The approved countries are checked here as well (D-070), only when a country is entered: an
 * organization from an earlier build is never checked again. These two rules are made anew at
 * every start, so they always follow the list in countries.ts.
 */
function addCountryAndFormat(db: DatabaseSync): void {
  const columns = db.prepare('PRAGMA table_info(organizations)').all() as { name: string }[];
  if (!columns.some((c) => c.name === 'country')) {
    db.exec('ALTER TABLE organizations ADD COLUMN country TEXT; ALTER TABLE organizations ADD COLUMN fcp_code_format TEXT;');
  }
  const approved = APPROVED_COUNTRIES.map((c) => `'${c.code}'`).join(', ');
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS organizations_country_required BEFORE INSERT ON organizations
    WHEN NEW.country IS NULL BEGIN SELECT RAISE(ABORT, 'A new organization needs a country'); END;
    CREATE TRIGGER IF NOT EXISTS organizations_format_needs_country BEFORE UPDATE ON organizations
    WHEN NEW.fcp_code_format IS NOT NULL AND NEW.country IS NULL
    BEGIN SELECT RAISE(ABORT, 'An FCP code format needs a country'); END;
    CREATE TRIGGER IF NOT EXISTS organizations_country_fixed BEFORE UPDATE ON organizations
    WHEN (OLD.country IS NOT NULL AND NEW.country IS NOT OLD.country)
      OR (OLD.fcp_code_format IS NOT NULL AND NEW.fcp_code_format IS NOT OLD.fcp_code_format)
    BEGIN SELECT RAISE(ABORT, 'The country and FCP code format of an organization never change once set'); END;
    CREATE TRIGGER IF NOT EXISTS organizations_country_no_delete BEFORE DELETE ON organizations
    WHEN OLD.country IS NOT NULL BEGIN SELECT RAISE(ABORT, 'An organization with a country is never deleted'); END;
    DROP TRIGGER IF EXISTS organizations_country_approved_insert;
    CREATE TRIGGER organizations_country_approved_insert BEFORE INSERT ON organizations
    WHEN NEW.country NOT IN (${approved})
    BEGIN SELECT RAISE(ABORT, 'PPG is not approved to operate in this country'); END;
    DROP TRIGGER IF EXISTS organizations_country_approved_update;
    CREATE TRIGGER organizations_country_approved_update BEFORE UPDATE ON organizations
    WHEN NEW.country IS NOT OLD.country AND NEW.country NOT IN (${approved})
    BEGIN SELECT RAISE(ABORT, 'PPG is not approved to operate in this country'); END;
  `);
}

export function withTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    // SQLite may have undone it already, for example on a full disk. A second ROLLBACK would hide the cause.
    if (db.isTransaction) db.exec('ROLLBACK');
    throw err;
  }
}

/** SQLITE_BUSY: another program held the write lock for the whole wait, so nothing was written. */
export function isDatabaseBusy(err: unknown): boolean {
  const code = err instanceof Error ? (err as Error & { errcode?: number }).errcode : undefined;
  return code !== undefined && (code & 0xff) === 5;
}

export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/.test(err.message);
}
