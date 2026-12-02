import type { DatabaseSync } from 'node:sqlite';

export type Role = 'org_admin' | 'member';

/**
 * Proof that a user is a member of one organization. All organization-owned
 * data access (store.ts) requires one. It can only be created here, from the
 * server-side memberships table, never from request input.
 */
export interface TenantContext {
  readonly organizationId: string;
  readonly userId: string;
  readonly role: Role;
}

const issued = new WeakSet<object>();

export function resolveTenantContext(
  db: DatabaseSync,
  userId: string,
  organizationId: string,
): TenantContext | null {
  // Security Governance §2 is re-checked here on every request, not only when the
  // membership was created: a platform administrator never gets a context, even if
  // a membership row exists (for example after a later change to the user's flag).
  const row = db
    .prepare(
      `SELECT m.role FROM memberships m JOIN users u ON u.id = m.user_id
        WHERE m.user_id = ? AND m.organization_id = ? AND u.is_platform_admin = 0`,
    )
    .get(userId, organizationId) as { role: Role } | undefined;
  if (!row) return null;
  const ctx: TenantContext = Object.freeze({ organizationId, userId, role: row.role });
  issued.add(ctx);
  return ctx;
}

/** Rejects hand-made or copied objects: only contexts issued above are accepted. */
export function assertTenantContext(ctx: unknown): asserts ctx is TenantContext {
  if (typeof ctx !== 'object' || ctx === null || !issued.has(ctx)) {
    throw new Error('Organization data access requires a TenantContext from resolveTenantContext()');
  }
}
