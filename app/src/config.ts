import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
export const publicDir = join(appDir, 'public');

/** Local development database. Synthetic data only; the folder is git-ignored. */
export const databasePath = process.env.PPG_DB_PATH ?? join(appDir, '.data', 'ppg-dev.sqlite');

export const port = Number(process.env.PORT ?? 3000);

/** The development server only listens on this machine. */
export const host = '127.0.0.1';
