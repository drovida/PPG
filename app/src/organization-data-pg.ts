import { findCodeFormat } from './code-formats.ts';
import type { PostgresSettings } from './config.ts';
import { HttpError, isPostgresBusy, notFound, postgresCode, unauthenticated } from './errors.ts';
import type { DuplicateUnit, OrganizationData } from './organization-data.ts';
import { openPostgres } from './postgres.ts';
import type { Query } from './postgres.ts';
import { postgresAccounts, profile } from './sign-in-pg.ts';
import type { Check } from './stop.ts';
import type { Organization, Unit } from './store.ts';
import type { Role } from './tenancy.ts';
import { isUuid, nameKey } from './validation.ts';

// Organizations and FCPs on PostgreSQL. The database decides again for itself who the caller is and
// what they may see or change (row-level security and the functions of migrations 0003 to 0005).

export type PostgresData = Awaited<ReturnType<typeof openPostgresData>>;

export async function openPostgresData(settings: PostgresSettings, failureRecord: string, check: Check) {
  const postgres = await openPostgres(settings, 'ppg_app', check);
  const login = await openPostgres({ ...settings, password: settings.loginPassword }, 'ppg_login', check).catch(async (err) => {
    await postgres.close();
    throw err;
  });
  const { close: closeAccounts, ...accounts } = postgresAccounts(postgres, login, failureRecord);
  return {
    /** Whether PPG may work at all (D-056). */
    check,
    /** Signing in, signing out and "who am I?". */
    accounts,
    async close(): Promise<void> {
      await closeAccounts();
      await Promise.all([postgres.close(), login.close()]);
    },
    /** `organization` is the part of the address that names one, exactly as it was typed. */
    async request<T>(token: string, organization: string | undefined, work: (data: OrganizationData) => Promise<T>): Promise<T> {
      // Typed text that is not an ID never reaches the database. A fixed word tells it that there was some (D-055, D-102).
      const organizationId = organization === undefined || isUuid(organization) ? organization : 'malformed';
      const state = { denied: false, refused: false };
      const outcome = await postgres.transaction({ token, organizationId }, async (ask) => {
        state.denied = state.refused = false; // this can run a second time
        const query: Query = (sql, values) => ask(sql, values).catch((err) => {
          state.refused = postgresCode(err) !== undefined && !isPostgresBusy(err);
          throw err;
        });
        const user = await profile(query);
        if (!user) throw unauthenticated();
        try {
          return { answer: await work(organizationData(query, state, user.isPlatformAdmin)) };
        } catch (err) {
          // A recorded refusal is saved with its event. Nothing else was changed before it.
          if (state.denied && err instanceof HttpError) return { refusal: err };
          throw err;
        }
      }).catch(async (err: DatabaseError) => {
        // Nothing was saved. If the user signed out while this request ran, that is the reason, whatever the database refused.
        if (state.refused && !(await postgres.transaction({ token }, (query) => query('SELECT ppg_auth.session_user_id() AS id')))[0].id) throw unauthenticated();
        // The role was lost while this request ran, so the database refused the event, and with it the change (0006).
        if (err.code === 'PPG02') throw organization === undefined ? new HttpError(403, 'forbidden', 'Your role no longer allows this') : notFound();
        if (err.code === '42501' && /^new row violates row-level security policy (?:"\w+" )?for table "units"$/.test(err.message ?? '')) {
          // N3 of ADR-001 §4.4: PPG's own checks passed, so this is a mistake in PPG that the database stopped, or the role was just lost.
          console.error('SECURITY: the database refused an FCP that the caller may not add. PPG should have refused it first.');
          throw notFound();
        }
        throw err;
      });
      if ('refusal' in outcome) throw outcome.refusal;
      return outcome.answer;
    },
  };
}

type OrganizationRow = { id: string; name: string; created_at: Date; country: string | null; fcp_code_format: string | null; role?: Role };
const toOrganization = (r: OrganizationRow): Organization => ({
  id: r.id,
  name: r.name,
  createdAt: r.created_at.toISOString(),
  country: r.country,
  codeFormat: r.fcp_code_format,
  myRole: r.role ?? null,
});

// The application may not read when an FCP was created (D-098), so no answer has it.
type UnitRow = { id: string; organization_id: string; name: string; code: string };
const toUnit = (r: UnitRow): Unit => ({ id: r.id, organizationId: r.organization_id, name: r.name, code: r.code });

type DatabaseError = { code?: string; message?: string; constraint?: string };
/** The database function refused with this word. The same code can also mean a missing right, which is a fault. */
const refusedWith = (err: unknown, code: string, word: string) =>
  (err as DatabaseError).code === code && (err as DatabaseError).message === word;
const breaks = (err: unknown, constraint: string) =>
  (err as DatabaseError).code === '23505' && (err as DatabaseError).constraint === constraint;

function duplicateUnit(err: unknown): DuplicateUnit {
  if (breaks(err, 'units_code_key')) return 'duplicate_code';
  if (breaks(err, 'units_name_key')) return 'duplicate_name';
  throw err;
}

/** `state.denied`: a refusal was recorded. `state.refused`: the database did not carry out a statement that PPG had allowed. */
function organizationData(query: Query, state: { denied: boolean; refused: boolean }, isAdmin: boolean): OrganizationData {
  let organizationId: string | null = null;
  const forAdmin = 'SELECT id, name, created_at, country, fcp_code_format FROM ppg_api.list_organizations_for_admin()';
  return {
    isPlatformAdmin: async () => isAdmin,
    async listOrganizations() {
      const rows = await query(isAdmin
        ? `${forAdmin} ORDER BY lower(name)`
        : `SELECT o.id, o.name, o.created_at, o.country, o.fcp_code_format, m.role
             FROM ppg.organizations o JOIN ppg_auth.my_memberships() m ON m.organization_id = o.id
            ORDER BY lower(o.name)`);
      return rows.map(toOrganization);
    },
    async findOrganization(id) {
      const [row] = await query(`${forAdmin} WHERE id = $1`, [id]);
      return row ? toOrganization(row) : null;
    },
    async createOrganization(name, adminEmail, { country, codeFormat }) {
      try {
        const [row] = await query('SELECT * FROM ppg_api.create_organization($1, $2, $3, $4, $5)', [name, nameKey(name), country, codeFormat, adminEmail]);
        return toOrganization(row);
      } catch (err) {
        if (refusedWith(err, 'P0002', 'admin_user_not_found')) return 'admin_user_not_found';
        if (refusedWith(err, '22023', 'platform_admin_not_allowed')) return 'platform_admin_not_allowed';
        if (breaks(err, 'organizations_name_key')) return 'duplicate_name';
        throw err;
      }
    },
    async setCountryAndFormat(org, { country, codeFormat }, reason) {
      try {
        const [row] = await query('SELECT * FROM ppg_api.set_organization_country_and_format($1, $2, $3, $4, $5)', [
          org.id,
          country,
          codeFormat,
          findCodeFormat(codeFormat)?.pattern ?? null,
          reason,
        ]);
        return toOrganization(row);
      } catch (err) {
        if (refusedWith(err, '55000', 'already_set')) return null;
        throw err;
      }
    },
    async enter(id) {
      organizationId = id;
      return id ? (await query('SELECT ppg_auth.current_org_role() AS role'))[0].role : null;
    },
    async deny({ action, operation, targetType, targetId }) {
      await query('SELECT ppg_api.record_denial($1, $2, $3)', [action, operation, targetType === 'unit' ? (targetId ?? null) : null]);
      state.denied = true;
    },
    async codeFormat() {
      const [row] = await query('SELECT fcp_code_format FROM ppg.organizations WHERE id = $1', [organizationId]);
      return findCodeFormat(row?.fcp_code_format ?? null);
    },
    async listUnits() {
      return (await query('SELECT id, organization_id, name, code FROM ppg.units WHERE organization_id = $1 ORDER BY lower(name)', [organizationId])).map(toUnit);
    },
    async getUnit(id) {
      const [row] = await query('SELECT id, organization_id, name, code FROM ppg.units WHERE organization_id = $1 AND id = $2', [organizationId, id]);
      return row ? toUnit(row) : null;
    },
    async createUnit({ name, code }) {
      try {
        const [row] = await query('INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3) RETURNING id, organization_id, name, code', [
          organizationId,
          name,
          code,
        ]);
        return toUnit(row);
      } catch (err) {
        return duplicateUnit(err);
      }
    },
    async correctUnitName(unit, name, reason) {
      try {
        const [row] = await query('SELECT * FROM ppg_api.correct_unit_name($1, $2, $3)', [unit.id, name, reason]);
        if (row) return toUnit(row);
        state.refused = true; // the FCP can no longer be seen: the session or the role ended meanwhile
        throw notFound();
      } catch (err) {
        return duplicateUnit(err);
      }
    },
  };
}
