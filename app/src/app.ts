import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { createSession, deleteSession, DUMMY_PASSWORD_HASH, resolveSession, verifyPassword } from './auth.ts';
import { isUniqueViolation } from './db.ts';
import { HttpError, notFound } from './errors.ts';
import * as store from './store.ts';
import type { User } from './store.ts';
import { resolveTenantContext } from './tenancy.ts';
import type { TenantContext } from './tenancy.ts';
import { isUuid, onlyFields, readJson, validCode, validEmail, validLoginPassword, validName } from './validation.ts';

const STATIC_FILES: Record<string, [string, string]> = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
};

const SECURITY_HEADERS: Record<string, string> = {
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; " +
    "frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
};

const DEFAULT_SESSION_TTL_MS = 8 * 60 * 60 * 1000;

type Auth = { user: User; token: string };

export function createApp(db: DatabaseSync, options: { publicDir: string; sessionTtlMs?: number }) {
  const sessionTtlMs = options.sessionTtlMs ?? DEFAULT_SESSION_TTL_MS;
  const files = new Map<string, { body: Buffer; type: string }>();
  for (const [path, [file, type]] of Object.entries(STATIC_FILES)) {
    files.set(path, { body: readFileSync(join(options.publicDir, file)), type });
  }

  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const method = req.method ?? 'GET';
      if (url.pathname.startsWith('/api/')) {
        res.setHeader('cache-control', 'no-store');
        await routeApi(method, url.pathname.split('/').filter(Boolean).slice(1), req, res);
        return;
      }
      const file = files.get(url.pathname);
      if (method === 'GET' && file) {
        res.writeHead(200, { 'content-type': file.type });
        res.end(file.body);
        return;
      }
      throw notFound();
    } catch (err) {
      sendError(res, err);
    }
  };

  async function routeApi(method: string, parts: string[], req: IncomingMessage, res: ServerResponse) {
    if (parts.length === 1 && parts[0] === 'login') {
      if (method !== 'POST') throw methodNotAllowed();
      return login(req, res);
    }

    const auth = authenticate(req);

    if (parts.length === 1 && parts[0] === 'logout') {
      if (method !== 'POST') throw methodNotAllowed();
      deleteSession(db, auth.token);
      return send(res, 204);
    }
    if (parts.length === 1 && parts[0] === 'me') {
      if (method !== 'GET') throw methodNotAllowed();
      return send(res, 200, { user: auth.user });
    }
    if (parts[0] === 'organizations') {
      if (parts.length === 1) {
        if (method === 'GET') return send(res, 200, { organizations: store.listOrganizationsForUser(db, auth.user) });
        if (method === 'POST') return createOrganization(req, res, auth.user);
        throw methodNotAllowed();
      }
      if (parts[2] === 'units' && (parts.length === 3 || parts.length === 4)) {
        // Membership is resolved before anything else, so a non-member learns nothing,
        // not even whether the organization or unit exists.
        const ctx = tenantOr404(auth.user, parts[1]);
        if (parts.length === 3) {
          if (method === 'GET') return send(res, 200, { units: store.listUnits(db, ctx) });
          if (method === 'POST') return createUnit(req, res, ctx);
          throw methodNotAllowed();
        }
        if (method !== 'GET') throw methodNotAllowed();
        const unit = isUuid(parts[3]) ? store.getUnit(db, ctx, parts[3]) : null;
        if (!unit) throw notFound();
        return send(res, 200, { unit });
      }
    }
    throw notFound();
  }

  async function login(req: IncomingMessage, res: ServerResponse) {
    const body = await readJson(req);
    onlyFields(body, ['email', 'password']);
    const email = validEmail(body.email);
    const password = validLoginPassword(body.password);
    const found = store.findUserByEmail(db, email);
    const passwordOk = verifyPassword(password, found?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!found || !passwordOk) throw new HttpError(401, 'invalid_credentials', 'Invalid email or password');
    const { passwordHash: _omit, ...user } = found;
    send(res, 200, { token: createSession(db, user.id, sessionTtlMs), user });
  }

  function authenticate(req: IncomingMessage): Auth {
    const match = /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(String(req.headers.authorization ?? ''));
    const userId = match ? resolveSession(db, match[1]) : null;
    const user = userId ? store.findUserById(db, userId) : null;
    if (!match || !user) throw new HttpError(401, 'unauthenticated', 'Sign in required');
    return { user, token: match[1] };
  }

  function tenantOr404(user: User, organizationId: string): TenantContext {
    const ctx = isUuid(organizationId) ? resolveTenantContext(db, user.id, organizationId) : null;
    if (!ctx) {
      store.recordAudit(db, {
        actorUserId: user.id,
        organizationId: isUuid(organizationId) ? organizationId : null,
        action: 'access.denied',
        targetType: 'organization',
        targetId: organizationId.slice(0, 64),
      });
      throw notFound();
    }
    return ctx;
  }

  async function createOrganization(req: IncomingMessage, res: ServerResponse, user: User) {
    if (!user.isPlatformAdmin) {
      throw new HttpError(403, 'forbidden', 'Only a platform administrator can create organizations');
    }
    const body = await readJson(req);
    onlyFields(body, ['name', 'adminEmail']);
    const name = validName(body.name, 'name');
    const adminEmail = validEmail(body.adminEmail, 'adminEmail');
    const admin = store.findUserByEmail(db, adminEmail);
    if (!admin) throw new HttpError(422, 'admin_user_not_found', 'No user exists with that adminEmail');
    if (admin.isPlatformAdmin) {
      throw new HttpError(
        422,
        'platform_admin_not_allowed',
        'A platform administrator cannot be an organization admin. Choose an ordinary user.',
      );
    }
    try {
      return send(res, 201, { organization: store.createOrganization(db, user.id, name, admin.id) });
    } catch (err) {
      if (isUniqueViolation(err)) throw new HttpError(409, 'duplicate_name', 'An organization with this name already exists');
      throw err;
    }
  }

  async function createUnit(req: IncomingMessage, res: ServerResponse, ctx: TenantContext) {
    if (ctx.role !== 'org_admin') {
      throw new HttpError(403, 'forbidden', 'Only an organization administrator can add FCPs or branches');
    }
    const body = await readJson(req);
    onlyFields(body, ['name', 'code']);
    const name = validName(body.name, 'name');
    const code = validCode(body.code);
    try {
      return send(res, 201, { unit: store.createUnit(db, ctx, { name, code }) });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new HttpError(409, 'duplicate_unit', 'An FCP or branch with this name or code already exists in this organization');
      }
      throw err;
    }
  }
}

function methodNotAllowed(): HttpError {
  return new HttpError(405, 'method_not_allowed', 'Method not allowed');
}

function send(res: ServerResponse, status: number, body?: unknown): void {
  if (body === undefined) {
    res.writeHead(status);
    res.end();
    return;
  }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function sendError(res: ServerResponse, err: unknown): void {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  if (err instanceof HttpError) {
    if (err.status === 413) res.setHeader('connection', 'close');
    send(res, err.status, { error: { code: err.code, message: err.message } });
    return;
  }
  console.error(err);
  send(res, 500, { error: { code: 'internal_error', message: 'Internal server error' } });
}
