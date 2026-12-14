import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { createApp } from './app.ts';
import { host, port, publicDir, requiredDatabasePath, requiredFailureRecordPath } from './config.ts';
import { openDatabase } from './db.ts';
import { prepareFailureRecord } from './failure-record.ts';

const databasePath = requiredDatabasePath();
const failureRecord = requiredFailureRecordPath();
if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });
const db = openDatabase(databasePath);
let failures: ReturnType<typeof prepareFailureRecord>;
try {
  failures = prepareFailureRecord(failureRecord);
} catch (err) {
  console.error(`PPG did not start: ${(err as Error).message}. Check PPG_FAILURE_RECORD.`);
  process.exit(1);
}
const server = createServer(createApp(db, { publicDir, failureRecord }));

server.listen(port, host, () => {
  console.log(`PPG development server: http://${host}:${port}`);
  console.log(`Database (synthetic data only): ${databasePath}`);
  // Compare this fingerprint with a note kept elsewhere: the file alone cannot show every change.
  console.log(`Failed logout records: ${failures.events}, last fingerprint: ${failures.last ?? 'none'} (${failureRecord})`);
  for (const problem of failures.problems) console.error(`SECURITY: failed logout records: ${problem}. Investigate, and do not edit the file.`);
  console.log('Press Ctrl+C to stop.');
});
