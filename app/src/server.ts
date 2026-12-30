import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { createApp } from './app.ts';
import { host, port, postgresSettings, publicDir, requiredDatabasePath, requiredFailureRecordPath } from './config.ts';
import type { PostgresSettings } from './config.ts';
import { openDatabase } from './db.ts';
import { prepareFailureRecord } from './failure-record.ts';
import type { PostgresData } from './organization-data-pg.ts';

const postgres = postgresSettings();
const databasePath = postgres ? `PostgreSQL ${postgres.database}` : requiredDatabasePath();
const failureRecord = requiredFailureRecordPath();
const database = postgres ? await openPostgresOrStop(postgres, failureRecord) : openSqlite(databasePath);
let failures: ReturnType<typeof prepareFailureRecord>;
try {
  failures = prepareFailureRecord(failureRecord);
} catch (err) {
  console.error(`PPG did not start: ${(err as Error).message}. Check PPG_FAILURE_RECORD.`);
  process.exit(1);
}
const server = createServer(createApp(database, { publicDir, failureRecord }));

server.listen(port, host, () => {
  console.log(`PPG development server: http://${host}:${port}`);
  console.log(`Database (synthetic data only): ${databasePath}`);
  // Compare this fingerprint with a note kept elsewhere: the file alone cannot show every change.
  console.log(`Failed logout records: ${failures.events}, last fingerprint: ${failures.last ?? 'none'} (${failureRecord})`);
  for (const problem of failures.problems) console.error(`SECURITY: failed logout records: ${problem}. Investigate, and do not edit the file.`);
  console.log('Press Ctrl+C to stop.');
});

if (postgres) {
  // An orderly end: running requests finish, and the counted logouts are written to their file (PO-R4-03). A second Ctrl+C ends at once.
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'] as const) {
    process.once(signal, () => server.close(async () => {
      await (database as PostgresData).close();
      process.exit(0);
    }));
  }
}

function openSqlite(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  return openDatabase(path);
}

async function openPostgresOrStop(settings: PostgresSettings, record: string) {
  // Loaded only here, so the SQLite version never needs the PostgreSQL driver.
  const { openPostgresData } = await import('./organization-data-pg.ts');
  return openPostgresData(settings, record).catch((err: Error & { code?: string }): never => {
    console.error(`PPG did not start: PostgreSQL ${settings.database} on port ${settings.port} was refused (${err.code ?? err.message}).`);
    process.exit(1);
  });
}
