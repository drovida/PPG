export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Used whenever a caller may not learn whether a record exists in another organization. */
export const notFound = (): HttpError => new HttpError(404, 'not_found', 'Not found');

export const unauthenticated = (): HttpError => new HttpError(401, 'unauthenticated', 'Sign in required');

/** No PostgreSQL connection became free in time, so nothing was started. */
export class DatabaseBusy extends Error {}

/** PPG asked PostgreSQL to save and got no clear answer. Never reported as done, and never as undone. */
export class SaveUnclear extends Error {
  group: string;

  constructor(cause: unknown) {
    super('The connection was lost while saving. It is not known whether it was saved.');
    this.group = causeGroup(cause);
  }
}

/** PPG has stopped (stop.ts): it has no connection to the database and gives out nothing. The message is for the user. */
export class ServiceStopped extends Error {
  constructor(message = 'PPG stopped before it answered. It is not known whether this was saved.') {
    super(message);
  }
}

/**
 * The guard at the end of every save refused this one (db/install/save_guard.sql): nothing was saved. While the watcher is clear, the
 * only reason is that half a second was over, so it may be tried again.
 */
export function refusedByGuard(err: unknown): boolean {
  const { code, severity, message = '' } = (err ?? {}) as { code?: string; severity?: string; message?: string };
  return severity === 'ERROR' && code === '42501' && /^(save_not_checked|watcher_not_clear|save_not_from_ppg)$/.test(message);
}

/**
 * What may be logged about a PostgreSQL error: its code and the name of the broken rule. Its message and
 * details can repeat typed text or records (SD3.1 rule 2). Undefined when it is another kind of error.
 */
export function postgresCode(err: unknown): string | undefined {
  const { code, severity, constraint, message } = (err ?? {}) as { code?: string; severity?: string; constraint?: string; message?: string };
  return severity && code ? [code, refusedByGuard(err) ? message : constraint].filter(Boolean).join(' ') : undefined;
}

// A lock or a statement that took too long, a deadlock, or no connection left: PostgreSQL undid everything.
const BUSY = ['55P03', '57014', '40P01', '53300', '25P04'];
export const isPostgresBusy = (err: unknown): boolean =>
  err instanceof DatabaseBusy || refusedByGuard(err) || (postgresCode(err) !== undefined && BUSY.includes((err as { code: string }).code));

const GROUPS: Record<string, string> = {
  '53100': 'disk_full', '25006': 'read_only', '58030': 'io_error', P0001: 'refused_by_rule', '42501': 'not_permitted',
  '57014': 'timeout', '55P03': 'timeout', '25P03': 'timeout', '25P04': 'timeout', '53300': 'timeout',
};
/** Why something failed on PostgreSQL, as one word of a fixed list. Never the message: it can repeat typed text or records. */
export function causeGroup(err: unknown): string {
  if (err instanceof SaveUnclear) return err.group;
  if (err instanceof DatabaseBusy || refusedByGuard(err)) return 'timeout';
  if (err instanceof ServiceStopped) return 'service_stopped';
  const { code = '', severity, message = '' } = (err ?? {}) as { code?: string; severity?: string; message?: string };
  if (severity) return GROUPS[code] ?? (code.startsWith('23') ? 'refused_by_rule' : /^(08|57P)/.test(code) ? 'connection_lost' : 'other');
  // The driver's own errors: a network code, or a text of its own.
  return /^E[A-Z]+$/.test(code) || /^Connection terminated|connection error/.test(message) ? 'connection_lost' : 'other';
}
