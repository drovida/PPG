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

/** The separate file for logouts that the audit trail missed (D-054). No default: it belongs outside the database and this repository. */
export function requiredFailureRecordPath(): string {
  const path = process.env.PPG_FAILURE_RECORD?.trim();
  if (!path) {
    console.error('PPG did not start: no file was named for failed logout records. Set PPG_FAILURE_RECORD to a file outside the database and this repository.');
    process.exit(1);
  }
  return path;
}

export const port = Number(process.env.PORT ?? 3000);

/** The development server only listens on this machine. */
export const host = '127.0.0.1';
