import type { DatabaseSync } from 'node:sqlite';
import type { CodeFormat } from './code-formats.ts';
import { isUniqueViolation } from './db.ts';
import * as store from './store.ts';
import type { CountryAndFormat, Organization, Unit, User } from './store.ts';
import { resolveTenantContext } from './tenancy.ts';
import type { Role, TenantContext } from './tenancy.ts';

/** A refusal that is recorded in the audit trail before the caller gets the answer. */
export type Denial = {
  action: 'access.denied' | 'permission.denied';
  operation: string;
  targetType: 'organization' | 'unit';
  /** Only a valid ID, never text typed by the caller (D-055). */
  targetId?: string | null;
};
export type NoOrganization = 'admin_user_not_found' | 'platform_admin_not_allowed' | 'duplicate_name';
export type DuplicateUnit = 'duplicate_code' | 'duplicate_name';

/**
 * What one signed-in request can do with organizations and FCPs. app.ts holds the rules and the
 * answers once; this is the only part that differs between SQLite (below) and PostgreSQL
 * (organization-data-pg.ts).
 */
export interface OrganizationData {
  isPlatformAdmin(): Promise<boolean>;
  listOrganizations(): Promise<Organization[]>;
  /** For a platform administrator only. */
  findOrganization(id: string): Promise<Organization | null>;
  createOrganization(name: string, adminEmail: string, to: CountryAndFormat): Promise<Organization | NoOrganization>;
  /** null: a value was already set. */
  setCountryAndFormat(org: Organization, to: CountryAndFormat, reason: string): Promise<Organization | null>;
  /** The caller's role in the organization of the address, or null. It comes before everything below. */
  enter(organizationId: string | null): Promise<Role | null>;
  deny(denial: Denial): Promise<void>;
  codeFormat(): Promise<CodeFormat | null>;
  listUnits(): Promise<Unit[]>;
  getUnit(id: string): Promise<Unit | null>;
  createUnit(input: { name: string; code: string }): Promise<Unit | DuplicateUnit>;
  correctUnitName(unit: Unit, name: string, reason: string): Promise<Unit | DuplicateUnit>;
}

export function sqliteOrganizationData(db: DatabaseSync, user: User): OrganizationData {
  let organizationId: string | null = null;
  let ctx: TenantContext | null = null;
  // store.ts refuses anything that is not a context from resolveTenantContext, null included.
  const tenant = () => ctx as TenantContext;
  const unitOrDuplicate = (work: () => Unit): Unit | DuplicateUnit => {
    try {
      return work();
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      return /units\.code/.test((err as Error).message) ? 'duplicate_code' : 'duplicate_name';
    }
  };
  return {
    isPlatformAdmin: async () => user.isPlatformAdmin,
    listOrganizations: async () => store.listOrganizationsForUser(db, user),
    findOrganization: async (id) => store.findOrganization(db, id),
    async createOrganization(name, adminEmail, to) {
      const admin = store.findUserByEmail(db, adminEmail);
      if (!admin) return 'admin_user_not_found';
      if (admin.isPlatformAdmin) return 'platform_admin_not_allowed';
      try {
        return store.createOrganization(db, user.id, name, admin.id, to);
      } catch (err) {
        if (isUniqueViolation(err)) return 'duplicate_name';
        throw err;
      }
    },
    setCountryAndFormat: async (org, to, reason) => store.setCountryAndFormat(db, user.id, org, to, reason),
    async enter(id) {
      organizationId = id;
      ctx = id ? resolveTenantContext(db, user.id, id) : null;
      return ctx?.role ?? null;
    },
    async deny({ action, operation, targetType, targetId }) {
      store.recordAudit(db, {
        actorUserId: user.id,
        organizationId,
        action,
        targetType,
        targetId: targetId ?? undefined,
        details: action === 'permission.denied' ? { operation } : undefined,
      });
    },
    codeFormat: async () => store.codeFormatOf(db, tenant()),
    listUnits: async () => store.listUnits(db, tenant()),
    getUnit: async (id) => store.getUnit(db, tenant(), id),
    createUnit: async (input) => unitOrDuplicate(() => store.createUnit(db, tenant(), input)),
    correctUnitName: async (unit, name, reason) => unitOrDuplicate(() => store.correctUnitName(db, tenant(), unit, name, reason)),
  };
}
