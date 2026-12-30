import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createSession, hashPassword, resolveSession, verifyPassword } from '../src/auth.ts';
import { appDir } from '../src/config.ts';
import { openDatabase } from '../src/db.ts';
import { findUserByEmail, insertUser } from '../src/store.ts';
import { migratorWindow, onPostgres, removeTempDir, testDatabase } from './helpers.ts';

// D-058: seeding never changes the password of an existing user. The real seed script is
// run as its own process, always on a temporary database (PPG_DB_PATH). Synthetic data only.
// On PostgreSQL every test has its own empty database, so there the file names mean nothing.
const EMAILS = ['admin@example.test', 'alice@example.test', 'bob@example.test', 'carol@example.test'];

describe('development seed script', () => {
  let dir: string;
  let window: Awaited<ReturnType<typeof migratorWindow>> | undefined;
  before(async () => {
    dir = mkdtempSync(join(tmpdir(), 'ppg-seed-'));
    if (onPostgres) window = await migratorWindow();
  });
  after(async () => {
    window?.close();
    await removeTempDir(dir);
  });
  const open = (file: string) => (onPostgres ? testDatabase() : openDatabase(file));

  function seed(file: string, ...args: string[]) {
    const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(appDir, 'scripts', 'seed-dev.ts'), ...args], {
      encoding: 'utf8',
      env: { ...process.env, ...(window?.env ?? { PPG_DB_PATH: file }) },
    });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
  }

  const passwordFor = (stdout: string, email: string): string | undefined =>
    stdout.split('\n').find((line) => line.startsWith(email))?.match(/password: (\S+)/)?.[1];

  function userRows(file: string): Record<string, unknown>[] {
    const db = open(file);
    try {
      return db.prepare('SELECT * FROM users ORDER BY email').all().map((r) => ({ ...r }));
    } finally {
      db.close();
    }
  }

  it('creates the synthetic users on an empty database, each with a working password', () => {
    const file = join(dir, 'new.sqlite');
    const r = seed(file);
    assert.equal(r.status, 0, r.stderr);
    const rows = userRows(file);
    assert.deepEqual(rows.map((u) => u.email), EMAILS);
    for (const u of rows) {
      const password = passwordFor(r.stdout, u.email as string);
      assert.ok(password, `expected a password for ${u.email}`);
      assert.equal(verifyPassword(password, u.password_hash as string), true);
    }
  });

  it('changes nothing for existing users when it runs again, and keeps them signed in', () => {
    const file = join(dir, 'again.sqlite');
    const first = seed(file);
    assert.equal(first.status, 0, first.stderr);
    const before = userRows(file);
    const db = open(file);
    const token = createSession(db, findUserByEmail(db, 'alice@example.test')!.id, 60_000);
    db.close();

    const second = seed(file);
    assert.equal(second.status, 0, second.stderr);
    assert.deepEqual(userRows(file), before);
    assert.ok(!second.stdout.includes('password: '), 'no password may be printed for an existing user');
    for (const u of before) {
      assert.equal(verifyPassword(passwordFor(first.stdout, u.email as string)!, u.password_hash as string), true);
    }
    const again = open(file);
    try {
      assert.ok(resolveSession(again, token), 'an existing session must not be ended');
    } finally {
      again.close();
    }
  });

  it('adds only the missing users and leaves an existing user as it was', () => {
    const file = join(dir, 'partial.sqlite');
    const db = open(file);
    insertUser(db, { email: 'alice@example.test', displayName: 'Alice (changed by hand)', passwordHash: hashPassword('synthetic-own-password'), isPlatformAdmin: false });
    db.close();
    const before = userRows(file)[0];

    const r = seed(file);
    assert.equal(r.status, 0, r.stderr);
    const rows = userRows(file);
    assert.deepEqual(rows.map((u) => u.email), EMAILS);
    assert.deepEqual(rows.find((u) => u.email === 'alice@example.test'), before);
    assert.equal(passwordFor(r.stdout, 'alice@example.test'), undefined);
    assert.ok(passwordFor(r.stdout, 'bob@example.test'));
  });

  it('refuses the removed --reset-passwords option, or any other, and changes nothing', () => {
    const file = join(dir, 'refused.sqlite');
    assert.equal(seed(file).status, 0);
    const before = userRows(file);
    for (const option of ['--reset-passwords', '--something-else']) {
      const r = seed(file, option);
      assert.equal(r.status, 1);
      assert.match(r.stderr, /takes no options/);
      assert.deepEqual(userRows(file), before);
    }
    const missing = join(dir, 'not-created.sqlite');
    assert.equal(seed(missing, '--reset-passwords').status, 1);
    assert.equal(existsSync(missing), false);
  });
});
