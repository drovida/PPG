import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { openDatabase } from '../src/db.ts';
import { recordAudit } from '../src/store.ts';
import { removeTempDir } from './helpers.ts';

// A database file created by the first Feature 01 build has no audit_events.actor_role.
// Opening it must add the column without changing any existing audit row.
describe('audit table upgrade for an existing development database', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ppg-audit-upgrade-'));
  const file = join(dir, 'legacy.sqlite');
  after(() => removeTempDir(dir));

  it('adds actor_role, keeps old rows unchanged and stays append-only', () => {
    const legacy = new DatabaseSync(file);
    legacy.exec(`
      CREATE TABLE audit_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT, occurred_at TEXT NOT NULL, actor_user_id TEXT,
        organization_id TEXT, action TEXT NOT NULL, target_type TEXT, target_id TEXT, details TEXT);
      CREATE TRIGGER audit_events_no_update BEFORE UPDATE ON audit_events
      BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
      CREATE TRIGGER audit_events_no_delete BEFORE DELETE ON audit_events
      BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;
      INSERT INTO audit_events (occurred_at, actor_user_id, action) VALUES ('2026-11-30T00:00:00.000Z', 'legacy-user', 'legacy.event');
    `);
    legacy.close();

    const db = openDatabase(file);
    try {
      const old = db.prepare("SELECT occurred_at, actor_user_id, actor_role FROM audit_events WHERE action = 'legacy.event'").get() as Record<string, unknown>;
      assert.deepEqual({ ...old }, { occurred_at: '2026-11-30T00:00:00.000Z', actor_user_id: 'legacy-user', actor_role: null });

      recordAudit(db, { actorUserId: null, organizationId: null, action: 'upgrade.test' });
      assert.equal((db.prepare('SELECT COUNT(*) AS n FROM audit_events').get() as { n: number }).n, 2);

      assert.throws(() => db.exec("UPDATE audit_events SET actor_role = 'member'"), /append-only/);
      assert.throws(() => db.exec("INSERT INTO audit_events (occurred_at, action, actor_role) VALUES ('x', 'y', 'owner')"), /CHECK/);
      // Opening again is a no-op.
      db.close();
      openDatabase(file).close();
    } finally {
      if (db.isOpen) db.close();
    }
  });
});
