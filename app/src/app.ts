import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { CODE_FORMATS } from './code-formats.ts';
import { APPROVED_COUNTRIES } from './countries.ts';
import { createSession, deleteSession, DUMMY_PASSWORD_HASH, resolveSession, verifyPassword } from './auth.ts';
import { isDatabaseBusy, withTransaction } from './db.ts';
import { HttpError, isPostgresBusy, notFound, postgresCode, ServiceStopped, unauthenticated } from './errors.ts';
import { recordLogoutFailure } from './failure-record.ts';
import { sqliteOrganizationData } from './organization-data.ts';
import type { DuplicateUnit, OrganizationData } from './organization-data.ts';
import type { PostgresData } from './organization-data-pg.ts';
import * as store from './store.ts';
import type { Unit, User } from './store.ts';
import type { Role } from './tenancy.ts';
import { isUuid, onlyFields, readJson, validCode, validCodeFormat, validCountry, validEmail, validLoginPassword, validName } from './validation.ts';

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
type Body = () => Promise<Record<string, unknown>>;
type Answer = [status: number, body: unknown];
type Handler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;
const BEARER = /^Bearer ([A-Za-z0-9_-]{43})$/;

/** What a stopped PPG says, whatever was asked. Only a sign-out gets words of its own, and is counted. */
function stoppedAnswer(req: IncomingMessage, refuseSignOut: () => ServiceStopped): ServiceStopped {
  const signOut = req.method === 'POST' && requestUrl(req.url ?? '/')?.pathname === '/api/logout' && BEARER.test(String(req.headers.authorization ?? ''));
  return signOut ? refuseSignOut() : new ServiceStopped('PPG has stopped. Nothing was read or saved.');
}
/** PPG without any way to the database: before it may serve, and when it may not start (stop.ts). Every request gets the same answer. */
export const createStoppedApp = (refuseSignOut: () => ServiceStopped): Handler => async (req, res) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  sendError(res, stoppedAnswer(req, refuseSignOut));
};

export function createApp(source: DatabaseSync | PostgresData, options: { publicDir: string; sessionTtlMs?: number; failureRecord: string }): Handler {
  const postgres = 'request' in source ? source : null;
  const db = source as DatabaseSync; // used only when there is no `postgres`
  const sessionTtlMs = options.sessionTtlMs ?? DEFAULT_SESSION_TTL_MS;
  const files = new Map<string, { body: Buffer; type: string }>();
  for (const [path, [file, type]] of Object.entries(STATIC_FILES)) {
    files.set(path, { body: readFileSync(join(options.publicDir, file)), type });
  }

  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
    const url = requestUrl(req.url ?? '/');
    const check = url?.pathname.startsWith('/api/') ? postgres?.check : undefined;
    try {
      // D-056: a question before every operation. A stopped PPG gives out nothing, its pages included.
      if (postgres && (postgres.check.stopped() || (check && !(await isClear(check))))) throw stoppedAnswer(req, postgres.accounts.refuseSignOut);
      if (!url) throw notFound();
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
      // An error is an answer too, and can say what was read. So it needs a clean check like every other.
      sendError(res, err instanceof ServiceStopped || !check || (await isClear(check)) ? err : new ServiceStopped());
    }
  };

  /** Sends what was read or saved, but only after a clean check that was asked for now. */
  async function answer(res: ServerResponse, status: number, body?: unknown): Promise<void> {
    await postgres?.check.ask();
    send(res, status, body);
  }

  async function routeApi(method: string, parts: string[], req: IncomingMessage, res: ServerResponse) {
    if (parts.length === 1 && parts[0] === 'login') {
      if (method !== 'POST') throw methodNotAllowed();
      return login(req, res);
    }
    if (postgres) return routeOnPostgres(postgres, method, parts, req, res);

    const auth = authenticate(req);

    if (parts.length === 1 && parts[0] === 'logout') {
      if (method !== 'POST') throw methodNotAllowed();
      try {
        // Together first, so a crash between the two can never end a session without an audit event.
        withTransaction(db, () => {
          deleteSession(db, auth.token);
          store.recordAudit(db, {
            actorUserId: auth.user.id,
            organizationId: null,
            action: 'auth.logout',
            targetType: 'user',
            targetId: auth.user.id,
          });
        });
      } catch (err) {
        // The session ends even when the audit write fails (D-054). If this fails too, the
        // session is still valid and the caller gets a plain 500.
        // Busy, or not undone: then nothing is certain, so the user is not told "signed out".
        if (isDatabaseBusy(err) || db.isTransaction) throw err;
        try {
          deleteSession(db, auth.token);
        } catch (stillOpen) {
          console.error('SECURITY: a logout failed and the session is still open.');
          throw stillOpen;
        }
        const recorded = recordLogoutFailure(options.failureRecord, auth.user.id, err);
        console.error(`SECURITY: a logout is missing from the audit trail. Separate record saved: ${recorded ? 'yes' : 'NO'}.`);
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
    return send(res, ...(await route(method, parts, () => readJson(req), sqliteOrganizationData(db, auth.user))));
  }

  async function routeOnPostgres(data: PostgresData, method: string, parts: string[], req: IncomingMessage, res: ServerResponse) {
    const token = bearerToken(req);
    const [name] = parts;
    if (parts.length === 1 && (name === 'logout' || name === 'me')) {
      const allowed = method === (name === 'logout' ? 'POST' : 'GET');
      if (name === 'logout' && allowed) {
        await data.accounts.signOut(token);
        return answer(res, 204);
      }
      const user = await data.accounts.whoIs(token);
      if (!allowed) throw methodNotAllowed();
      return answer(res, 200, { user });
    }
    // The whole request is one transaction, which must not wait for the caller. So the body is read
    // first, and an error in it is kept until the checks that come before it have passed (SD3.1 rule 1).
    let body: Body = () => readJson(req);
    if (method === 'POST' || method === 'PATCH') {
      const read = await readJson(req).then((value) => ({ value }), (error: unknown) => ({ error }));
      body = async () => {
        if ('error' in read) throw read.error;
        return read.value;
      };
    }
    // The answer is sent only after the transaction is saved.
    const result = await data.request(token, name === 'organizations' ? parts[1] : undefined, (organizationData) => route(method, parts, body, organizationData));
    return answer(res, ...result);
  }

  /** Everything a signed-in user can do with organizations and FCPs. The same rules for both databases. */
  async function route(method: string, parts: string[], body: Body, data: OrganizationData): Promise<Answer> {
    if (parts.length === 1 && parts[0] === 'code-formats') {
      if (method !== 'GET') throw methodNotAllowed();
      return [200, { countries: APPROVED_COUNTRIES, formats: CODE_FORMATS }];
    }
    if (parts[0] === 'organizations') {
      if (parts.length === 1) {
        if (method === 'GET') return [200, { organizations: await data.listOrganizations() }];
        if (method === 'POST') return createOrganization(body, data);
        throw methodNotAllowed();
      }
      if (parts[2] === 'country-and-format' && parts.length === 3) {
        return setCountryAndFormat(method, body, data, parts[1]);
      }
      if (parts[2] === 'units' && (parts.length === 3 || parts.length === 4)) {
        const known: Record<string, string> = parts.length === 3 ? { GET: 'units.list', POST: 'units.create' } : { GET: 'units.read', PATCH: 'units.correct_name' };
        // Membership is resolved before anything else, so a non-member learns nothing,
        // not even whether the organization or unit exists.
        const role = await roleOr404(data, parts[1], known[method] ?? 'units.unsupported_method');
        if (parts.length === 3) {
          if (method === 'GET') return [200, { units: await data.listUnits() }];
          if (method === 'POST') return createUnit(body, data, role);
          throw methodNotAllowed();
        }
        if (method === 'GET') return [200, { unit: await unitOr404(data, parts[3], 'units.read') }];
        if (method === 'PATCH') return correctUnitName(body, data, role, parts[3]);
        throw methodNotAllowed();
      }
    }
    throw notFound();
  }

  async function login(req: IncomingMessage, res: ServerResponse) {
    const body = await readJson(req);
    onlyFields(body, ['email', 'password']);
    const email = validEmail(body.email);
    const password = validLoginPassword(body.password);
    if (postgres) {
      const signedIn = await postgres.accounts.signIn(email, password, sessionTtlMs);
      if (!signedIn) throw invalidCredentials();
      await answer(res, 200, signedIn);
      if (await isClear(postgres.check)) await postgres.accounts.cleanUp(); // an operation of its own
      return;
    }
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
      throw invalidCredentials();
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

  function bearerToken(req: IncomingMessage): string {
    const match = BEARER.exec(String(req.headers.authorization ?? ''));
    if (!match) throw unauthenticated();
    return match[1];
  }

  function authenticate(req: IncomingMessage): Auth {
    const token = bearerToken(req);
    const userId = resolveSession(db, token);
    const user = userId ? store.findUserById(db, userId) : null;
    if (!user) throw unauthenticated();
    return { user, token };
  }

  async function roleOr404(data: OrganizationData, organizationId: string, operation: string): Promise<Role> {
    // Anything that is not a valid ID is free text typed by the caller. It may hold a
    // password or personal data, so it never reaches the append-only audit log (D-055).
    const validId = isUuid(organizationId) ? organizationId : null;
    const role = await data.enter(validId);
    if (!role) {
      await data.deny({ action: 'access.denied', operation, targetType: 'organization', targetId: validId });
      throw notFound();
    }
    return role;
  }

  async function createOrganization(read: Body, data: OrganizationData): Promise<Answer> {
    if (!(await data.isPlatformAdmin())) {
      // Audited before refusing. If the audit write fails the request ends in a 500,
      // and the organization is still not created.
      await data.deny({ action: 'permission.denied', operation: 'organization.create', targetType: 'organization' });
      throw new HttpError(403, 'forbidden', 'Only a platform administrator can create organizations');
    }
    const body = await read();
    onlyFields(body, ['name', 'adminEmail', 'country', 'codeFormat']);
    const name = validName(body.name, 'name');
    const adminEmail = validEmail(body.adminEmail, 'adminEmail');
    const country = validCountry(body.country);
    // Not every organization uses an approved format (D-070), but that must be said on purpose with null.
    if (body.codeFormat === undefined || body.codeFormat === '') {
      throw new HttpError(400, 'invalid_field', 'codeFormat is required: choose an approved format, or choose that the organization does not use an approved format');
    }
    const codeFormat = validCodeFormat(body.codeFormat, country);
    const created = await data.createOrganization(name, adminEmail, { country, codeFormat });
    if (created === 'admin_user_not_found') throw new HttpError(422, 'admin_user_not_found', 'No user exists with that adminEmail');
    if (created === 'platform_admin_not_allowed') {
      throw new HttpError(
        422,
        'platform_admin_not_allowed',
        'A platform administrator cannot be an organization admin. Choose an ordinary user.',
      );
    }
    if (created === 'duplicate_name') throw new HttpError(409, 'duplicate_name', 'An organization with this name already exists');
    return [201, { organization: created }];
  }

  /** D-068: a platform administrator fills the missing values of an existing organization, once. */
  async function setCountryAndFormat(method: string, read: Body, data: OrganizationData, organizationId: string): Promise<Answer> {
    if (!(await data.isPlatformAdmin())) {
      // A non-member gets the usual 404; a member of any role is refused, and both are audited.
      const operation = 'organization.set_country_and_format';
      await roleOr404(data, organizationId, operation);
      await data.deny({ action: 'permission.denied', operation, targetType: 'organization', targetId: organizationId });
      throw new HttpError(403, 'forbidden', 'Only a platform administrator can set the country and code format');
    }
    const org = isUuid(organizationId) ? await data.findOrganization(organizationId) : null;
    if (!org) throw notFound();
    if (method !== 'POST') throw methodNotAllowed();
    const body = await read();
    onlyFields(body, ['country', 'codeFormat', 'reason', 'confirmName']);
    const country = validCountry(body.country);
    const codeFormat = validCodeFormat(body.codeFormat, country);
    const reason = validName(body.reason, 'reason');
    if (validName(body.confirmName, 'confirmName') !== org.name) {
      throw new HttpError(400, 'invalid_field', 'To confirm, type the name of the organization exactly as it is shown');
    }
    const nothingToFill = org.codeFormat !== null || (org.country !== null && (org.country !== country || codeFormat === null));
    const saved = nothingToFill ? null : await data.setCountryAndFormat(org, { country, codeFormat }, reason);
    if (!saved) throw new HttpError(409, 'already_set', 'This is already set for the organization and can never be changed');
    return [200, { organization: saved }];
  }

  async function createUnit(read: Body, data: OrganizationData, role: Role): Promise<Answer> {
    await orgAdminOr403(data, role, 'unit.create', 'Only an organization administrator can add FCPs or branches');
    const body = await read();
    onlyFields(body, ['name', 'code']);
    // No approved format means no FCP: a code is permanent, so PPG never guesses (D-068).
    const format = await data.codeFormat();
    if (!format) {
      throw new HttpError(
        409,
        'code_format_missing',
        'FCPs cannot be added yet: this organization has no approved FCP code format. A platform administrator must set it.',
      );
    }
    const name = validName(body.name, 'name');
    const code = validCode(body.code, format);
    return [201, { unit: uniqueOr409(await data.createUnit({ name, code })) }];
  }

  /** D-066: only the name of an FCP can be corrected. A code or any other field is refused as unknown. */
  async function correctUnitName(read: Body, data: OrganizationData, role: Role, unitId: string): Promise<Answer> {
    await orgAdminOr403(data, role, 'unit.correct_name', 'Only an organization administrator can correct the name of an FCP or branch');
    const body = await read();
    onlyFields(body, ['name', 'reason']);
    const name = validName(body.name, 'name');
    const reason = validName(body.reason, 'reason');
    const unit = await unitOr404(data, unitId, 'units.correct_name');
    if (name === unit.name) throw new HttpError(400, 'invalid_field', 'This is already the name of the FCP');
    return [200, { unit: uniqueOr409(await data.correctUnitName(unit, name, reason)) }];
  }

  async function unitOr404(data: OrganizationData, unitId: string, operation: string): Promise<Unit> {
    const validId = isUuid(unitId) ? unitId : null;
    const unit = validId ? await data.getUnit(validId) : null;
    if (!unit) {
      // The same for an FCP of another organization and an unknown ID. Typed text is never kept (D-055).
      await data.deny({ action: 'access.denied', operation, targetType: 'unit', targetId: validId });
      throw notFound();
    }
    return unit;
  }

  async function orgAdminOr403(data: OrganizationData, role: Role, operation: string, message: string): Promise<void> {
    if (role === 'org_admin') return;
    // Audited before refusing; the actor's role in the event is read from the database.
    await data.deny({ action: 'permission.denied', operation, targetType: 'unit' });
    throw new HttpError(403, 'forbidden', message);
  }
}

/**
 * The address of a request, or null when it is malformed. A path is always a path on this
 * server: without the fixed start, "//name/api" would be read as another server's name.
 */
function requestUrl(target: string): URL | null {
  return URL.parse(target.startsWith('/') ? `http://localhost${target}` : target);
}

/** The message about a code never says whose it is: it may belong to another organization (D-065). */
function uniqueOr409(unit: Unit | DuplicateUnit): Unit {
  if (typeof unit !== 'string') return unit;
  throw new HttpError(
    409,
    'duplicate_unit',
    unit === 'duplicate_code'
      ? 'This FCP code is already assigned in PPG and can never be used again'
      : 'An FCP or branch with this name already exists in this organization',
  );
}

function invalidCredentials(): HttpError {
  return new HttpError(401, 'invalid_credentials', 'Invalid email or password');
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

const isClear = (check: PostgresData['check']): Promise<boolean> => check.ask().then(() => true, () => false);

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
  if (err instanceof ServiceStopped) return send(res, 503, { error: { code: 'service_stopped', message: err.message } });
  const code = postgresCode(err);
  console.error(code ? `Database error ${code}` : err);
  if (isDatabaseBusy(err) || isPostgresBusy(err)) {
    // Every change is one statement or one transaction, so nothing is half saved.
    send(res, 503, { error: { code: 'busy', message: 'The system is busy. Please try again in a moment.' } });
    return;
  }
  send(res, 500, { error: { code: 'internal_error', message: 'Internal server error' } });
}
