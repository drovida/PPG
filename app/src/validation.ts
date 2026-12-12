import type { IncomingMessage } from 'node:http';
import { HttpError } from './errors.ts';

const MAX_BODY_BYTES = 16 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const bad = (code: string, message: string) => new HttpError(400, code, message);

export async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const contentType = String(req.headers['content-type'] ?? '').toLowerCase();
  if (!contentType.startsWith('application/json')) {
    throw new HttpError(415, 'unsupported_media_type', 'Content-Type must be application/json');
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'payload_too_large', 'Request body is too large');
    chunks.push(chunk as Buffer);
  }
  let data: unknown;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw bad('invalid_json', 'Request body is not valid JSON');
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw bad('invalid_body', 'Request body must be a JSON object');
  }
  return data as Record<string, unknown>;
}

/** Unknown fields are rejected, so a caller cannot slip in e.g. an organizationId. */
export function onlyFields(body: Record<string, unknown>, allowed: string[]): void {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) throw bad('unknown_field', `Unknown field: ${key}`);
  }
}

// Characters a person cannot see or that change how a name is displayed: control
// characters (C0 and C1), invisible formatting characters (zero-width spaces, joiners,
// byte-order mark, direction overrides and isolates), surrogates, private-use and
// unassigned code points, line/paragraph separators, and every space except the
// ordinary space (for example the no-break space). Letters with accents are allowed.
const UNSUPPORTED_NAME_CHARS = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}]|[^\P{Zs} ]/u;

/**
 * Organization and FCP names. Checked before any trimming, so nothing invisible is
 * removed silently. Stored in Unicode NFC form with runs of spaces collapsed, so two
 * names that look the same are the same (duplicates are then caught by the database).
 */
export function validName(value: unknown, field: string): string {
  if (typeof value !== 'string') throw bad('invalid_field', `${field} is required`);
  const normalized = value.normalize('NFC');
  if (UNSUPPORTED_NAME_CHARS.test(normalized)) {
    throw bad('invalid_field', `${field} contains invisible or unsupported characters. Please type it again by hand.`);
  }
  const s = normalized.replace(/ {2,}/g, ' ').replace(/^ | $/g, '');
  if (s.length < 2 || s.length > 200) throw bad('invalid_field', `${field} must be 2 to 200 characters`);
  return s;
}

/**
 * Comparison form of a name: two names that differ only in letter case have the same key
 * (D-052). The database's own NOCASE ignores case only for A to Z, not for É and é.
 * Upper case first, then lower case, so that letters with several forms also match
 * (for example ß and SS). Accents are kept: Bénie and Benie are different names.
 * For comparing only; never shown to users.
 */
export function nameKey(name: string): string {
  return name.normalize('NFC').toUpperCase().toLowerCase().normalize('NFC');
}

export function validCode(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw bad('invalid_field', 'code must be text');
  const s = value.trim();
  if (!/^[A-Za-z0-9._-]{1,50}$/.test(s)) {
    throw bad('invalid_field', 'code may contain only letters, digits, dot, dash and underscore (max 50)');
  }
  return s;
}

// Visible ASCII only (no spaces). This rejects invisible characters pasted from
// formatted text (zero-width spaces, no-break spaces, direction marks, BOM),
// control characters and look-alike letters. Error messages never repeat the
// submitted address.
const PRINTABLE_ASCII = /^[\x21-\x7e]+$/;

export function validEmail(value: unknown, field = 'email'): string {
  if (typeof value !== 'string') throw bad('invalid_field', `${field} is required`);
  // Only ordinary spaces are trimmed. String.trim() would also silently remove a
  // leading byte-order mark or no-break spaces, which must be rejected instead.
  const s = value.replace(/^ +| +$/g, '').toLowerCase();
  if (s.length === 0) throw bad('invalid_field', `${field} is required`);
  if (!PRINTABLE_ASCII.test(s)) {
    throw bad('invalid_field', `${field} contains invisible or unsupported characters. Please type it again by hand.`);
  }
  if (s.length > 254 || !/^[^@]+@[^@]+\.[^@]+$/.test(s)) throw bad('invalid_field', `${field} is not a valid email`);
  return s;
}

export function validLoginPassword(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 1024) {
    throw bad('invalid_field', 'password is required');
  }
  return value;
}

export const isUuid = (value: string): boolean => UUID.test(value);
