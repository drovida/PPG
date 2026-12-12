import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, beforeEach, describe, it } from 'node:test';
import { openDatabase } from '../src/db.ts';
import { recordAudit } from '../src/store.ts';
import { removeTempDir } from './helpers.ts';

// BR-AUD-03: audit events can be added, never changed, replaced, removed or slipped in
// between older ones. SQLite's REPLACE removes the old row without firing a delete
// trigger, so it needs its own protection. Synthetic events only.
describe('the audit trail cannot be rewritten', () => {
  let dir: string;
  let file: string;
  let n = 0;
  before(() => {
    dir = mkdtempSync(join(tmpdir(), 'ppg-append-only-'));
  });
  after(() => removeTempDir(dir));
  beforeEach(() => {
    file = join(dir, `audit-${++n}.sqlite`);
    const db = openDatabase(file);
    try {
      for (const action of ['event.one', 'event.two', 'event.three']) recordAudit(db, { actorUserId: null, organizationId: null, action });
    } finally {
      db.close();
    }
  });

  const rows = (db: DatabaseSync) => db.prepare('SELECT * FROM audit_events ORDER BY id').all().map((r) => ({ ...r }));

  const attempts: [string, string][] = [
    ['replace the first event', "INSERT OR REPLACE INTO audit_events (id, occurred_at, action) VALUES (1, 'x', 'forged')"],
    ['replace the newest event', "REPLACE INTO audit_events (id, occurred_at, action) VALUES (3, 'x', 'forged')"],
    ['replace every event from a query', "INSERT OR REPLACE INTO audit_events (id, occurred_at, action) SELECT id, 'x', 'forged' FROM audit_events"],
    ['change an event through a conflict rule', "INSERT INTO audit_events (id, occurred_at, action) VALUES (2, 'x', 'forged') ON CONFLICT (id) DO UPDATE SET action = 'forged'"],
    ['move an event onto another one', 'UPDATE OR REPLACE audit_events SET id = 1 WHERE id = 2'],
    ['add an event before the first one', "INSERT INTO audit_events (id, occurred_at, action) VALUES (0, 'x', 'forged')"],
    ['add an event with a negative number', "INSERT INTO audit_events (id, occurred_at, action) VALUES (-1, 'x', 'forged')"],
    ['change an event', "UPDATE audit_events SET action = 'forged' WHERE id = 1"],
    ['delete an event', 'DELETE FROM audit_events WHERE id = 1'],
  ];

  for (const [what, sql] of attempts) {
    it(`refuses to ${what}, with and without the application's own code`, () => {
      // The second connection stands for any other program that opens the database file.
      for (const open of [openDatabase, (path: string) => new DatabaseSync(path)]) {
        const db = open(file);
        try {
          const before = rows(db);
          assert.equal(before.length, 3);
          assert.throws(() => db.exec(sql), /append-only/);
          assert.deepEqual(rows(db), before);
        } finally {
          db.close();
        }
      }
    });
  }

  it('refuses to slip an event into a gap between older ones', () => {
    const db = openDatabase(file);
    try {
      db.exec("INSERT INTO audit_events (id, occurred_at, action) VALUES (10, 'x', 'event.ten')");
      assert.throws(() => db.exec("INSERT INTO audit_events (id, occurred_at, action) VALUES (5, 'x', 'forged')"), /append-only/);
      assert.equal(rows(db).length, 4);
    } finally {
      db.close();
    }
  });

  it('refuses a negative number also when the audit trail is still empty', () => {
    const db = openDatabase(':memory:');
    try {
      assert.throws(() => db.exec("INSERT INTO audit_events (id, occurred_at, action) VALUES (-1, 'x', 'forged')"), /append-only/);
      recordAudit(db, { actorUserId: null, organizationId: null, action: 'event.first' });
      assert.deepEqual(rows(db).map((r) => r.id), [1]);
    } finally {
      db.close();
    }
  });

  it('still records new events, in order, after refused attempts', () => {
    const db = openDatabase(file);
    try {
      for (const [, sql] of attempts) assert.throws(() => db.exec(sql));
      recordAudit(db, { actorUserId: null, organizationId: null, action: 'event.four' });
      recordAudit(db, { actorUserId: null, organizationId: null, action: 'event.five' });
      assert.deepEqual(rows(db).map((r) => [r.id, r.action]), [[1, 'event.one'], [2, 'event.two'], [3, 'event.three'], [4, 'event.four'], [5, 'event.five']]);
    } finally {
      db.close();
    }
  });

  it('protects a database from an earlier build as soon as it is opened', () => {
    const old = new DatabaseSync(file);
    old.exec('DROP TRIGGER IF EXISTS audit_events_no_replace; DROP TRIGGER IF EXISTS audit_events_in_order;');
    const before = rows(old);
    old.close();
    const db = openDatabase(file);
    try {
      assert.deepEqual(rows(db), before);
      assert.throws(() => db.exec(attempts[0][1]), /append-only/);
    } finally {
      db.close();
    }
  });
});
