import type { PostgresSettings } from './config.ts';
import { DatabaseBusy, SaveUnclear } from './errors.ts';
import { createPool, withAnonymous, withTenant } from './pg.ts';

// What PPG adds to its one path to PostgreSQL (pg.ts; ADR-001 §5, §10): which databases it may use at all,
// and what a failure means for the user. Every connection and every statement goes through pg.ts.

export type Context = { token: string; organizationId?: string; unitId?: string };
export type Query = (sql: string, values?: unknown[]) => Promise<any[]>;
export type Postgres = Awaited<ReturnType<typeof openPostgres>>;

/**
 * Connects only to a test database in a disposable installation: PostgreSQL is not approved for anything else yet (M1).
 * PPG has two accounts: ppg_app for every request, and ppg_login for signing in and the last step of signing out (PO-R4-08).
 */
export async function openPostgres({ port, database, password }: Pick<PostgresSettings, 'port' | 'database' | 'password'>, account = 'ppg_app') {
  if (port === 55432 || !/^ppg_test_[0-9a-f]{16}$/.test(database)) {
    throw new Error('this is not a test database of a disposable installation');
  }
  const pool = createPool({ port, database, password });
  // Read for every new connection. Without a limit, a request would wait for a free connection for ever.
  Object.assign(pool.options, { application_name: 'ppg', connectionTimeoutMillis: 5_000 });
  // pg.ts always starts with ppg_app. The check below refuses a connection under any account but the one asked for.
  if (account !== 'ppg_app') Object.assign(pool.options, { user: account, max: 2 });

  try {
    const { rows } = await withAnonymous(pool, (db) => db.query(`
      SELECT session_user = $1 AND current_user = $1 AS right_role, r.rolsuper OR r.rolbypassrls AS powerful,
             coalesce(current_setting('ppg.disposable_instance', true), '') = 'on'
             AND coalesce(current_setting('ppg.instance_purpose', true), '') = '' AS disposable
      FROM pg_roles r WHERE r.rolname = current_user`, [account]));
    if (!rows[0]?.right_role || rows[0].powerful) throw new Error(`PPG must connect as ${account}, without special rights`);
    if (!rows[0].disposable) throw new Error('this is not a disposable installation');
  } catch (err) {
    await pool.end();
    throw err;
  }

  /** Runs one request in one transaction. `work` returns: saved. `work` throws: nothing is saved. */
  async function transaction<T>(context: Context, work: (query: Query) => Promise<T>): Promise<T> {
    let step = 'connect';
    try {
      return await withTenant(pool, context, async (db) => {
        step = 'work';
        const value = await work(async (sql, values) => (await db.query(sql, values)).rows);
        step = 'save';
        return value;
      });
    } catch (err) {
      const { message, severity } = err as Error & { severity?: string };
      if (step === 'connect' && /timeout/.test(message)) throw new DatabaseBusy();
      if (step !== 'save') throw err;
      if (/nothing was saved/.test(message)) throw new Error('The database did not save the transaction');
      // Only a plain error says for certain that nothing was saved. Never reported as done (SD3.1 rule 5).
      throw severity === 'ERROR' ? err : new SaveUnclear(err);
    }
  }

  return { transaction, close: () => pool.end() };
}
