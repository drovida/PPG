-- Minimal copy of the ADR revision 10 design: only what T19 and T25 need.
-- Run as the superuser in trial_t25 and in trial_t19.
REVOKE ALL ON SCHEMA public FROM PUBLIC;

CREATE SCHEMA ppg            AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_identity   AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_auth       AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_meta       AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_privileged AUTHORIZATION postgres;

SET ROLE ppg_owner;

CREATE TABLE ppg_identity.users (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email             text NOT NULL UNIQUE,
  is_platform_admin boolean NOT NULL DEFAULT false
);
CREATE TABLE ppg.organizations (
  id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE
);
CREATE TABLE ppg_identity.sessions (
  token_hash text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES ppg_identity.users (id),
  expires_at timestamptz NOT NULL
);
CREATE TABLE ppg_identity.memberships (
  user_id         uuid NOT NULL REFERENCES ppg_identity.users (id),
  organization_id uuid NOT NULL REFERENCES ppg.organizations (id),
  role            text NOT NULL CHECK (role IN ('org_admin', 'member')),
  PRIMARY KEY (user_id, organization_id)
);
CREATE TABLE ppg.units (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES ppg.organizations (id),
  name            text NOT NULL,
  code            text,
  UNIQUE (organization_id, id),
  UNIQUE (organization_id, name),
  UNIQUE (organization_id, code)
);
-- Test-only table. It stands for later tables (items, prices) whose text and
-- amounts may repeat. It has the same protection as ppg.units.
CREATE TABLE ppg.trial_item (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES ppg.organizations (id),
  label           text NOT NULL,
  amount          numeric NOT NULL,
  UNIQUE (organization_id, id)
);
CREATE TABLE ppg_meta.table_classification (
  table_name text PRIMARY KEY,
  class      text NOT NULL
);
INSERT INTO ppg_meta.table_classification VALUES
  ('ppg.organizations', 'tenant_root'), ('ppg.units', 'tenant'), ('ppg.trial_item', 'tenant');

ALTER TABLE ppg_identity.users       ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg_identity.sessions    ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg_identity.memberships ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg.organizations        ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg.units                ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg.trial_item           ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA ppg_identity TO ppg_security;
GRANT SELECT ON ppg_identity.users, ppg_identity.sessions, ppg_identity.memberships TO ppg_security;
CREATE POLICY users_sec_read    ON ppg_identity.users       FOR SELECT TO ppg_security USING (true);
CREATE POLICY sessions_sec_read ON ppg_identity.sessions    FOR SELECT TO ppg_security USING (true);
CREATE POLICY memb_sec_read     ON ppg_identity.memberships FOR SELECT TO ppg_security USING (true);

GRANT USAGE ON SCHEMA ppg      TO ppg_app;
GRANT USAGE ON SCHEMA ppg_meta TO ppg_app;
GRANT USAGE ON SCHEMA ppg_auth TO ppg_app, ppg_security, ppg_provisioner, ppg_audit_writer;
GRANT SELECT ON ppg.organizations, ppg_meta.table_classification TO ppg_app;
GRANT SELECT, INSERT (organization_id, name, code)    ON ppg.units      TO ppg_app;
GRANT SELECT, INSERT (organization_id, label, amount) ON ppg.trial_item TO ppg_app;

RESET ROLE;

-- The current Organization, as ADR section 5 describes it.
CREATE FUNCTION ppg_auth.current_org() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $fn$
  SELECT m.organization_id
  FROM ppg_identity.sessions s
  JOIN ppg_identity.users u       ON u.id = s.user_id
  JOIN ppg_identity.memberships m ON m.user_id = u.id
  WHERE current_setting('transaction_isolation') = 'read committed'
    AND s.token_hash = encode(sha256(convert_to(current_setting('ppg.session_token', true), 'UTF8')), 'hex')
    AND s.expires_at > statement_timestamp()
    AND NOT u.is_platform_admin
    AND m.organization_id = CASE
      WHEN current_setting('ppg.org_id', true) ~ '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$'
      THEN current_setting('ppg.org_id', true)::uuid END
$fn$;
ALTER FUNCTION ppg_auth.current_org() OWNER TO ppg_security;
REVOKE ALL ON FUNCTION ppg_auth.current_org() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_auth.current_org() TO ppg_app;

CREATE FUNCTION ppg_privileged.deny_truncate() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp
AS $fn$ BEGIN RAISE EXCEPTION 'TRUNCATE is not allowed'; END $fn$;
REVOKE ALL ON FUNCTION ppg_privileged.deny_truncate() FROM PUBLIC;
GRANT USAGE ON SCHEMA ppg_privileged TO ppg_owner;
GRANT EXECUTE ON FUNCTION ppg_privileged.deny_truncate() TO ppg_owner;

SET ROLE ppg_owner;
CREATE POLICY org_member_read ON ppg.organizations FOR SELECT TO ppg_app
  USING (id = (SELECT ppg_auth.current_org()));
CREATE POLICY tenant_guard ON ppg.units AS RESTRICTIVE FOR ALL TO ppg_app
  USING (organization_id = (SELECT ppg_auth.current_org()))
  WITH CHECK (organization_id = (SELECT ppg_auth.current_org()));
CREATE POLICY units_read   ON ppg.units FOR SELECT TO ppg_app USING (true);
CREATE POLICY units_insert ON ppg.units FOR INSERT TO ppg_app WITH CHECK (true);
CREATE POLICY tenant_guard ON ppg.trial_item AS RESTRICTIVE FOR ALL TO ppg_app
  USING (organization_id = (SELECT ppg_auth.current_org()))
  WITH CHECK (organization_id = (SELECT ppg_auth.current_org()));
CREATE POLICY item_read   ON ppg.trial_item FOR SELECT TO ppg_app USING (true);
CREATE POLICY item_insert ON ppg.trial_item FOR INSERT TO ppg_app WITH CHECK (true);
CREATE TRIGGER units_deny_truncate BEFORE TRUNCATE ON ppg.units
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
RESET ROLE;
