// The connection layer: the one path from the application to PostgreSQL (B6 task 1; ADR-001 §5, §5.1, §10; A-4 conditions).
// Each request runs in its own READ COMMITTED transaction. The session token, the Organization and the FCP it names are
// settings of that transaction only, and the database decides from them what the request may see (D-086).
// Nothing uses this file yet: PPG still runs on SQLite (D-076).
import pg from 'pg';

/** What the request claims. Only the database decides whether any of it is true (§5). */
export interface RequestContext {
  token: string;
  organizationId?: string;
  unitId?: string;
}

/** What a request may do inside its transaction: one statement per call, with values only as parameters. */
export interface Db {
  query(text: string, values?: unknown[]): Promise<pg.QueryResult>;
}

/**
 * The pool of ppg_app connections. The role is fixed here, so no setting can make PPG connect as a role that bypasses
 * row-level security. The address is fixed too: tokens cross this connection unencrypted, so it stays on this machine
 * until the pilot's TLS design (§11). All three settings must be given, or pg would fall back to environment variables.
 */
export function createPool({ port, database, password }: { port: number; database: string; password: string }): pg.Pool {
  if (!port || !database || !password) throw new Error('PostgreSQL: port, database and password are all required');
  const pool = new pg.Pool({ host: '127.0.0.1', port, database, password, user: 'ppg_app', ssl: false, max: 5 });
  // Without a listener, one lost idle connection would stop PPG. The pool has already discarded it.
  pool.on('error', (err) => console.error(`PostgreSQL: an idle connection was lost (${(err as { code?: string }).code ?? 'no code'}).`));
  return pool;
}

/** Runs work as the user of ctx.token, in the Organization and FCP that ctx names. */
export function withTenant<T>(pool: pg.Pool, ctx: RequestContext, work: (db: Db) => Promise<T>): Promise<T> {
  return inTransaction(pool, [ctx.token ?? '', ctx.organizationId ?? '', ctx.unitId ?? ''], work);
}

/** Runs work with nobody signed in. */
export function withAnonymous<T>(pool: pg.Pool, work: (db: Db) => Promise<T>): Promise<T> {
  return inTransaction(pool, ['', '', ''], work);
}

const SET_CONTEXT =
  "SELECT set_config('ppg.session_token', $1, true), set_config('ppg.org_id', $2, true), set_config('ppg.unit_id', $3, true)";

/** Commits when work succeeds. When anything fails, it undoes everything and passes the error on. */
async function inTransaction<T>(pool: pg.Pool, context: string[], work: (db: Db) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let healthy = true; // false after any database or connection error: the connection is then never used again (A-4)
  let open = true;
  let lost: Error | undefined;
  const onError = (err: Error) => { healthy = false; lost ??= err; };
  client.on('error', onError); // a connection lost between two statements; without a listener it would stop PPG
  const run = async (text: string, values: unknown[] = []) => {
    try {
      // The extended protocol accepts one statement only, so nothing can be added after a semicolon.
      return await client.query({ text, values, queryMode: 'extended' });
    } catch (err) {
      healthy = false;
      throw lost ?? err; // why the connection was lost (a timeout, for example), not only that it was
    }
  };
  const db: Db = {
    query: async (text, values) => {
      // Afterwards the connection may already be working for another user.
      if (!open) throw new Error('PostgreSQL: this transaction has ended');
      return run(text, values);
    },
  };
  try {
    await run('BEGIN ISOLATION LEVEL READ COMMITTED');
    await run(SET_CONTEXT, context);
    const value = await work(db);
    open = false;
    // After a failed statement PostgreSQL answers COMMIT with ROLLBACK and no error, even if work hid the failure.
    if ((await run('COMMIT')).command !== 'COMMIT') throw new Error('PostgreSQL: nothing was saved, because a statement failed');
    return value;
  } catch (err) {
    open = false;
    await run('ROLLBACK').catch(() => {}); // if this fails too, the connection is discarded and the server undoes the work
    throw err;
  } finally {
    if (healthy) await run('RESET ALL').catch(() => {}); // clears any setting that outlives a transaction
    client.removeListener('error', onError);
    client.release(!healthy);
  }
}
