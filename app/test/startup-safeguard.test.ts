import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { appDir } from '../src/config.ts';
import { removeTempDir } from './helpers.ts';

// PPG never chooses a database by itself: without PPG_DB_PATH it does not start. The default
// used to be app/.data, which can hold real records. These tests run a temporary COPY of the
// app, so even a broken safeguard could never reach that folder.

describe('database startup safeguard', () => {
  let copy: string;
  before(() => {
    copy = mkdtempSync(join(tmpdir(), 'ppg-startup-'));
    for (const part of ['src', 'scripts', 'public', 'package.json']) cpSync(join(appDir, part), join(copy, part), { recursive: true });
  });
  after(() => removeTempDir(copy));

  const environment = (databasePath: string | undefined) => {
    const env: NodeJS.ProcessEnv = { ...process.env, PORT: '0' };
    delete env.PPG_DB_PATH;
    if (databasePath !== undefined) env.PPG_DB_PATH = databasePath;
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

  it('starts on the database that was named, and on no other', async () => {
    const file = join(copy, 'named.sqlite');
    const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(copy, 'src/server.ts')], {
      env: environment(file),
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
      assert.ok(out.includes(file));
      assert.equal(existsSync(file), true);
      assert.equal(existsSync(join(copy, '.data')), false);
    } finally {
      server.kill();
      await ended;
    }
  });
});
