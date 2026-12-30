import { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import type { ScryptOptions } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function parse(stored: string) {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return null;
  const [, n, r, p, salt, hash] = parts;
  return { salt: Buffer.from(salt, 'base64'), expected: Buffer.from(hash, 'base64'), cost: { N: Number(n), r: Number(r), p: Number(p) } };
}

export function verifyPassword(password: string, stored: string): boolean {
  const s = parse(stored);
  return s !== null && timingSafeEqual(scryptSync(password, s.salt, s.expected.length, s.cost), s.expected);
}

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, length: number, cost: ScryptOptions) => Promise<Buffer>;
/** The same answer, while other requests go on. */
export async function verifyPasswordAsync(password: string, stored: string): Promise<boolean> {
  const s = parse(stored);
  return s !== null && timingSafeEqual(await scryptAsync(password, s.salt, s.expected.length, s.cost), s.expected);
}

/** Verified when the email is unknown, so a failed login takes the same time either way. */
export const DUMMY_PASSWORD_HASH = hashPassword(randomBytes(16).toString('hex'));

const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

/** Returns a random bearer token. Only its SHA-256 hash is stored. */
export function createSession(db: DatabaseSync, userId: string, ttlMs: number): string {
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    hashToken(token),
    userId,
    new Date(now).toISOString(),
    new Date(now + ttlMs).toISOString(),
  );
  return token;
}

/** Returns the user id for a valid, unexpired token, otherwise null. */
export function resolveSession(db: DatabaseSync, token: string): string | null {
  const tokenHash = hashToken(token);
  const row = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?').get(tokenHash) as
    | { user_id: string; expires_at: string }
    | undefined;
  if (!row) return null;
  if (row.expires_at <= new Date().toISOString()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return row.user_id;
}

export function deleteSession(db: DatabaseSync, token: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

export function deleteSessionsForUser(db: DatabaseSync, userId: string): void {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}
