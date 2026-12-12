import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { removeTempDir } from './helpers.ts';

// On Windows a folder that another program is using cannot be deleted. Virus scanners do
// this for a moment after a file is written, which made test cleanup fail now and then.
it('removes a temporary folder even when another program is still using it for a moment', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ppg-cleanup-'));
  writeFileSync(join(dir, 'synthetic.sqlite'), 'x');
  // The folder is this program's working folder, so Windows blocks deleting it until it ends.
  const user = spawn(process.execPath, ['-e', "console.log('ready'); setTimeout(() => {}, 600)"], { cwd: dir });
  const ended = once(user, 'exit');
  await once(user.stdout, 'data');
  await removeTempDir(dir);
  assert.equal(existsSync(dir), false);
  await ended;
});
