import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app.ts';
import { hashPassword } from '../src/auth.ts';
import { publicDir } from '../src/config.ts';
import { openDatabase } from '../src/db.ts';
import { insertUser } from '../src/store.ts';

/** Synthetic test password; the in-memory database is discarded after each test file. */
export const PASSWORD = 'synthetic-test-password-123';

/**
 * Deletes a test's temporary folder. On Windows another program, such as a virus scanner, can
 * hold a folder or a just-closed file for a moment, and deleting it then fails at once. This
 * waits and tries again. If the folder still cannot be deleted, the error is not hidden.
 */
export const removeTempDir = (dir: string): Promise<void> =>
  rm(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });

/** What an organization needs before FCPs can be added to it (D-068). */
export const RWANDA = { country: 'RW', codeFormat: 'compassion-rw-v1' };

export type ApiResult = { status: number; json: any; headers: Headers };

export async function startTestServer(options: { sessionTtlMs?: number; databaseFile?: string; failureRecord?: string } = {}) {
  const db = openDatabase(options.databaseFile ?? ':memory:');
  const passwordHash = hashPassword(PASSWORD);
  const mk = (email: string, displayName: string, isPlatformAdmin = false) =>
    insertUser(db, { email, displayName, passwordHash, isPlatformAdmin });
  const users = {
    admin: mk('admin@example.test', 'Platform Admin (synthetic)', true),
    alice: mk('alice@example.test', 'Alice (synthetic)'),
    bob: mk('bob@example.test', 'Bob (synthetic)'),
    carol: mk('carol@example.test', 'Carol (synthetic)'),
  };

  // Without a file, a separate record of a failed logout cannot be saved. Tests that need one name it.
  const server = createServer(createApp(db, { publicDir, sessionTtlMs: options.sessionTtlMs, failureRecord: options.failureRecord ?? '' }));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  async function api(
    method: string,
    path: string,
    opts: { token?: string; body?: unknown; rawBody?: string; headers?: Record<string, string> } = {},
  ): Promise<ApiResult> {
    const headers: Record<string, string> = { ...(opts.headers ?? {}) };
    if (opts.token) headers.authorization = `Bearer ${opts.token}`;
    let body: string | undefined;
    if (opts.rawBody !== undefined) body = opts.rawBody;
    else if (opts.body !== undefined) body = JSON.stringify(opts.body);
    if (body !== undefined && !('content-type' in headers)) headers['content-type'] = 'application/json';
    const res = await fetch(baseUrl + path, { method, headers, body });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, json, headers: res.headers };
  }

  async function login(email: string): Promise<string> {
    const r = await api('POST', '/api/login', { body: { email, password: PASSWORD } });
    assert.equal(r.status, 200, `login failed for ${email}`);
    return r.json.token;
  }

  async function close() {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  }

  return { db, users, baseUrl, api, login, close };
}

export type TestServer = Awaited<ReturnType<typeof startTestServer>>;
