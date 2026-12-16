-- 0002: Feature 01's tables (B3; ADR-001 §3.4, §3.5, §4.3, §7.3, §8.2, §12 step 3, §12a). Run by pg-dev.ts migrate.
-- Tables, keys, CHECK rules, uniqueness, the registry, row-level security and the guards only. Grants, policies,
-- the defaults that need the context functions, and the functions of the application paths come with B4.
-- Until then only the owner and superusers can reach these tables, and row-level security, enabled and forced
-- with no policy, shows even the owner no rows.
-- D18: Feature 01 has no column that needs SET STATISTICS 0 (§4.5), and there are no extended statistics.
SET LOCAL ROLE ppg_owner;

-- §4.3: every relation in a PPG schema has one row here, with its class.
CREATE TABLE ppg_meta.table_classification (
  relation     text PRIMARY KEY CHECK (relation ~ '^ppg[a-z_]*\.[a-z][a-z0-9_]*$'),
  class        text NOT NULL CHECK (class IN ('tenant_root', 'tenant', 'fcp', 'identity_restricted', 'audit_restricted',
                                              'reference_global', 'meta', 'privileged')),
  decision_ref text
);

CREATE TABLE ppg_identity.users (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email             text NOT NULL,
  display_name      text NOT NULL,
  password_hash     text NOT NULL,
  is_platform_admin boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now()
);
-- Feature 01 compares emails, FCP codes and FCP names with COLLATE NOCASE, which folds A-Z only.
-- lower() in this database's C locale folds the same letters.
CREATE UNIQUE INDEX users_email_key ON ppg_identity.users (lower(email));

CREATE TABLE ppg_identity.sessions (
  token_hash text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES ppg_identity.users (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE TABLE ppg.organizations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text NOT NULL,
  -- D-052, D-077: the comparison form of the name, computed by the application as in Feature 01 (§12a item 1).
  -- Organizations are never deleted, so a name stays taken.
  name_key        text NOT NULL CONSTRAINT organizations_name_key UNIQUE,
  -- D-070: the approved countries, as in app/src/countries.ts. A new approval is a new migration that rebuilds this.
  -- shortcut: a CHECK also applies to rows from before a change; if a country is ever withdrawn, re-add it NOT VALID.
  country         text CONSTRAINT organizations_country_approved CHECK (country IN ('RW')),
  -- D-068: the format's ID from app/src/code-formats.ts. The database keeps no copy of the formats (§12a).
  fcp_code_format text CONSTRAINT organizations_format_needs_country CHECK (fcp_code_format IS NULL OR country IS NOT NULL),
  created_at      timestamptz NOT NULL DEFAULT now(),
  created_by      uuid NOT NULL REFERENCES ppg_identity.users (id)
);

CREATE TABLE ppg_identity.memberships (
  user_id         uuid NOT NULL REFERENCES ppg_identity.users (id),
  organization_id uuid NOT NULL REFERENCES ppg.organizations (id),
  role            text NOT NULL CHECK (role IN ('org_admin', 'member')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  created_by      uuid NOT NULL REFERENCES ppg_identity.users (id),
  PRIMARY KEY (user_id, organization_id)
);

-- §4.6.9 item 1a: exactly these six columns (D-094 (4)).
CREATE TABLE ppg.units (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES ppg.organizations (id),
  name            text NOT NULL,
  code            text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  created_by      uuid NOT NULL REFERENCES ppg_identity.users (id),
  -- §4.3: the key that FCP-owned tables and FCP assignments will reference with organization_id.
  CONSTRAINT units_organization_id_id_key UNIQUE (organization_id, id)
);
-- D-065: an FCP code is unique across PPG and, as FCPs are never deleted, never reused.
CREATE UNIQUE INDEX units_code_key ON ppg.units (lower(code));
-- D-066: an FCP name is unique within its Organization.
CREATE UNIQUE INDEX units_name_key ON ppg.units (organization_id, lower(name));

-- §3.4 and §4.6.9: revision 13 adds unit_id. The order of events is the identity's order: no role can choose an id.
CREATE TABLE ppg_audit.audit_events (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at     timestamptz NOT NULL DEFAULT now(),
  actor_user_id   uuid,
  actor_role      text CHECK (actor_role IN ('platform_admin', 'org_admin', 'member')),
  organization_id uuid,
  unit_id         uuid,
  action          text NOT NULL,
  target_type     text,
  target_id       text,
  details         text
);

-- §8.2: update and delete triggers on the audit table. It only raises, so it isn't a definer function.
CREATE FUNCTION ppg_audit.audit_events_append_only() RETURNS trigger LANGUAGE plpgsql
  SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only';
END $$;
REVOKE ALL ON FUNCTION ppg_audit.audit_events_append_only() FROM PUBLIC;
CREATE TRIGGER audit_events_append_only BEFORE UPDATE OR DELETE ON ppg_audit.audit_events
  FOR EACH ROW EXECUTE FUNCTION ppg_audit.audit_events_append_only();

-- §3.5 and §7.3: the two trigger functions are owned by ppg_security, which gets CREATE on the schema only for this.
-- It also needs USAGE: its GRANT names the function by schema, and PostgreSQL checks USAGE on a named schema.
GRANT USAGE, CREATE ON SCHEMA ppg TO ppg_security;
SET LOCAL ROLE ppg_security;

-- §4.6.9 item 1a, D-065, D-066: only an FCP's name can change.
CREATE FUNCTION ppg.units_fixed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF (NEW.id, NEW.organization_id, NEW.code, NEW.created_at, NEW.created_by)
     IS DISTINCT FROM (OLD.id, OLD.organization_id, OLD.code, OLD.created_at, OLD.created_by) THEN
    RAISE EXCEPTION 'Only the name of an FCP can change';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ppg.units_fixed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg.units_fixed() TO ppg_owner;

-- §12a item 2, D-068: a new Organization needs a country (as in Feature 01); the country and the format are
-- each filled once and then never change.
CREATE FUNCTION ppg.organizations_fixed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.country IS NULL THEN
      RAISE EXCEPTION 'A new organization needs a country';
    END IF;
  ELSIF (OLD.country IS NOT NULL AND NEW.country IS DISTINCT FROM OLD.country)
     OR (OLD.fcp_code_format IS NOT NULL AND NEW.fcp_code_format IS DISTINCT FROM OLD.fcp_code_format) THEN
    RAISE EXCEPTION 'The country and FCP code format of an organization never change once set';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION ppg.organizations_fixed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg.organizations_fixed() TO ppg_owner;

SET LOCAL ROLE ppg_owner;
REVOKE USAGE, CREATE ON SCHEMA ppg FROM ppg_security;

CREATE TRIGGER units_fixed BEFORE UPDATE ON ppg.units FOR EACH ROW EXECUTE FUNCTION ppg.units_fixed();
CREATE TRIGGER organizations_fixed BEFORE INSERT OR UPDATE ON ppg.organizations
  FOR EACH ROW EXECUTE FUNCTION ppg.organizations_fixed();

-- §4.2, §4.3, §8.3: row-level security enabled and forced, and a truncate guard (deterrence), on every table of these classes.
ALTER TABLE ppg_identity.users ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg_identity.sessions ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg_identity.memberships ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg.organizations ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg.units ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg_audit.audit_events ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
CREATE TRIGGER users_deny_truncate BEFORE TRUNCATE ON ppg_identity.users
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
CREATE TRIGGER sessions_deny_truncate BEFORE TRUNCATE ON ppg_identity.sessions
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
CREATE TRIGGER memberships_deny_truncate BEFORE TRUNCATE ON ppg_identity.memberships
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
CREATE TRIGGER organizations_deny_truncate BEFORE TRUNCATE ON ppg.organizations
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
CREATE TRIGGER units_deny_truncate BEFORE TRUNCATE ON ppg.units
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
CREATE TRIGGER audit_events_deny_truncate BEFORE TRUNCATE ON ppg_audit.audit_events
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();

INSERT INTO ppg_meta.table_classification (relation, class) VALUES
  ('ppg_identity.users', 'identity_restricted'),
  ('ppg_identity.sessions', 'identity_restricted'),
  ('ppg_identity.memberships', 'identity_restricted'),
  ('ppg.organizations', 'tenant_root'),
  ('ppg.units', 'tenant'),
  ('ppg_audit.audit_events', 'audit_restricted'),
  ('ppg_meta.table_classification', 'meta'),
  ('ppg_meta.schema_migrations', 'meta'),
  ('ppg_privileged.ddl_log', 'privileged');

RESET ROLE;
