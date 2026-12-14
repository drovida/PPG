// Creates SYNTHETIC development users. Never use real people or real email addresses.
// The example.test domain is reserved for testing and cannot receive mail.
//
//   node scripts/seed-dev.ts    create missing users and print their passwords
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

const databasePath = requiredDatabasePath();
mkdirSync(dirname(databasePath), { recursive: true });
const db = openDatabase(databasePath);

console.log(`Database: ${databasePath}\n`);
for (const u of SYNTHETIC_USERS) {
  if (findUserByEmail(db, u.email)) {
    console.log(`${u.email.padEnd(22)} already exists (not changed)`);
    continue;
  }
  const password = randomBytes(12).toString('base64url');
  insertUser(db, { ...u, passwordHash: hashPassword(password) });
  console.log(`${u.email.padEnd(22)} password: ${password}${u.isPlatformAdmin ? '   (platform admin)' : ''}`);
}
console.log('\nThese are synthetic development accounts. Passwords are shown only once.');
