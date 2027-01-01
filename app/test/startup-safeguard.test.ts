import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { appDir } from '../src/config.ts';
import { onPostgres, removeTempDir, words } from './helpers.ts';

// PPG never chooses a database by itself: without PPG_DB_PATH it does not start. The default
// used to be app/.data, which can hold real records. These tests run a temporary COPY of the
// app, so even a broken safeguard could never reach that folder.
// The server also needs a separate file for failed logout records, PPG_FAILURE_RECORD (D-054).

describe('database startup safeguard', () => {
  let copy: string;
  before(() => {
    copy = mkdtempSync(join(tmpdir(), 'ppg-startup-'));
    for (const part of ['src', 'scripts', 'public', 'package.json', 'test/all-clear.ts', 'test/server-all-clear.ts', ...words([], ['node_modules'])]) cpSync(join(appDir, part), join(copy, part), { recursive: true });
  });
  after(() => removeTempDir(copy));

  const pg = onPostgres ? JSON.parse(process.env.PPG_TEST_PG!) : null; // the group's PostgreSQL test database
  const environment = (databasePath: string | undefined, failureRecord?: string) => {
    const env: NodeJS.ProcessEnv = { ...process.env, PORT: '0' };
    delete env.PPG_DB_PATH;
    delete env.PPG_FAILURE_RECORD;
    if (onPostgres && databasePath?.trim()) Object.assign(env, { PPG_PG_DATABASE: pg.database, PPG_PG_PORT: String(pg.port), PPG_PG_PASSWORD: pg.appPassword, PPG_PG_LOGIN_PASSWORD: pg.loginPassword });
    else if (databasePath !== undefined) env.PPG_DB_PATH = databasePath;
    if (failureRecord !== undefined) env.PPG_FAILURE_RECORD = failureRecord;
    return env;
  };

  for (const script of ['src/server.ts', 'scripts/seed-dev.ts']) {
    for (const [label, value] of [['is not set', undefined], ['is empty', ''], ['is only spaces', '  ']] as const) {
      it(`${script} refuses to start and creates nothing when PPG_DB_PATH ${label}`, () => {
        const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(copy, script)], {
          encoding: 'utf8',
          env: environment(value),
          cwd: copy,
          timeout: 10_000,
        });
        assert.equal(r.status, 1);
        assert.match(r.stderr, /PPG did not start/);
        assert.match(r.stderr, /PPG_DB_PATH/);
        assert.equal(r.stdout, '');
        assert.equal(existsSync(join(copy, '.data')), false);
      });
    }
  }

  for (const [label, value] of [['is not set', undefined], ['is empty', ''], ['is only spaces', '  ']] as const) {
    it(`the server refuses to start and opens no database when PPG_FAILURE_RECORD ${label}`, () => {
      const file = join(copy, 'not-opened.sqlite');
      const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(copy, 'src/server.ts')], {
        encoding: 'utf8',
        env: environment(file, value),
        cwd: copy,
        timeout: 10_000,
      });
      assert.equal(r.status, 1);
      assert.match(r.stderr, /PPG did not start.*PPG_FAILURE_RECORD/s);
      assert.equal(existsSync(file), false);
    });
  }

  it('the server refuses to start when the failure record is the database itself', () => {
    const file = join(copy, 'same.sqlite');
    const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(copy, 'src/server.ts')], {
      encoding: 'utf8',
      env: environment(file, file),
      cwd: copy,
      timeout: 10_000,
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /PPG did not start.*not a logout failure record/s);
    assert.equal(readFileSync(file).subarray(0, 15).toString(), 'SQLite format 3');
  });

  it('starts on the database that was named, and on no other', async () => {
    const file = join(copy, 'named.sqlite');
    const record = join(copy, 'logout-failures.jsonl');
    // On PostgreSQL the real server also needs the watcher (scripts/pg-stop-test.ts shows that), so there the check is always clear.
    const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(copy, words('src/server.ts', 'test/server-all-clear.ts'))], {
      env: environment(file, record),
      cwd: copy,
    });
    const ended = new Promise((resolve) => server.once('exit', resolve));
    try {
      let out = '';
      await new Promise<void>((resolve, reject) => {
        server.stdout.on('data', (d) => {
          out += d;
          if (out.includes('Press Ctrl+C')) resolve();
        });
        server.once('exit', () => reject(new Error('the server stopped')));
      });
      assert.ok(out.includes(onPostgres ? `PostgreSQL ${pg.database}` : file));
      assert.match(out, /Failed logout records: 0/);
      assert.equal(existsSync(record), true);
      assert.equal(existsSync(file), words(true, false));
      assert.equal(existsSync(join(copy, '.data')), false);
    } finally {
      server.kill();
      await ended;
    }
  });
});
