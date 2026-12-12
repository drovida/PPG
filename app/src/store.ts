import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { withTransaction } from './db.ts';
import { assertTenantContext } from './tenancy.ts';
import type { Role, TenantContext } from './tenancy.ts';
import { nameKey } from './validation.ts';

export interface User {
  id: string;
  email: string;
  displayName: string;
  isPlatformAdmin: boolean;
}

export interface Organization {
  id: string;
  name: string;
  createdAt: string;
  /** The caller's role in this organization; null when the caller is not a member. */
  myRole: Role | null;
}

export interface Unit {
  id: string;
  organizationId: string;
  name: string;
  code: string | null;
  createdAt: string;
}

const now = (): string => new Date().toISOString();

type UserRow = {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  is_platform_admin: number;
};

const toUser = (r: UserRow): User => ({
  id: r.id,
  email: r.email,
  displayName: r.display_name,
  isPlatformAdmin: r.is_platform_admin === 1,
});

type UnitRow = { id: string; organization_id: string; name: string; code: string | null; created_at: string };

const toUnit = (r: UnitRow): Unit => ({
  id: r.id,
  organizationId: r.organization_id,
  name: r.name,
  code: r.code,
  createdAt: r.created_at,
});

// ---------- Users (platform level, not organization-owned) ----------

export function insertUser(
  db: DatabaseSync,
  input: { email: string; displayName: string; passwordHash: string; isPlatformAdmin: boolean },
): User {
  const id = randomUUID();
  db.prepare(
    'INSERT INTO users (id, email, display_name, password_hash, is_platform_admin, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, input.email, input.displayName, input.passwordHash, input.isPlatformAdmin ? 1 : 0, now());
  return { id, email: input.email, displayName: input.displayName, isPlatformAdmin: input.isPlatformAdmin };
}

export function setUserPassword(db: DatabaseSync, userId: string, passwordHash: string): void {
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, userId);
}

export function findUserByEmail(db: DatabaseSync, email: string): (User & { passwordHash: string }) | null {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
  return row ? { ...toUser(row), passwordHash: row.password_hash } : null;
}

export function findUserById(db: DatabaseSync, id: string): User | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
  return row ? toUser(row) : null;
}

// ---------- Audit (append-only; enforced by database triggers) ----------

export type ActorRole = 'platform_admin' | Role;

/**
 * The actor's role when the event happens, read from the database (never from request
 * input): platform_admin, or the actor's membership role in the event's organization.
 * NULL means the actor has no role there (for example a denied non-member) or there is
 * no actor.
 */
function actorRoleAt(db: DatabaseSync, actorUserId: string | null, organizationId: string | null): ActorRole | null {
  if (!actorUserId) return null;
  const user = db.prepare('SELECT is_platform_admin FROM users WHERE id = ?').get(actorUserId) as
    | { is_platform_admin: number }
    | undefined;
  if (user?.is_platform_admin === 1) return 'platform_admin';
  if (!organizationId) return null;
  const membership = db
    .prepare('SELECT role FROM memberships WHERE user_id = ? AND organization_id = ?')
    .get(actorUserId, organizationId) as { role: Role } | undefined;
  return membership?.role ?? null;
}

export function recordAudit(
  db: DatabaseSync,
  event: {
    actorUserId: string | null;
    organizationId: string | null;
    action: string;
    targetType?: string;
    targetId?: string;
    details?: Record<string, unknown>;
  },
): void {
  db.prepare(
    'INSERT INTO audit_events (occurred_at, actor_user_id, actor_role, organization_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(
    now(),
    event.actorUserId,
    actorRoleAt(db, event.actorUserId, event.organizationId),
    event.organizationId,
    event.action,
    event.targetType ?? null,
    event.targetId ?? null,
    event.details ? JSON.stringify(event.details) : null,
  );
}

// ---------- Organizations and memberships ----------

/** Creates the organization and makes `adminUserId` its first organization admin. */
export function createOrganization(
  db: DatabaseSync,
  actorUserId: string,
  name: string,
  adminUserId: string,
): Organization {
  const id = randomUUID();
  const createdAt = now();
  withTransaction(db, () => {
    db.prepare('INSERT INTO organizations (id, name, name_key, created_at, created_by) VALUES (?, ?, ?, ?, ?)').run(
      id,
      name,
      nameKey(name),
      createdAt,
      actorUserId,
    );
    insertMembership(db, actorUserId, id, adminUserId, 'org_admin');
    recordAudit(db, {
      actorUserId,
      organizationId: id,
      action: 'organization.created',
      targetType: 'organization',
      targetId: id,
      details: { name },
    });
  });
  // The creating platform administrator is never a member (see insertMembership).
  return { id, name, createdAt, myRole: null };
}

export class PlatformAdminMembershipError extends Error {
  constructor() {
    super('A platform administrator cannot be given routine access to an organization (Security Governance §2)');
  }
}

function insertMembership(db: DatabaseSync, actorUserId: string, organizationId: string, userId: string, role: Role) {
  // Security Governance §2: the Platform Administrator has no routine access to
  // tenant business data. Any membership gives that access, so none is allowed.
  const target = db.prepare('SELECT is_platform_admin FROM users WHERE id = ?').get(userId) as
    | { is_platform_admin: number }
    | undefined;
  if (target?.is_platform_admin === 1) throw new PlatformAdminMembershipError();
  db.prepare(
    'INSERT INTO memberships (user_id, organization_id, role, created_at, created_by) VALUES (?, ?, ?, ?, ?)',
  ).run(userId, organizationId, role, now(), actorUserId);
  recordAudit(db, {
    actorUserId,
    organizationId,
    action: 'membership.granted',
    targetType: 'user',
    targetId: userId,
    details: { role },
  });
}

/** Used by setup scripts and tests. Not exposed over HTTP in Feature 01. */
export function addMembership(db: DatabaseSync, actorUserId: string, organizationId: string, userId: string, role: Role) {
  withTransaction(db, () => insertMembership(db, actorUserId, organizationId, userId, role));
}

/**
 * Members see the organizations they belong to. A platform administrator also
 * sees every organization's name for provisioning (myRole is null where they are
 * not a member), but not the organization's records (Security Governance §2).
 */
export function listOrganizationsForUser(db: DatabaseSync, user: User): Organization[] {
  type Row = { id: string; name: string; created_at: string; role: Role | null };
  // A platform administrator never has an organization role (see resolveTenantContext),
  // so no membership role is shown, even if a membership row exists.
  const rows = (
    user.isPlatformAdmin
      ? db.prepare('SELECT o.id, o.name, o.created_at, NULL AS role FROM organizations o ORDER BY o.name').all()
      : db
          .prepare(
            `SELECT o.id, o.name, o.created_at, m.role
               FROM organizations o
               JOIN memberships m ON m.organization_id = o.id AND m.user_id = ?
              ORDER BY o.name`,
          )
          .all(user.id)
  ) as Row[];
  return rows.map((r) => ({ id: r.id, name: r.name, createdAt: r.created_at, myRole: r.role ?? null }));
}

// ---------- Units (FCPs / branches): organization-owned ----------
// Every function takes a TenantContext and filters on its organizationId.
// Request input never supplies the organization id for these queries.

export function listUnits(db: DatabaseSync, ctx: TenantContext): Unit[] {
  assertTenantContext(ctx);
  const rows = db
    .prepare('SELECT * FROM units WHERE organization_id = ? ORDER BY name')
    .all(ctx.organizationId) as UnitRow[];
  return rows.map(toUnit);
}

export function getUnit(db: DatabaseSync, ctx: TenantContext, unitId: string): Unit | null {
  assertTenantContext(ctx);
  const row = db
    .prepare('SELECT * FROM units WHERE organization_id = ? AND id = ?')
    .get(ctx.organizationId, unitId) as UnitRow | undefined;
  return row ? toUnit(row) : null;
}

export function createUnit(db: DatabaseSync, ctx: TenantContext, input: { name: string; code: string | null }): Unit {
  assertTenantContext(ctx);
  const unit: Unit = {
    id: randomUUID(),
    organizationId: ctx.organizationId,
    name: input.name,
    code: input.code,
    createdAt: now(),
  };
  withTransaction(db, () => {
    db.prepare(
      'INSERT INTO units (id, organization_id, name, code, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(unit.id, unit.organizationId, unit.name, unit.code, unit.createdAt, ctx.userId);
    recordAudit(db, {
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: 'unit.created',
      targetType: 'unit',
      targetId: unit.id,
      details: { name: unit.name, code: unit.code },
    });
  });
  return unit;
}
