import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/app.ts';
import { hashPassword } from '../src/auth.ts';
import { publicDir } from '../src/config.ts';
import { openDatabase } from '../src/db.ts';
import type { PostgresData } from '../src/organization-data-pg.ts';
import { findUserByEmail, insertUser } from '../src/store.ts';
import { allClear } from './all-clear.ts';
import type { Role } from './pg-test-database.ts';

/** Synthetic test password; the in-memory database is discarded after each test file. */
export const PASSWORD = 'synthetic-test-password-123';

/** The synthetic users of every test server. scripts/pg-groups.ts puts the same ones in a PostgreSQL test database. */
export const USERS = {
  admin: { email: 'admin@example.test', displayName: 'Platform Admin (synthetic)', isPlatformAdmin: true },
  alice: { email: 'alice@example.test', displayName: 'Alice (synthetic)', isPlatformAdmin: false },
  bob: { email: 'bob@example.test', displayName: 'Bob (synthetic)', isPlatformAdmin: false },
  carol: { email: 'carol@example.test', displayName: 'Carol (synthetic)', isPlatformAdmin: false },
};

// The tests run on SQLite, unless scripts/pg-groups.ts gives them a PostgreSQL test database.
const pgTest = process.env.PPG_TEST_PG ? await import('./pg-test-database.ts') : null;
export const onPostgres = pgTest !== null;

/** What the same thing looks like in each database, for example the words of a refusal. */
export const words = <T>(sqlite: T, postgres: T): T => (onPostgres ? postgres : sqlite);

/** The group's PostgreSQL test database, opened as the superuser or as one of PPG's own accounts. */
export const testDatabase = (role?: Role) => new pgTest!.TestDatabase(role) as unknown as DatabaseSync;

/**
 * A change window for scripts/seed-dev.ts on the group's PostgreSQL test database: until `close`, ppg_migrator can log in and may
 * call create_user (migration 0006), and nothing more. window_open.sql itself works only on the database "ppg".
 */
export async function migratorWindow() {
  const { scram } = await import('../scripts/pg-lifecycle.ts');
  const { database, port } = pgTest!.target;
  const password = randomBytes(24).toString('base64url');
  const right = 'EXECUTE ON FUNCTION ppg_admin.create_user(text, text, text, boolean)';
  const db = testDatabase();
  db.exec("SET log_statement = 'none'"); // on its own, so that the hash never reaches the log
  db.exec(`ALTER ROLE ppg_migrator LOGIN PASSWORD '${scram(password)}'`);
  db.exec(`GRANT ${right} TO ppg_migrator`);
  return {
    env: { PPG_DB_PATH: '', PPG_PG_DATABASE: database, PPG_PG_PORT: String(port), PPG_PG_MIGRATOR_PASSWORD: password },
    close() {
      db.exec(`REVOKE ${right} FROM ppg_migrator; ALTER ROLE ppg_migrator NOLOGIN PASSWORD NULL`);
      db.close();
    },
  };
}

/** On PostgreSQL, PPG's own account has no right to do this at all, whatever the rules of the tables say. */
export function refusedToPpg(sql: string): void {
  if (!onPostgres) return;
  const db = testDatabase('ppg_app');
  try {
    assert.throws(() => db.exec(sql), /permission denied/, sql);
  } finally {
    db.close();
  }
}

/**
 * Deletes a test's temporary folder. On Windows another program, such as a virus scanner, can
 * hold a folder or a just-closed file for a moment, and deleting it then fails at once. This
 * waits and tries again. If the folder still cannot be deleted, the error is not hidden.
 */
export const removeTempDir = (dir: string): Promise<void> =>
  rm(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });

/** What an organization needs before FCPs can be added to it (D-068). */
export const RWANDA = { country: 'RW', codeFormat: 'compassion-rw-v1' };

export type ApiResult = { status: number; json: any; headers: Headers };
/** `port`: a relay between PPG and PostgreSQL (postgres/relay.ts) instead of PostgreSQL itself. */
type Options = { sessionTtlMs?: number; databaseFile?: string; failureRecord?: string; port?: number };

let started = false;
/** One group of tests has one database, used once (D-091), and it is ready before the tests start. */
async function onTestDatabase({ failureRecord = '', port: relay }: Options) {
  if (started) throw new Error('This group of tests asked for a second database');
  started = true;
  const { database, port, appPassword, loginPassword } = pgTest!.target;
  const { openPostgresData } = await import('../src/organization-data-pg.ts');
  return { db: testDatabase(), postgres: await openPostgresData({ database, port: relay ?? port, password: appPassword, loginPassword }, failureRecord, allClear) };
}

function onSqlite(options: Options) {
  const db = openDatabase(options.databaseFile ?? ':memory:');
  const passwordHash = hashPassword(PASSWORD);
  for (const user of Object.values(USERS)) insertUser(db, { ...user, passwordHash });
  return { db, postgres: null };
}

export const startTestServer = async (options: Options = {}) => serve(onPostgres ? await onTestDatabase(options) : onSqlite(options), options);
/** On SQLite also when the tests run on PostgreSQL, to compare the two. */
export const startSqliteServer = async (options: Options = {}) => serve(onSqlite(options), options);

async function serve({ db, postgres }: { db: DatabaseSync; postgres: PostgresData | null }, options: Options) {
  const user = ({ email }: { email: string }) => {
    const { passwordHash: _omit, ...found } = findUserByEmail(db, email)!;
    return found;
  };
  const users = { admin: user(USERS.admin), alice: user(USERS.alice), bob: user(USERS.bob), carol: user(USERS.carol) };

  // Without a file, a separate record of a failed logout cannot be saved. Tests that need one name it.
  const server = createServer(createApp(postgres ?? db, { publicDir, sessionTtlMs: options.sessionTtlMs, failureRecord: options.failureRecord ?? '' }));
  server.keepAliveTimeout = 0; // a test holds this whole program still for seconds; a connection closed meanwhile would fail its next request
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  async function api(
    method: string,
    path: string,
    opts: { token?: string; body?: unknown; rawBody?: string; headers?: Record<string, string> } = {},
  ): Promise<ApiResult> {
    const headers: Record<string, string> = { ...(opts.headers ?? {}) };
    if (opts.token) headers.authorization = `Bearer ${opts.token}`;
    let body: string | undefined;
    if (opts.rawBody !== undefined) body = opts.rawBody;
    else if (opts.body !== undefined) body = JSON.stringify(opts.body);
    if (body !== undefined && !('content-type' in headers)) headers['content-type'] = 'application/json';
    const res = await fetch(baseUrl + path, { method, headers, body });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, json, headers: res.headers };
  }

  async function login(email: string): Promise<string> {
    const r = await api('POST', '/api/login', { body: { email, password: PASSWORD } });
    assert.equal(r.status, 200, `login failed for ${email}`);
    return r.json.token;
  }

  /** Makes the database refuse an event on a table (an audit action only, if given) until the returned function is called. */
  function breakOn(table: string, event: 'INSERT' | 'UPDATE' | 'DELETE', action?: string): () => void {
    const when = action ? `WHEN (NEW.action = '${action}')` : '';
    if (!postgres) {
      db.exec(`CREATE TRIGGER test_break BEFORE ${event} ON ${table} ${when} BEGIN SELECT RAISE(ABORT, 'simulated failure'); END;`);
      return () => db.exec('DROP TRIGGER IF EXISTS test_break');
    }
    db.exec(`CREATE FUNCTION public.test_break() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'simulated failure, typed-by-caller'; END $$;
             CREATE TRIGGER test_break BEFORE ${event} ON ${table} FOR EACH ROW ${when} EXECUTE FUNCTION public.test_break();`);
    return () => db.exec(`DROP TRIGGER test_break ON ${table}; DROP FUNCTION public.test_break();`);
  }

  /** Prepares records that PPG would refuse today, such as those of an earlier build. `rules` are the SQLite triggers in the way. */
  function withoutRules(rules: string[], sql: string): void {
    if (postgres) db.exec(`SET session_replication_role = replica; ${sql}; RESET session_replication_role;`);
    else db.exec(rules.map((rule) => `DROP TRIGGER IF EXISTS ${rule};`).join(' ') + sql);
  }

  async function close() {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await postgres?.close();
    db.close();
  }

  return { db, postgres, users, baseUrl, api, login, breakOn, withoutRules, close };
}

export type TestServer = Awaited<ReturnType<typeof startTestServer>>;
