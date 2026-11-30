// Creates SYNTHETIC development users. Never use real people or real email addresses.
// The example.test domain is reserved for testing and cannot receive mail.
//
//   node scripts/seed-dev.ts                    create missing users, print their new passwords
//   node scripts/seed-dev.ts --reset-passwords  give every synthetic user a new password
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { deleteSessionsForUser, hashPassword } from '../src/auth.ts';
import { databasePath } from '../src/config.ts';
import { openDatabase } from '../src/db.ts';
import { findUserByEmail, insertUser, setUserPassword } from '../src/store.ts';

const SYNTHETIC_USERS = [
  { email: 'admin@example.test', displayName: 'Platform Admin (synthetic)', isPlatformAdmin: true },
  { email: 'alice@example.test', displayName: 'Alice (synthetic)', isPlatformAdmin: false },
  { email: 'bob@example.test', displayName: 'Bob (synthetic)', isPlatformAdmin: false },
  { email: 'carol@example.test', displayName: 'Carol (synthetic)', isPlatformAdmin: false },
];

const reset = process.argv.includes('--reset-passwords');
mkdirSync(dirname(databasePath), { recursive: true });
const db = openDatabase(databasePath);

console.log(`Database: ${databasePath}\n`);
for (const u of SYNTHETIC_USERS) {
  const existing = findUserByEmail(db, u.email);
  if (existing && !reset) {
    console.log(`${u.email.padEnd(22)} already exists (use --reset-passwords for a new password)`);
    continue;
  }
  const password = randomBytes(12).toString('base64url');
  if (existing) {
    setUserPassword(db, existing.id, hashPassword(password));
    deleteSessionsForUser(db, existing.id);
  } else {
    insertUser(db, { ...u, passwordHash: hashPassword(password) });
  }
  console.log(`${u.email.padEnd(22)} password: ${password}${u.isPlatformAdmin ? '   (platform admin)' : ''}`);
}
console.log('\nThese are synthetic development accounts. Passwords are shown only once.');
