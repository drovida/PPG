// Creates SYNTHETIC development users. Never use real people or real email addresses.
// The example.test domain is reserved for testing and cannot receive mail.
//
//   node scripts/seed-dev.ts    create missing users and print their passwords
//
// On PostgreSQL (PPG_PG_DATABASE, PPG_PG_PORT, PPG_PG_MIGRATOR_PASSWORD) it works only while a change window is open:
// only then can ppg_migrator log in, and only then may it create users (migration 0006). Only hashes are sent.
//
// Users that already exist are never changed: not their password, not their sessions (D-058).
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { hashPassword } from '../src/auth.ts';
import { requiredDatabasePath } from '../src/config.ts';
import { openDatabase } from '../src/db.ts';
import { findUserByEmail, insertUser } from '../src/store.ts';

const SYNTHETIC_USERS = [
  { email: 'admin@example.test', displayName: 'Platform Admin (synthetic)', isPlatformAdmin: true },
  { email: 'alice@example.test', displayName: 'Alice (synthetic)', isPlatformAdmin: false },
  { email: 'bob@example.test', displayName: 'Bob (synthetic)', isPlatformAdmin: false },
  { email: 'carol@example.test', displayName: 'Carol (synthetic)', isPlatformAdmin: false },
];

// Checked before the database is opened, so a refused command changes nothing.
if (process.argv.length > 2) {
  console.error('seed-dev takes no options. Existing users and their passwords are never changed.');
  process.exit(1);
}

type NewUser = (typeof SYNTHETIC_USERS)[number] & { passwordHash: string };
const postgres = process.env.PPG_PG_DATABASE?.trim();
const { name, create, close } = postgres ? await openPostgresWindow(postgres) : openSqlite();

console.log(`Database: ${name}\n`);
for (const u of SYNTHETIC_USERS) {
  const password = randomBytes(12).toString('base64url');
  if (!(await create({ ...u, passwordHash: hashPassword(password) }))) {
    console.log(`${u.email.padEnd(22)} already exists (not changed)`);
    continue;
  }
  console.log(`${u.email.padEnd(22)} password: ${password}${u.isPlatformAdmin ? '   (platform admin)' : ''}`);
}
await close();
console.log('\nThese are synthetic development accounts. Passwords are shown only once.');

/** `create` answers false when the email exists already. Then it changed nothing. */
function openSqlite() {
  const name = requiredDatabasePath();
  mkdirSync(dirname(name), { recursive: true });
  const db = openDatabase(name);
  const create = async (u: NewUser) => !findUserByEmail(db, u.email) && Boolean(insertUser(db, u));
  return { name, create, close: async () => db.close() };
}

async function openPostgresWindow(database: string) {
  const { openPostgres } = await import('../src/postgres.ts');
  // Not covered by PPG's own stop (stop.ts): it runs as ppg_migrator, in a change window, while PPG is ended (RVD-06, open).
  const unchecked = { ask: async () => {}, stopped: () => false, onStop: () => {}, ticket: '', saving: () => () => {} };
  const { transaction, close } = await openPostgres({ port: Number(process.env.PPG_PG_PORT), database, password: process.env.PPG_PG_MIGRATOR_PASSWORD ?? '' }, 'ppg_migrator', unchecked)
    .catch((err: Error & { code?: string }): never => {
      console.error(`No users were created: PostgreSQL ${database} was refused (${err.code ?? err.message}). Is a change window open?`);
      process.exit(1);
    });
  const create = (u: NewUser) =>
    transaction({ token: '' }, async (query) =>
      (await query('SELECT ppg_admin.create_user($1, $2, $3, $4) AS id', [u.email, u.displayName, u.passwordHash, u.isPlatformAdmin]))[0].id !== null);
  return { name: `PostgreSQL ${database}`, create, close };
}
