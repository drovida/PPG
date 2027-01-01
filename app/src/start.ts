import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { createApp, createStoppedApp } from './app.ts';
import { host, port, postgresSettings, publicDir, requiredDatabasePath, requiredFailureRecordPath } from './config.ts';
import type { PostgresSettings } from './config.ts';
import { openDatabase } from './db.ts';
import { prepareFailureRecord, unidentifiedLogouts } from './failure-record.ts';
import type { PostgresData } from './organization-data-pg.ts';
import { notSignedOut } from './sign-in-pg.ts';
import type { Check } from './stop.ts';

/**
 * Starts the server. openCheck: what decides on PostgreSQL whether PPG may work (D-056). server.ts gives the real one. It is handed
 * over here because only a program can then give another one, as the tests do, and never a setting.
 */
export async function start(openCheck: (settings: PostgresSettings) => Promise<Check>): Promise<void> {
  const postgres = postgresSettings();
  const databasePath = postgres ? `PostgreSQL ${postgres.database}` : requiredDatabasePath();
  const failureRecord = requiredFailureRecordPath();
  const sqlite = postgres ? null : openSqlite(databasePath);
  let failures: ReturnType<typeof prepareFailureRecord>;
  try {
    failures = prepareFailureRecord(failureRecord);
  } catch (err) {
    console.error(`PPG did not start: ${(err as Error).message}. Check PPG_FAILURE_RECORD.`);
    process.exit(1);
  }

  // The network port comes first: a second PPG ends here, before it touches the service record of the first. On PostgreSQL every
  // request gets "service stopped" until the check has said that PPG may serve.
  const early = unidentifiedLogouts(failureRecord);
  let handle = sqlite ? createApp(sqlite, { publicDir, failureRecord }) : createStoppedApp(() => { early.add('service_stopped'); return notSignedOut(); });
  const server = createServer((req, res) => handle(req, res));
  await new Promise<void>((resolve) => {
    server.once('error', (err: NodeJS.ErrnoException) => {
      console.error(`PPG did not start: it cannot use port ${port} (${err.code}).`);
      process.exit(1);
    });
    server.listen(port, host, resolve);
  });

  if (postgres) {
    const check = await openCheck(postgres);
    const database = check.stopped() ? null : await openPostgresOrStop(postgres, failureRecord, check);
    if (database) handle = createApp(database, { publicDir, failureRecord });
    // An orderly end: running requests finish, and the counted logouts are written to their file (PO-R4-03). A second Ctrl+C ends at once.
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'] as const) {
      process.once(signal, () => server.close(async () => {
        await database?.close();
        early.flush();
        await check.close();
        process.exit(0);
      }));
    }
    if (check.stopped()) {
      console.log(`PPG is stopped: http://${host}:${port} answers every request with "service stopped".`);
      return;
    }
  }
  console.log(`PPG development server: http://${host}:${port}`);
  console.log(`Database (synthetic data only): ${databasePath}`);
  // Compare this fingerprint with a note kept elsewhere: the file alone cannot show every change.
  console.log(`Failed logout records: ${failures.events}, last fingerprint: ${failures.last ?? 'none'} (${failureRecord})`);
  for (const problem of failures.problems) console.error(`SECURITY: failed logout records: ${problem}. Investigate, and do not edit the file.`);
  console.log('Press Ctrl+C to stop.');
}

function openSqlite(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  return openDatabase(path);
}

/** null: PPG has stopped meanwhile. */
async function openPostgresOrStop(settings: PostgresSettings, record: string, check: Check): Promise<PostgresData | null> {
  // Loaded only here, so the SQLite version never needs the PostgreSQL driver.
  const { openPostgresData } = await import('./organization-data-pg.ts');
  return openPostgresData(settings, record, check).catch((err: Error & { code?: string }) => {
    if (check.stopped()) return null;
    const why = `PostgreSQL ${settings.database} on port ${settings.port} was refused (${err.code ?? err.message})`;
    check.stop(why);
    console.error(`PPG did not start: ${why}.`);
    process.exit(1);
  });
}
