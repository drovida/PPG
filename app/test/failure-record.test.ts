// The separate record of a logout whose audit event could not be saved (D-054). Synthetic data
// and temporary folders only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { causeOf, checkFailureRecord, prepareFailureRecord, recordLogoutFailure } from '../src/failure-record.ts';
import { removeTempDir } from './helpers.ts';

const dir = mkdtempSync(join(tmpdir(), 'ppg-d054-'));
after(() => removeTempDir(dir));
let n = 0;
const newFile = () => join(dir, `record-${++n}.jsonl`);
const USER = '00000000-0000-4000-8000-000000000001';
const sqlite = (errcode: number) => Object.assign(new Error('secret-token typed by a caller\n{"event":"forged"}'), { errcode });
const three = () => {
  const file = newFile();
  for (let i = 0; i < 3; i++) assert.equal(recordLogoutFailure(file, USER, sqlite(13)), true);
  return file;
};
const edit = (file: string, fn: (lines: string[]) => string[]) =>
  writeFileSync(file, fn(readFileSync(file, 'utf8').trimEnd().split('\n')).join('\n') + '\n');

describe('separate record of a failed logout audit (D-054)', () => {
  it('keeps exactly five fixed fields, and nothing from the error message', () => {
    const file = three();
    const text = readFileSync(file, 'utf8');
    for (const line of text.trimEnd().split('\n')) {
      const row = JSON.parse(line);
      assert.deepEqual(Object.keys(row), ['event', 'at', 'userId', 'cause', 'previous']);
      assert.equal(row.cause, 'disk_full');
    }
    assert.doesNotMatch(text, /secret|token|forged|caller/);
    const { events, problems } = checkFailureRecord(file);
    assert.deepEqual({ events, problems }, { events: 3, problems: [] });
  });

  it('names the cause only from a fixed list', () => {
    assert.deepEqual([5, 261, 8, 10, 11, 13, 14, 19, 1811, 999].map((c) => causeOf(sqlite(c))), [
      'busy', 'busy', 'read_only', 'io_error', 'damaged', 'disk_full', 'cannot_open', 'refused_by_rule', 'refused_by_rule', 'other',
    ]);
    for (const odd of [null, undefined, 'text', { errcode: 'x' }, { errcode: NaN }]) assert.equal(causeOf(odd), 'other');
  });

  it('refuses anything that is not a user ID, so no line can be forged through it', () => {
    const file = newFile();
    for (const bad of ['', 'alice', `${USER}\n{"event":"x"}`, ` ${USER}`, USER + '"']) assert.equal(recordLogoutFailure(file, bad, null), false);
    assert.deepEqual(checkFailureRecord(file), { events: 0, problems: [], last: null });
  });

  it('notices a changed, removed, inserted or reordered line', () => {
    const changes: [string, (l: string[]) => string[]][] = [
      ['changed', (l) => [l[0].replace('disk_full', 'busy'), l[1], l[2]]],
      ['first removed', (l) => l.slice(1)],
      ['middle removed', (l) => [l[0], l[2]]],
      ['inserted', (l) => [l[0], l[0], l[1], l[2]]],
      ['reordered', (l) => [l[0], l[2], l[1]]],
      ['blank line', (l) => [l[0], '', l[1], l[2]]],
    ];
    for (const [name, change] of changes) {
      const file = three();
      edit(file, change);
      assert.notEqual(checkFailureRecord(file).problems.length, 0, name);
    }
  });

  it('notices a cut-off end, a full rewrite or a deleted file only with a fingerprint kept elsewhere', () => {
    for (const change of [(l: string[]) => l.slice(0, 2), () => ['']]) {
      const file = three();
      const { last } = checkFailureRecord(file);
      edit(file, change);
      assert.ok(checkFailureRecord(file, last!).problems.some((p) => /seen earlier/.test(p)));
    }
    const cut = three();
    edit(cut, (l) => l.slice(0, 2));
    assert.deepEqual(checkFailureRecord(cut).problems, [], 'the known limit: the file alone does not show it');
    const gone = three();
    const { last } = checkFailureRecord(gone);
    rmSync(gone);
    assert.equal(checkFailureRecord(gone, last!).problems.length, 1);
  });

  it('notices a change of the last line only with a fingerprint kept elsewhere, and a cause outside the list always', () => {
    const file = three();
    const { last } = checkFailureRecord(file);
    edit(file, (l) => [l[0], l[1], l[2].replace('disk_full', 'busy')]);
    assert.deepEqual(checkFailureRecord(file).problems, [], 'the known limit: the file alone does not show it');
    assert.equal(checkFailureRecord(file, last!).problems.length, 1);
    edit(file, (l) => [l[0], l[1], l[2].replace('"busy"', '"typed text"')]);
    assert.deepEqual(checkFailureRecord(file).problems, ['line 3 is not a valid record']);
  });

  it('still records after a crash cut off a line, and reports the cut line', () => {
    const file = three();
    appendFileSync(file, '{"event":"logout_aud');
    assert.equal(checkFailureRecord(file).problems.length, 2);
    assert.equal(recordLogoutFailure(file, USER, null), true);
    assert.deepEqual({ ...checkFailureRecord(file), last: 0 }, { events: 4, problems: ['line 4 is not a valid record'], last: 0 });
  });

  it('reads only the end of a long file, and the chain stays whole', (c) => {
    const file = newFile();
    let previous: string | null = null;
    let text = '';
    for (let i = 0; i < 2000; i++) {
      const line: string = JSON.stringify({ event: 'logout_audit_failed', at: '2026-01-01T00:00:00.000Z', userId: USER, cause: 'other', previous });
      previous = createHash('sha256').update(line).digest('hex');
      text += line + '\n';
    }
    writeFileSync(file, text);
    const read = c.mock.method(Buffer, 'alloc');
    assert.equal(recordLogoutFailure(file, USER, null), true);
    assert.ok(read.mock.calls.some((call) => call.arguments[0] === 65_536), 'it read 64 KB of a file of about 400 KB');
    const { events, problems } = checkFailureRecord(file);
    assert.deepEqual({ events, problems }, { events: 2001, problems: [] });
  });

  it('answers false and never throws when the file cannot be written', () => {
    const folder = join(dir, 'a-folder');
    mkdirSync(folder);
    assert.equal(recordLogoutFailure(folder, USER, null), false);
    assert.equal(recordLogoutFailure(join(dir, 'missing', 'x.jsonl'), USER, null), false);
    assert.deepEqual(checkFailureRecord(folder).problems, ['the file cannot be read']);
  });

  it('is prepared at start: a new file is made, and an existing record is checked and not changed', () => {
    const file = newFile();
    assert.deepEqual(prepareFailureRecord(file), { events: 0, problems: [], last: null });
    assert.equal(existsSync(file), true);
    const used = three();
    const before = readFileSync(used, 'utf8');
    assert.equal(prepareFailureRecord(used).events, 3);
    assert.equal(readFileSync(used, 'utf8'), before);
    edit(used, (l) => [l[0], l[2]]);
    assert.equal(prepareFailureRecord(used).problems.length, 1, 'PPG starts, and the problem is reported');
  });

  it('is refused at start when it cannot be written or is another kind of file, which stays unchanged', () => {
    const folder = join(dir, 'start-folder');
    mkdirSync(folder);
    for (const bad of [folder, join(dir, 'missing', 'x.jsonl')]) assert.throws(() => prepareFailureRecord(bad), /cannot be written|not a logout failure record/);
    const other = newFile();
    writeFileSync(other, 'SQLite format 3\0 or any other text\n');
    assert.throws(() => prepareFailureRecord(other), /not a logout failure record/);
    assert.equal(readFileSync(other, 'utf8'), 'SQLite format 3\0 or any other text\n');
  });
});
