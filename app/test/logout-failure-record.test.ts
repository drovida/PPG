import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { checkFailureRecord } from '../src/failure-record.ts';
import { removeTempDir, startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// D-054: when the audit event of a logout cannot be saved, the session ends anyway, the failure is
// recorded separately, and the user is told the truth. Synthetic data only.
describe('logout when the audit trail fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ppg-logout-'));
  const servers: TestServer[] = [];
  after(async () => {
    for (const s of servers) await s.close();
    await removeTempDir(dir);
  });

  let n = 0;
  /** A server of its own with Bob signed in, and the file for its failed logout records. */
  async function signedIn(options: { failureRecord?: string; databaseFile?: string } = {}) {
    const file = options.failureRecord ?? join(dir, `record-${++n}.jsonl`);
    const t = await startTestServer({ ...options, failureRecord: file });
    servers.push(t);
    const token = await t.login('bob@example.test');
    return {
      t,
      file,
      token,
      logout: () => t.api('POST', '/api/logout', { token }),
      sessionStatus: async () => (await t.api('GET', '/api/me', { token })).status,
      logoutsAudited: () => (t.db.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'auth.logout'").get() as { n: number }).n,
      recordedCause: () => JSON.parse(readFileSync(file, 'utf8')).cause,
    };
  }
  const refuseAudit = (t: TestServer, how = 'ABORT') =>
    t.db.exec(`CREATE TRIGGER fail_logout BEFORE INSERT ON audit_events WHEN NEW.action = 'auth.logout' BEGIN SELECT RAISE(${how}, 'typed-by-caller'); END;`);
  /** Replaces db.exec until the returned function is called. */
  function failing(t: TestServer, command: string) {
    const exec = t.db.exec.bind(t.db);
    t.db.exec = (sql: string) => {
      if (sql === command) throw new Error('simulated');
      return exec(sql);
    };
    return () => {
      t.db.exec = exec;
    };
  }

  it('writes one audit event and touches no separate record when nothing fails', async () => {
    const s = await signedIn();
    assert.equal((await s.logout()).status, 204);
    assert.deepEqual([s.logoutsAudited(), existsSync(s.file), await s.sessionStatus()], [1, false, 401]);
  });

  it('ends the session and leaves exactly one separate record, without a token or any typed text', async () => {
    const s = await signedIn();
    refuseAudit(s.t);
    const r = await s.t.api('POST', '/api/logout', { token: s.token, rawBody: 'caller text', headers: { 'x-note': 'caller text' } });
    assert.deepEqual([r.status, r.json.error.code], [500, 'logout_audit_failed']);
    assert.deepEqual([s.logoutsAudited(), await s.sessionStatus()], [0, 401]);
    const { events, problems } = checkFailureRecord(s.file);
    assert.deepEqual({ events, problems }, { events: 1, problems: [] });
    const text = readFileSync(s.file, 'utf8');
    assert.doesNotMatch(text, /caller|example\.test/);
    assert.equal(text.includes(s.token), false);
    assert.deepEqual([JSON.parse(text).userId, JSON.parse(text).cause], [s.t.users.bob.id, 'refused_by_rule']);
    // The ended session cannot add a second record.
    assert.equal((await s.logout()).status, 401);
    assert.equal(checkFailureRecord(s.file).events, 1);
  });

  it('still ends the session and tells the truth when the separate record fails too', async (c) => {
    const folder = join(dir, 'a-folder');
    mkdirSync(folder);
    const s = await signedIn({ failureRecord: folder });
    refuseAudit(s.t);
    const warning = c.mock.method(console, 'error', () => {});
    const r = await s.logout();
    assert.equal(r.json.error.code, 'logout_audit_failed');
    assert.match(r.json.error.message, /signed out, but/);
    assert.deepEqual(warning.mock.calls.map((call) => call.arguments), [['SECURITY: a logout is missing from the audit trail. Separate record saved: NO.']]);
    assert.deepEqual([s.logoutsAudited(), await s.sessionStatus()], [0, 401]);
  });

  it('keeps the real cause when SQLite has already undone the transaction by itself', async () => {
    const s = await signedIn();
    refuseAudit(s.t, 'ROLLBACK');
    assert.equal((await s.logout()).json.error.code, 'logout_audit_failed');
    assert.deepEqual([await s.sessionStatus(), s.t.db.isTransaction, s.recordedCause()], [401, false, 'refused_by_rule']);
  });

  it('records a full database as a full disk', async () => {
    const s = await signedIn();
    const { page_count } = s.t.db.prepare('PRAGMA page_count').get() as { page_count: number };
    s.t.db.exec(`PRAGMA max_page_count = ${page_count}`);
    const fill = s.t.db.prepare("INSERT INTO audit_events (occurred_at, action, details) VALUES ('2026-01-01T00:00:00.000Z', 'synthetic.fill', ?)");
    for (const size of [2000, 200, 1]) {
      for (;;) {
        try {
          fill.run('x'.repeat(size));
        } catch {
          break;
        }
      }
    }
    assert.equal((await s.logout()).json.error.code, 'logout_audit_failed');
    assert.deepEqual([s.logoutsAudited(), await s.sessionStatus(), s.recordedCause()], [0, 401, 'disk_full']);
  });

  it('undoes the audit event and records the failure when the last step of saving fails', async () => {
    const s = await signedIn();
    const restore = failing(s.t, 'COMMIT');
    let r;
    try {
      r = await s.logout();
    } finally {
      restore();
    }
    assert.equal(r.json.error.code, 'logout_audit_failed');
    assert.deepEqual([s.logoutsAudited(), s.t.db.isTransaction, await s.sessionStatus(), s.recordedCause()], [0, false, 401, 'other']);
  });

  it('changes nothing while the database is busy: the user stays signed in and can try again', async () => {
    const databaseFile = join(dir, 'busy.sqlite');
    const s = await signedIn({ databaseFile });
    const other = new DatabaseSync(databaseFile);
    other.exec('BEGIN IMMEDIATE');
    try {
      const r = await s.logout();
      assert.deepEqual([r.status, r.json.error.code], [503, 'busy']);
    } finally {
      other.exec('ROLLBACK');
      other.close();
    }
    assert.deepEqual([existsSync(s.file), await s.sessionStatus()], [false, 200]);
    assert.equal((await s.logout()).status, 204);
  });

  it('never says "signed out" when the failed change could not be undone', async () => {
    const s = await signedIn();
    refuseAudit(s.t);
    const restore = failing(s.t, 'ROLLBACK');
    let r;
    try {
      r = await s.logout();
    } finally {
      restore();
      s.t.db.exec('ROLLBACK');
    }
    assert.equal(r.json.error.code, 'internal_error');
    assert.deepEqual([existsSync(s.file), await s.sessionStatus()], [false, 200]);
  });

  it('never records a session as ended when it could not be ended, and warns that it is still open', async (c) => {
    const s = await signedIn();
    s.t.db.exec("CREATE TRIGGER keep BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT, 'x'); END;");
    const warning = c.mock.method(console, 'error', () => {});
    assert.equal((await s.logout()).json.error.code, 'internal_error');
    assert.deepEqual(warning.mock.calls[0].arguments, ['SECURITY: a logout failed and the session is still open.']);
    assert.deepEqual([existsSync(s.file), await s.sessionStatus(), s.logoutsAudited()], [false, 200, 0]);
  });
});
