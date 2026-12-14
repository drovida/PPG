// A second, separate record for one event: a logout whose normal audit event could not be saved (D-054).
// One text file, one JSON line per event, only ever added to. Each line holds the fingerprint of
// the line before it, so a changed, removed or inserted line is noticed.
import { createHash } from 'node:crypto';
import { closeSync, fstatSync, fsyncSync, openSync, readFileSync, readSync, writeSync } from 'node:fs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;

/** SQLite's own result codes. The message of an error is never kept: it could hold other text. */
const CAUSES: Record<number, string> = {
  5: 'busy', 6: 'busy', 8: 'read_only', 10: 'io_error', 11: 'damaged', 13: 'disk_full', 14: 'cannot_open', 19: 'refused_by_rule',
};

const fingerprint = (line: string) => createHash('sha256').update(line).digest('hex');
const linesOf = (text: string) => text.replace(/\n$/, '').split('\n').filter((line, i, all) => all.length > 1 || line !== '');

export function causeOf(err: unknown): string {
  const code = (err as { errcode?: unknown } | null)?.errcode;
  return (typeof code === 'number' && CAUSES[code & 0xff]) || 'other';
}

/**
 * Adds one line and waits until it is on the disk. Returns false when that failed, and never
 * throws: the session has ended already and the user must get the true answer either way.
 * shortcut: one PPG process per file; change this when PPG runs more than one process.
 */
export function recordLogoutFailure(file: string, userId: string, err: unknown): boolean {
  try {
    if (!UUID.test(userId)) return false;
    const fd = openSync(file, 'a+', 0o600);
    try {
      // Only the last line is needed, so a long file does not delay the answer to the user.
      const { size } = fstatSync(fd);
      const end = Buffer.alloc(Math.min(size, 65_536));
      readSync(fd, end, 0, end.length, size - end.length);
      const text = end.toString('utf8');
      const previous = linesOf(text).at(-1);
      const line = JSON.stringify({
        event: 'logout_audit_failed',
        at: new Date().toISOString(),
        userId,
        cause: causeOf(err),
        previous: previous === undefined ? null : fingerprint(previous),
      });
      // A line that was cut off by a crash keeps its place; the new line starts after it.
      const bytes = Buffer.from(`${text === '' || text.endsWith('\n') ? '' : '\n'}${line}\n`);
      if (writeSync(fd, bytes) !== bytes.length) return false;
      fsyncSync(fd);
      return true;
    } finally {
      closeSync(fd);
    }
  } catch {
    return false;
  }
}

/**
 * Checks the whole file. `last` is the fingerprint of the last line: keep it somewhere else and
 * pass it as `expected` next time, because the file alone cannot show that its last line was
 * changed, that its end was cut off or that everything was rewritten.
 */
export function checkFailureRecord(file: string, expected?: string): { events: number; problems: string[]; last: string | null } {
  let text = '';
  const problems: string[] = [];
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') problems.push('the file cannot be read');
  }
  if (text !== '' && !text.endsWith('\n')) problems.push('the last line was cut off');
  const lines = linesOf(text);
  let events = 0;
  lines.forEach((line, i) => {
    let row: Record<string, unknown> | null = null;
    try {
      row = JSON.parse(line);
    } catch {
      // reported below
    }
    const complete = row?.event === 'logout_audit_failed' && TIME.test(String(row.at)) && UUID.test(String(row.userId)) && (row.cause === 'other' || Object.values(CAUSES).includes(String(row.cause)));
    if (!complete) problems.push(`line ${i + 1} is not a valid record`);
    else if (row?.previous !== (i === 0 ? null : fingerprint(lines[i - 1]))) problems.push(`line ${i + 1} does not follow the line before it`);
    if (complete) events++;
  });
  if (expected && !lines.some((line) => fingerprint(line) === expected)) problems.push('a line that was seen earlier is gone or changed');
  return { events, problems, last: lines.length ? fingerprint(lines[lines.length - 1]) : null };
}

/**
 * Run once at start, so a wrong setting is found then and not at the first failure. Throws when
 * the file cannot be written, or is another kind of file, such as the database. Problems in a
 * real record are returned, not thrown: they need an investigation, not a stopped PPG.
 */
export function prepareFailureRecord(file: string): ReturnType<typeof checkFailureRecord> {
  try {
    closeSync(openSync(file, 'a', 0o600));
  } catch {
    throw new Error('the file for failed logout records cannot be written');
  }
  const found = checkFailureRecord(file);
  if (found.problems.length > 0 && found.events === 0) throw new Error('the file named for failed logout records is not a logout failure record');
  return found;
}
