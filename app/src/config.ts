import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
export const publicDir = join(appDir, 'public');

/**
 * The database named in PPG_DB_PATH. There is no default: a program that was started without
 * naming one stops here, before anything is opened, so it can never reach a real database by accident.
 */
export function requiredDatabasePath(): string {
  const path = process.env.PPG_DB_PATH?.trim();
  if (!path) {
    console.error('PPG did not start: no database was named. Set PPG_DB_PATH to the database file to use, for example a synthetic preview database.');
    process.exit(1);
  }
  return path;
}

/** `password` is that of ppg_app, `loginPassword` that of ppg_login. */
export type PostgresSettings = { port: number; database: string; password: string; loginPassword: string };

/**
 * PostgreSQL instead of SQLite, only when PPG_PG_DATABASE names a database. The two accounts and the address
 * are fixed (postgres.ts, pg.ts). null: PostgreSQL was not named.
 */
export function postgresSettings(): PostgresSettings | null {
  const database = process.env.PPG_PG_DATABASE?.trim();
  if (!database) return null;
  const pgPort = Number(process.env.PPG_PG_PORT);
  const { PPG_PG_PASSWORD: password, PPG_PG_LOGIN_PASSWORD: loginPassword } = process.env;
  if (process.env.PPG_DB_PATH?.trim() || !Number.isInteger(pgPort) || pgPort < 1 || !password || !loginPassword) {
    console.error('PPG did not start: PPG_PG_DATABASE also needs PPG_PG_PORT and PPG_PG_PASSWORD, and PPG_PG_LOGIN_PASSWORD for signing in. It cannot be used together with PPG_DB_PATH.');
    process.exit(1);
  }
  return { port: pgPort, database, password, loginPassword };
}

/** The separate file for logouts that the audit trail missed (D-054). No default: it belongs outside the database and this repository. */
export function requiredFailureRecordPath(): string {
  const path = process.env.PPG_FAILURE_RECORD?.trim();
  if (!path) {
    console.error('PPG did not start: no file was named for failed logout records. Set PPG_FAILURE_RECORD to a file outside the database and this repository.');
    process.exit(1);
  }
  return path;
}

/**
 * What PPG needs to know whether it may work on PostgreSQL (D-056, stop.ts). No default, and nothing here can switch it off.
 * The watcher's folder also holds the public key with which the Product Owner's approvals are checked.
 */
export function requiredStopPlace(): { service: string; watch: string; approver: string } {
  const [service, watch] = [process.env.PPG_SERVICE_RECORD?.trim(), process.env.PPG_WATCH_FOLDER?.trim()];
  try {
    if (service && watch) return { service, watch, approver: readFileSync(join(watch, 'approver.pub'), 'utf8') };
  } catch {
    // said below
  }
  console.error('PPG did not start: on PostgreSQL it also needs PPG_SERVICE_RECORD, a file outside the database and this repository, and PPG_WATCH_FOLDER, the folder of the running watcher.');
  process.exit(1);
}

export const port = Number(process.env.PORT ?? 3000);

/** The development server only listens on this machine. */
export const host = '127.0.0.1';
