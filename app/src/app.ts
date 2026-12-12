import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { createSession, deleteSession, DUMMY_PASSWORD_HASH, resolveSession, verifyPassword } from './auth.ts';
import { isUniqueViolation, withTransaction } from './db.ts';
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
      // The session always ends first: ending it never depends on the audit write (D-054).
      // If this fails, the session is still valid and the caller gets a plain 500.
      deleteSession(db, auth.token);
      try {
        store.recordAudit(db, {
          actorUserId: auth.user.id,
          organizationId: null,
          action: 'auth.logout',
          targetType: 'user',
          targetId: auth.user.id,
        });
      } catch (err) {
        // Never reported as a normal logout. The error goes to the server console only:
        // the secure way to record this failure separately is still open in D-054.
        console.error('A logout could not be written to the audit trail.', err);
        throw new HttpError(
          500,
          'logout_audit_failed',
          'You are signed out, but the security record of this sign-out could not be saved. Please tell your administrator.',
        );
      }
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
    if (!found || !passwordOk) {
      // Never stores the submitted email or password. No actor (nobody is signed in).
      // For a known account only its user id is kept as the target, so repeated
      // attempts against one account can be detected; an unknown email has no target.
      // Both cases write one row and return the same 401.
      store.recordAudit(db, {
        actorUserId: null,
        organizationId: null,
        action: 'auth.login.failed',
        targetType: found ? 'user' : undefined,
        targetId: found?.id,
        details: { reason: 'invalid_credentials' },
      });
      throw new HttpError(401, 'invalid_credentials', 'Invalid email or password');
    }
    const { passwordHash: _omit, ...user } = found;
    // Session and audit event are written together: if the audit write fails,
    // no session exists and no token is returned.
    const token = withTransaction(db, () => {
      const issued = createSession(db, user.id, sessionTtlMs);
      store.recordAudit(db, {
        actorUserId: user.id,
        organizationId: null,
        action: 'auth.login.succeeded',
        targetType: 'user',
        targetId: user.id,
      });
      return issued;
    });
    send(res, 200, { token, user });
  }

  function authenticate(req: IncomingMessage): Auth {
    const match = /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(String(req.headers.authorization ?? ''));
    const userId = match ? resolveSession(db, match[1]) : null;
    const user = userId ? store.findUserById(db, userId) : null;
    if (!match || !user) throw new HttpError(401, 'unauthenticated', 'Sign in required');
    return { user, token: match[1] };
  }

  function tenantOr404(user: User, organizationId: string): TenantContext {
    // Anything that is not a valid ID is free text typed by the caller. It may hold a
    // password or personal data, so it never reaches the append-only audit log (D-055).
    const validId = isUuid(organizationId) ? organizationId : null;
    const ctx = validId ? resolveTenantContext(db, user.id, validId) : null;
    if (!ctx) {
      store.recordAudit(db, {
        actorUserId: user.id,
        organizationId: validId,
        action: 'access.denied',
        targetType: 'organization',
        targetId: validId ?? undefined,
      });
      throw notFound();
    }
    return ctx;
  }

  async function createOrganization(req: IncomingMessage, res: ServerResponse, user: User) {
    if (!user.isPlatformAdmin) {
      // Audited before refusing. If the audit write fails the request ends in a 500,
      // and the organization is still not created.
      store.recordAudit(db, {
        actorUserId: user.id,
        organizationId: null,
        action: 'permission.denied',
        targetType: 'organization',
        details: { operation: 'organization.create' },
      });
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
      // Audited before refusing; the actor's role is read from the database by recordAudit.
      store.recordAudit(db, {
        actorUserId: ctx.userId,
        organizationId: ctx.organizationId,
        action: 'permission.denied',
        targetType: 'unit',
        details: { operation: 'unit.create' },
      });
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
