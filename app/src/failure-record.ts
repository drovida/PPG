// A second, separate record for one thing: a logout that could not be saved as usual (D-054, PO-R4-01 to -03).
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
const uuid = (value: unknown) => typeof value === 'string' && UUID.test(value);
const time = (value: unknown) => typeof value === 'string' && TIME.test(value);
const oneOf = (...values: unknown[]) => (value: unknown) => values.includes(value);
/** The words for a cause on PostgreSQL (causeGroup in errors.ts). */
const cause = oneOf('disk_full', 'read_only', 'io_error', 'refused_by_rule', 'not_permitted', 'timeout', 'connection_lost', 'service_stopped', 'other');
/** The lines that PPG writes on PostgreSQL, and what each field may hold. Nothing typed, no token and no message fits in. */
const KINDS: Record<string, Record<string, (value: unknown) => boolean>> = {
  logout_audit_failed: {
    incident: uuid, userId: uuid, session: oneOf('ended'), auditEvent: oneOf('missing', 'unknown'),
    failureRow: (value) => uuid(value) || oneOf('none', 'unknown')(value), cause, failureRowCause: (value) => cause(value) || oneOf(null, 'already_ended')(value),
  },
  // Just before the last attempt to end the session, which leaves nothing in the database.
  logout_end_attempt: { incident: uuid, userId: uuid, session: oneOf('unknown') },
  // The database never answered, or PPG had stopped, so nobody knows whose logout it was: the first, and how many followed.
  logout_unidentified: { session: oneOf('not_ended'), cause },
  logout_unidentified_total: {
    from: time, to: time,
    causes: (value) => typeof value === 'object' && value !== null && Object.entries(value).every(([name, n]) => cause(name) && Number.isInteger(n) && n > 0),
  },
};
KINDS.logout_unconfirmed = { ...KINDS.logout_audit_failed, session: oneOf('not_ended', 'unknown') };

function valid(row: Record<string, unknown> | null): boolean {
  if (!row || !time(row.at)) return false;
  // The form that PPG writes on SQLite.
  if (row.event === 'logout_audit_failed' && !('incident' in row)) return uuid(row.userId) && (row.cause === 'other' || Object.values(CAUSES).includes(String(row.cause)));
  const kind = Object.hasOwn(KINDS, String(row.event)) ? KINDS[String(row.event)] : null;
  return kind !== null && Object.entries(kind).every(([name, fits]) => fits(row[name]));
}
const linesOf = (text: string) => text.replace(/\n$/, '').split('\n').filter((line, i, all) => all.length > 1 || line !== '');

export function causeOf(err: unknown): string {
  const code = (err as { errcode?: unknown } | null)?.errcode;
  return (typeof code === 'number' && CAUSES[code & 0xff]) || 'other';
}

/** A logout on SQLite whose audit event could not be saved. The session has ended. */
export const recordLogoutFailure = (file: string, userId: string, err: unknown): boolean =>
  recordLogout(file, { event: 'logout_audit_failed', userId, cause: causeOf(err) });

/**
 * Adds one line and waits until it is on the disk. Returns false when that failed, and never
 * throws: the user must get the true answer either way.
 * shortcut: one PPG process per file; change this when PPG runs more than one process.
 */
export function recordLogout(file: string, { event, ...fields }: { event: string } & Record<string, unknown>): boolean {
  try {
    const at = new Date().toISOString();
    if (!valid({ event, at, ...fields })) return false;
    const fd = openSync(file, 'a+', 0o600);
    try {
      // Only the last line is needed, so a long file does not delay the answer to the user.
      const { size } = fstatSync(fd);
      const end = Buffer.alloc(Math.min(size, 65_536));
      readSync(fd, end, 0, end.length, size - end.length);
      const text = end.toString('utf8');
      const previous = linesOf(text).at(-1);
      const line = JSON.stringify({ event, at, ...fields, previous: previous === undefined ? null : fingerprint(previous) });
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
 * Logouts that the database never answered, or that came while PPG was stopped (PO-R4-02 to -04). The first gets a line at once. Those of the next ten minutes
 * are only counted, and flush() writes the number: after the ten minutes, and at an orderly end. Accepted: their exact
 * times are not kept, and the number is lost if PPG crashes first.
 */
export function unidentifiedLogouts(file: string) {
  let timer: NodeJS.Timeout | undefined; // runs for ten minutes after a line
  let counted: { from: string; to: string; causes: Record<string, number> } | null = null;
  const start = () => {
    timer = setTimeout(flush, 10 * 60_000);
    timer.unref();
  };
  const warn = (cause: string, recorded: string) =>
    console.error(`SECURITY: a logout was not carried out, because ${cause === 'service_stopped' ? 'PPG has stopped' : 'the database did not answer'}. Separate record saved: ${recorded}.`);
  function flush(): void {
    clearTimeout(timer);
    timer = undefined;
    if (!counted) return;
    if (recordLogout(file, { event: 'logout_unidentified_total', ...counted })) counted = null;
    else start(); // the number is kept and tried again later
  }
  return {
    flush,
    add(cause: string): void {
      if (!timer) {
        const recorded = recordLogout(file, { event: 'logout_unidentified', session: 'not_ended', cause });
        if (recorded) start(); // if not, the next one tries again
        return warn(cause, recorded ? 'yes' : 'NO');
      }
      const now = new Date().toISOString();
      counted ??= { from: now, to: now, causes: {} };
      counted.to = now;
      counted.causes[cause] = (counted.causes[cause] ?? 0) + 1;
      warn(cause, 'counted');
    },
  };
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
    const complete = valid(row);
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
