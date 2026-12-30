import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { appDir } from '../src/config.ts';
import { openDatabase } from '../src/db.ts';
import { onPostgres, removeTempDir, RWANDA, startTestServer, words } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// SQLite lets one program write at a time. A request that meets another program's write must
// wait for it. If the wait is too long, the request must fail cleanly: nothing half saved.
// The other program is a real separate process. Temporary database, synthetic data only.
describe('two programs using the database at the same time', () => {
  let dir: string;
  let file: string;
  let t: TestServer;
  let admin: string;
  let alice: string;
  let orgId: string;

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), 'ppg-lock-'));
    file = join(dir, 'shared.sqlite');
    t = await startTestServer({ databaseFile: file });
    admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    orgId = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Lock Org', adminEmail: 'alice@example.test', ...RWANDA } })).json.organization.id;
  });
  after(async () => {
    await t.close();
    await removeTempDir(dir);
  });

  function otherProgram(script: string) {
    const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', '--input-type=module', '-e', script], {
      env: { ...process.env, TEST_DB: file },
      cwd: appDir,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    return { child, ended: once(child, 'exit') };
  }

  /** The start of another program that opens the PostgreSQL test database, as the superuser. */
  const CONNECT = `
      import pg from 'pg';
      const t = JSON.parse(process.env.PPG_TEST_PG);
      const db = new pg.Client({ host: '127.0.0.1', port: t.port, database: t.database, user: 'postgres', password: t.superuserPassword });
      await db.connect();`;

  /** Runs `work` while another program holds the write lock for `ms` milliseconds: on PostgreSQL, that of these tables. */
  async function whileLocked<T>(ms: number, work: () => Promise<T>, tables = 'ppg.organizations, ppg.units'): Promise<T> {
    const { child, ended } = otherProgram(
      onPostgres
        ? `${CONNECT}
      await db.query('BEGIN; LOCK TABLE ${tables} IN EXCLUSIVE MODE');
      console.log('locked');
      setTimeout(async () => { await db.query('COMMIT'); await db.end(); }, ${ms});`
        : `
      import { DatabaseSync } from 'node:sqlite';
      const db = new DatabaseSync(process.env.TEST_DB);
      db.exec('BEGIN IMMEDIATE');
      console.log('locked');
      setTimeout(() => { db.exec('COMMIT'); db.close(); }, ${ms});`,
    );
    await once(child.stdout, 'data');
    try {
      return await work();
    } finally {
      assert.equal((await ended)[0], 0);
    }
  }

  const state = () =>
    ['organizations', 'units', 'memberships', 'audit_events', 'sessions'].map(
      (table) => (t.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n,
    );
  const createOrg = (name: string) => t.api('POST', '/api/organizations', { token: admin, body: { name, adminEmail: 'bob@example.test', ...RWANDA } });

  it('waits for a short write by another program and then saves everything exactly once', async () => {
    const [orgs, units, members, audits, sessions] = state();
    const r = await whileLocked(500, () => createOrg('Saved After Waiting'));
    assert.equal(r.status, 201);
    // One organization, its first administrator, and the two audit events that belong to it.
    assert.deepEqual(state(), [orgs + 1, units, members + 1, audits + 2, sessions]);
  });

  it('signs a user in and out while another program is writing', async () => {
    const tables = 'ppg_identity.sessions, ppg_audit.audit_events';
    const token = await whileLocked(300, () => t.login('carol@example.test'), tables);
    const r = await whileLocked(300, () => t.api('POST', '/api/logout', { token }), tables);
    assert.equal(r.status, 204);
    assert.equal((await t.api('GET', '/api/me', { token })).status, 401);
  });

  /** On PostgreSQL a sign-out waits for other tables, so there it gets a lock of its own. The first question then gets no answer in time. */
  async function busyLogout() {
    if (onPostgres) t.db.exec('BEGIN; LOCK TABLE sessions IN ACCESS EXCLUSIVE MODE');
    try {
      return await t.api('POST', '/api/logout', { token: alice });
    } finally {
      if (onPostgres) t.db.exec('ROLLBACK');
    }
  }

  it('answers "busy" and saves nothing when the other program does not finish in time', async () => {
    const before = state();
    const results = await whileLocked(words(12_000, 17_000), async () => [
      await createOrg('Never Saved Org'),
      await t.api('POST', `/api/organizations/${orgId}/units`, { token: alice, body: { name: 'Never Saved FCP', code: 'RW9032' } }),
      // The session is not ended, so the answer must not say that the user is signed out.
      await busyLogout(),
      // Reading does not need the lock.
      await t.api('GET', `/api/organizations/${orgId}/units`, { token: alice }),
    ]);
    for (const r of results.slice(0, 3)) {
      assert.equal(r.status, 503);
      assert.deepEqual(r.json, { error: { code: 'busy', message: 'The system is busy. Please try again in a moment.' } });
    }
    assert.equal(results[3].status, 200);
    assert.deepEqual(state(), before);

    // Afterwards the same request works, so the failed one left nothing behind.
    assert.equal((await createOrg('Never Saved Org')).status, 201);
    assert.equal((await t.api('GET', '/api/me', { token: alice })).status, 200);
  });

  it('keeps every audit event when two programs write at full speed', async () => {
    const count = 200;
    const before = state()[3];
    const programs = ['a', 'b'].map((name) =>
      otherProgram(onPostgres ? `${CONNECT}
        for (let i = 0; i < ${count}; i++) await db.query("INSERT INTO ppg_audit.audit_events (action) VALUES ('parallel.${name}')");
        await db.end();` : `
        import { openDatabase } from ${JSON.stringify(pathToFileURL(join(appDir, 'src', 'db.ts')).href)};
        import { recordAudit } from ${JSON.stringify(pathToFileURL(join(appDir, 'src', 'store.ts')).href)};
        const db = openDatabase(process.env.TEST_DB);
        for (let i = 0; i < ${count}; i++) recordAudit(db, { actorUserId: null, organizationId: null, action: 'parallel.${name}' });
        db.close();`),
    );
    for (const p of programs) assert.equal((await p.ended)[0], 0, 'no program may fail');
    assert.equal(state()[3], before + 2 * count);
    for (const name of ['a', 'b']) {
      const { n } = t.db.prepare('SELECT COUNT(*) AS n FROM audit_events WHERE action = ?').get(`parallel.${name}`) as { n: number };
      assert.equal(n, count);
    }
    if (!onPostgres) assert.equal((t.db.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check, 'ok');
  });

  it('opens a database while another program is writing to it', async () => {
    const rows = await whileLocked(300, async () => {
      const db = openDatabase(file);
      try {
        return (db.prepare('SELECT COUNT(*) AS n FROM organizations').get() as { n: number }).n;
      } finally {
        db.close();
      }
    });
    assert.equal(rows, state()[0]);
  });
});
