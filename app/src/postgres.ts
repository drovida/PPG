import type { PostgresSettings } from './config.ts';
import { DatabaseBusy, postgresCode, refusedByGuard, SaveUnclear, ServiceStopped } from './errors.ts';
import { createPool, withAnonymous, withTenant } from './pg.ts';
import type { Check, Seen } from './stop.ts';

// What PPG adds to its one path to PostgreSQL (pg.ts; ADR-001 §5, §10): which databases it may use at all,
// and what a failure means for the user. Every connection and every statement goes through pg.ts.

export type Context = { token: string; organizationId?: string; unitId?: string };
export type Query = (sql: string, values?: unknown[]) => Promise<any[]>;
export type Postgres = Awaited<ReturnType<typeof openPostgres>>;
type Settings = Pick<PostgresSettings, 'port' | 'database' | 'password'>;

/**
 * For the guard at the end of every save (db/install/save_guard.sql): when PPG asks the watcher, by PostgreSQL's own clock, and the
 * ticket that only the running PPG knows. It goes as a parameter, so that it stands in no list of running statements. And one second for
 * the rest of the save, in case the guard was taken away since; the guard itself allows half a second. A limit that already runs keeps
 * its old end when only its value changes, so it is switched off first. A transaction that wrote nothing needs none of this.
 */
const ASKING = `SELECT pg_current_xact_id_if_assigned()::text AS id, set_config('ppg.asked', clock_timestamp()::text, true), set_config('ppg.ticket', $1, true),
  set_config('transaction_timeout', '0', true), set_config('transaction_timeout', '1s', true) WHERE pg_current_xact_id_if_assigned() IS NOT NULL`;

/**
 * Connects only to a test database in a disposable installation: PostgreSQL is not approved for anything else yet (M1).
 * PPG has two accounts: ppg_app for every request, and ppg_login for signing in and the last step of signing out (PO-R4-08).
 */
async function open({ port, database, password }: Settings, account: string, max: number) {
  if (port === 55432 || !/^ppg_test_[0-9a-f]{16}$/.test(database)) {
    throw new Error('this is not a test database of a disposable installation');
  }
  const pool = createPool({ port, database, password });
  // Read for every new connection. Without a limit, a request would wait for a free connection for ever.
  Object.assign(pool.options, { application_name: 'ppg', connectionTimeoutMillis: 5_000, max });
  // pg.ts always starts with ppg_app. The check below refuses a connection under any account but the one asked for.
  if (account !== 'ppg_app') Object.assign(pool.options, { user: account });
  const connections = new Set<{ end(): Promise<void> }>();
  let ended = false;
  pool.on('connect', (c) => { connections.add(c); if (ended) void c.end(); });
  pool.on('remove', (c) => connections.delete(c));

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
  return {
    pool,
    /** Ends every connection at once, also one that is at work: PostgreSQL then undoes what was not saved yet. */
    cut() {
      if (ended) return;
      ended = true;
      void pool.end();
      for (const c of connections) void c.end();
    },
    /** Waits for the work that has begun. */
    async close() {
      if (ended) return;
      ended = true;
      await pool.end();
    },
  };
}

/**
 * `check` decides whether PPG may work at all (D-056, stop.ts): it is asked before every save, and a stop ends every connection at once.
 * It is no option: whoever opens a connection has to say what checks it.
 */
export async function openPostgres(settings: Settings, account: string, check: Omit<Check, 'stop' | 'close'>) {
  // ppg_app: four here and one for PPG's own look, so five as approved (ADR-001 §10).
  const { pool, cut, close } = await open(settings, account, account === 'ppg_app' ? 4 : 2);
  const running = new Set<() => void>();
  check.onStop(() => {
    cut();
    for (const stop of running) stop();
  });

  /**
   * Runs one request in one transaction. `work` returns: saved. `work` throws: nothing is saved. If the guard in the database refuses
   * the save, nothing was saved either: all of it is done once more, with a new question to the watcher. So `work` can run twice.
   */
  async function transaction<T>(context: Context, work: (query: Query) => Promise<T>): Promise<T> {
    try {
      return await once(context, work);
    } catch (err) {
      if (!refusedByGuard(err)) throw err;
      console.error(`The guard in the database refused a save (${postgresCode(err)}). PPG tries it once more.`);
      return once(context, work);
    }
  }

  async function once<T>(context: Context, work: (query: Query) => Promise<T>): Promise<T> {
    let step = 'connect';
    let stop = () => {};
    let over = () => {};
    const halted = new Promise<never>((_, reject) => { stop = () => reject(new ServiceStopped()); });
    running.add(stop);
    try {
      if (check.stopped()) throw new ServiceStopped();
      return await Promise.race([halted, withTenant(pool, context, async (db) => {
        step = 'work';
        const value = await work(async (sql, values) => (await db.query(sql, values)).rows);
        step = 'ask';
        const [save] = (await db.query(ASKING, [check.ticket])).rows; // none: nothing was written
        await check.ask(); // the last thing before the save
        step = 'save';
        if (save) over = check.saving(save.id);
        return value;
      })]);
    } catch (err) {
      if (step !== 'save' && check.stopped()) throw new ServiceStopped();
      const { message, severity, code } = err as Error & { severity?: string; code?: string };
      if (step === 'connect' && /timeout/.test(message)) throw new DatabaseBusy();
      // 25P02: `work` swallowed a database error, and PostgreSQL has given the transaction up.
      if (step === 'ask' ? code === '25P02' : step === 'save' && /nothing was saved/.test(message)) throw new Error('The database did not save the transaction');
      if (step !== 'save') throw err;
      // Only a plain error says for certain that nothing was saved. Never reported as done (SD3.1 rule 5).
      throw severity === 'ERROR' ? err : new SaveUnclear(err);
    } finally {
      running.delete(stop);
      over();
    }
  }

  return { transaction, close };
}

/** PPG's own look (stop.ts), on one connection of ppg_app that does nothing else. lost: it ended. */
export async function openLook(settings: Settings, lost: () => void) {
  const { pool, cut } = await open(settings, 'ppg_app', 1);
  pool.options.idleTimeoutMillis = 0; // it stays open
  pool.on('remove', lost);
  return {
    look: async (text: string): Promise<Seen> => (await withAnonymous(pool, (db) => db.query(text))).rows.map((r) => [r.key, r.seen]),
    end: cut,
  };
}
