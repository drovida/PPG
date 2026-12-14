import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { createApp } from './app.ts';
import { host, port, publicDir, requiredDatabasePath } from './config.ts';
import { openDatabase } from './db.ts';

const databasePath = requiredDatabasePath();
if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });
const db = openDatabase(databasePath);
const server = createServer(createApp(db, { publicDir }));

server.listen(port, host, () => {
  console.log(`PPG development server: http://${host}:${port}`);
  console.log(`Database (synthetic data only): ${databasePath}`);
  console.log('Press Ctrl+C to stop.');
});
