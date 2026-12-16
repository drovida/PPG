-- 0003: the access foundation (B4 part 1; ADR-001 §3.4, §3.5, §4.1, §4.2, §4.6, §5, §7, §8.2, §12a). Run by pg-dev.ts migrate.
-- The FCP assignment table, the context functions, the helper functions, the audit writer, the triggers, every grant
-- of §3.4 and §3.5 for these objects, and every policy of §4.1 and §4.2.
-- Not here: the application functions (B4 part 2, 0004); login, logout, current_user_profile's login side and
-- create_user (login redesign OPEN, §6.2; D-078 OPEN); denial_counters (flood limits not set, D5, D-079).
SET LOCAL ROLE ppg_owner;

-- §4.6.2, §4.6.9 item 2. role values are OPEN (OI-103, W6-2): no CHECK on them yet.
CREATE TABLE ppg_identity.unit_memberships (
  user_id         uuid NOT NULL,
  organization_id uuid NOT NULL,
  unit_id         uuid NOT NULL,
  role            text NOT NULL,
  requested_at    timestamptz NOT NULL,
  requested_by    uuid NOT NULL,
  approved_at     timestamptz,
  approved_by     uuid,
  PRIMARY KEY (user_id, unit_id, role),
  FOREIGN KEY (user_id, organization_id) REFERENCES ppg_identity.memberships (user_id, organization_id) ON DELETE RESTRICT,
  FOREIGN KEY (organization_id, unit_id) REFERENCES ppg.units (organization_id, id),
  CONSTRAINT unit_memberships_requester_not_assignee CHECK (requested_by <> user_id),
  CONSTRAINT unit_memberships_approver_distinct
    CHECK (approved_by IS NULL OR (approved_by <> requested_by AND approved_by <> user_id)),
  CONSTRAINT unit_memberships_approval_paired CHECK ((approved_at IS NULL) = (approved_by IS NULL))
);
ALTER TABLE ppg_identity.unit_memberships ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
CREATE TRIGGER unit_memberships_deny_truncate BEFORE TRUNCATE ON ppg_identity.unit_memberships
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
INSERT INTO ppg_meta.table_classification (relation, class) VALUES ('ppg_identity.unit_memberships', 'identity_restricted');

-- §7.3. Both owners already have USAGE on these schemas (§3.2b), so only CREATE is lent and taken back.
GRANT CREATE ON SCHEMA ppg_auth, ppg_identity TO ppg_security;
GRANT CREATE ON SCHEMA ppg_audit TO ppg_audit_writer;

---------------------------------------------------------------- ppg_security: context functions (§5, §4.6.4, §7.1)
SET LOCAL ROLE ppg_security;

-- Every context function returns no context outside READ COMMITTED (D-086) and checks expiry against the start of
-- the statement (§5.1). STABLE: one answer per statement, a fresh one for the next.
CREATE FUNCTION ppg_auth.session_user_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
  SELECT s.user_id FROM ppg_identity.sessions s
  WHERE current_setting('transaction_isolation') = 'read committed'
    AND s.token_hash = encode(sha256(convert_to(current_setting('ppg.session_token', true), 'UTF8')), 'hex')
    AND s.expires_at > statement_timestamp()
$$;

CREATE FUNCTION ppg_auth.is_platform_admin_session() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (SELECT FROM ppg_identity.users u WHERE u.id = ppg_auth.session_user_id() AND u.is_platform_admin)
$$;

-- The requested Organization counts only if it is a UUID and the user, not a platform administrator, belongs to it.
CREATE FUNCTION ppg_auth.current_org() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
  SELECT m.organization_id FROM ppg_identity.memberships m
  WHERE m.user_id = ppg_auth.session_user_id() AND NOT ppg_auth.is_platform_admin_session()
    AND m.organization_id = CASE WHEN current_setting('ppg.org_id', true)
                                      ~ '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$'
                                 THEN current_setting('ppg.org_id', true)::uuid END
$$;

CREATE FUNCTION ppg_auth.current_org_role() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
  SELECT m.role FROM ppg_identity.memberships m
  WHERE m.user_id = ppg_auth.session_user_id() AND m.organization_id = ppg_auth.current_org()
$$;

CREATE FUNCTION ppg_auth.my_memberships() RETURNS TABLE (organization_id uuid, role text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT m.organization_id, m.role FROM ppg_identity.memberships m
  WHERE m.user_id = ppg_auth.session_user_id() AND NOT ppg_auth.is_platform_admin_session()
$$;

-- §4.6.4: an approved assignment only. The org_admin role is never read (D-063): an administrator gets NULL.
CREATE FUNCTION ppg_auth.current_unit() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
  SELECT um.unit_id FROM ppg_identity.unit_memberships um
  WHERE um.user_id = ppg_auth.session_user_id() AND um.organization_id = ppg_auth.current_org()
    AND um.approved_at IS NOT NULL
    AND um.unit_id = CASE WHEN current_setting('ppg.unit_id', true)
                               ~ '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$'
                          THEN current_setting('ppg.unit_id', true)::uuid END
  LIMIT 1
$$;

CREATE FUNCTION ppg_auth.current_unit_roles() RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
  SELECT array_agg(um.role ORDER BY um.role) FROM ppg_identity.unit_memberships um
  WHERE um.user_id = ppg_auth.session_user_id() AND um.unit_id = ppg_auth.current_unit() AND um.approved_at IS NOT NULL
$$;

CREATE FUNCTION ppg_auth.my_units() RETURNS TABLE (unit_id uuid, role text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT um.unit_id, um.role FROM ppg_identity.unit_memberships um
  WHERE um.user_id = ppg_auth.session_user_id() AND um.organization_id = ppg_auth.current_org()
    AND um.approved_at IS NOT NULL
$$;

---------------------------------------------------------------- ppg_security: helpers for the assignment rules (§4.6.9)
-- Reads memberships as its owner, so the answer doesn't depend on the caller's Organization (item 3).
CREATE FUNCTION ppg_auth.is_org_admin(p_user_id uuid, p_organization_id uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (SELECT FROM ppg_identity.memberships m
                 WHERE m.user_id = p_user_id AND m.organization_id = p_organization_id AND m.role = 'org_admin')
$$;

-- Item 3a: one change at a time per person and Organization, until the transaction ends.
CREATE FUNCTION ppg_auth.lock_member(p_organization_id uuid, p_user_id uuid) RETURNS void
  LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT pg_advisory_xact_lock(hashtextextended(p_organization_id::text || '/' || p_user_id::text, 0))
$$;

-- W6-1: who may approve waits for OI-029. Until then nobody can: fail closed.
CREATE FUNCTION ppg_auth.may_approve_unit(p_unit_id uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT false
$$;

---------------------------------------------------------------- ppg_security: trigger functions
-- §4.6.9 item 2: the approval is filled once and then frozen.
CREATE FUNCTION ppg_identity.freeze_unit_approval() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF OLD.approved_at IS NOT NULL THEN
    RAISE EXCEPTION 'An approved FCP assignment cannot be changed';
  END IF;
  RETURN NEW;
END $$;

-- Security Governance §2, as Feature 01: a platform administrator is never an Organization member.
CREATE FUNCTION ppg_identity.block_admin_membership() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF EXISTS (SELECT FROM ppg_identity.users u WHERE u.id = NEW.user_id AND u.is_platform_admin) THEN
    RAISE EXCEPTION 'A platform administrator cannot be given routine access to an organization';
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION ppg_auth.session_user_id(), ppg_auth.is_platform_admin_session(), ppg_auth.current_org(),
  ppg_auth.current_org_role(), ppg_auth.my_memberships(), ppg_auth.current_unit(), ppg_auth.current_unit_roles(),
  ppg_auth.my_units(), ppg_auth.is_org_admin(uuid, uuid), ppg_auth.lock_member(uuid, uuid), ppg_auth.may_approve_unit(uuid),
  ppg_identity.freeze_unit_approval(), ppg_identity.block_admin_membership() FROM PUBLIC;
-- §3.5
GRANT EXECUTE ON FUNCTION ppg_auth.session_user_id() TO ppg_app, ppg_provisioner, ppg_audit_writer;
GRANT EXECUTE ON FUNCTION ppg_auth.is_platform_admin_session() TO ppg_provisioner, ppg_audit_writer;
GRANT EXECUTE ON FUNCTION ppg_auth.current_org(), ppg_auth.current_org_role() TO ppg_app, ppg_audit_writer, ppg_provisioner;
GRANT EXECUTE ON FUNCTION ppg_auth.my_memberships(), ppg_auth.current_unit_roles(), ppg_auth.my_units() TO ppg_app;
GRANT EXECUTE ON FUNCTION ppg_auth.current_unit() TO ppg_app, ppg_audit_writer;
GRANT EXECUTE ON FUNCTION ppg_auth.is_org_admin(uuid, uuid), ppg_auth.lock_member(uuid, uuid),
  ppg_auth.may_approve_unit(uuid) TO ppg_provisioner;
GRANT EXECUTE ON FUNCTION ppg_identity.freeze_unit_approval(), ppg_identity.block_admin_membership() TO ppg_owner;

---------------------------------------------------------------- ppg_audit_writer: the audit writer (§8.2, §12a)
SET LOCAL ROLE ppg_audit_writer;

-- The actor and role come from the database, never from the caller (§8.2): platform_admin, or the actor's role in the
-- event's Organization when that is the current one, as Feature 01 does. details is JSON, stored as text.
CREATE FUNCTION ppg_audit.write_event(p_action text, p_organization_id uuid, p_unit_id uuid, p_target_type text,
                                      p_target_id text, p_details jsonb) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
BEGIN
  IF p_action IS NULL OR p_action !~ '^[a-z][a-z_]*(\.[a-z][a-z_]*)+$' THEN
    RAISE EXCEPTION 'not a valid audit action';
  END IF;
  INSERT INTO ppg_audit.audit_events (actor_user_id, actor_role, organization_id, unit_id, action, target_type, target_id, details)
  VALUES (v_actor,
          CASE WHEN v_actor IS NULL THEN NULL
               WHEN ppg_auth.is_platform_admin_session() THEN 'platform_admin'
               WHEN p_organization_id = ppg_auth.current_org() THEN ppg_auth.current_org_role() END,
          p_organization_id, p_unit_id, p_action, p_target_type, p_target_id, p_details::text);
END $$;

-- D7 option T (D-100), §12a: one unit.created event per new FCP, in the same transaction. With nobody signed in
-- (a privileged insert) the insert is refused, so no actor is ever invented (C5).
CREATE FUNCTION ppg_audit.on_unit_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF ppg_auth.session_user_id() IS NULL THEN
    RAISE EXCEPTION 'An FCP can only be added by a signed-in user';
  END IF;
  PERFORM ppg_audit.write_event('unit.created', NEW.organization_id, NULL, 'unit', NEW.id::text,
                                jsonb_build_object('name', NEW.name, 'code', NEW.code));
  RETURN NULL;
END $$;

REVOKE ALL ON FUNCTION ppg_audit.write_event(text, uuid, uuid, text, text, jsonb), ppg_audit.on_unit_insert() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_audit.write_event(text, uuid, uuid, text, text, jsonb) TO ppg_security, ppg_provisioner;
GRANT EXECUTE ON FUNCTION ppg_audit.on_unit_insert() TO ppg_owner;

---------------------------------------------------------------- ppg_owner: triggers, defaults, grants, policies
SET LOCAL ROLE ppg_owner;
REVOKE CREATE ON SCHEMA ppg_auth, ppg_identity FROM ppg_security;
REVOKE CREATE ON SCHEMA ppg_audit FROM ppg_audit_writer;

CREATE TRIGGER freeze_unit_approval BEFORE UPDATE ON ppg_identity.unit_memberships
  FOR EACH ROW EXECUTE FUNCTION ppg_identity.freeze_unit_approval();
CREATE TRIGGER block_admin_membership BEFORE INSERT OR UPDATE ON ppg_identity.memberships
  FOR EACH ROW EXECUTE FUNCTION ppg_identity.block_admin_membership();
CREATE TRIGGER on_unit_insert AFTER INSERT ON ppg.units FOR EACH ROW EXECUTE FUNCTION ppg_audit.on_unit_insert();

-- §3.4: ppg_app supplies only the Organization, the name and the code.
ALTER TABLE ppg.units ALTER COLUMN created_by SET DEFAULT ppg_auth.session_user_id();

-- §3.4. TRUNCATE is granted to no role. The identity column needs no sequence grant.
GRANT SELECT ON ppg_identity.users TO ppg_security;
GRANT INSERT (email, display_name, password_hash, is_platform_admin) ON ppg_identity.users TO ppg_security;
GRANT SELECT (id, email, is_platform_admin) ON ppg_identity.users TO ppg_provisioner;
GRANT SELECT, INSERT, DELETE ON ppg_identity.sessions TO ppg_security;
GRANT SELECT ON ppg_identity.memberships TO ppg_security;
GRANT INSERT (user_id, organization_id, role, created_by) ON ppg_identity.memberships TO ppg_provisioner;
GRANT SELECT ON ppg_identity.unit_memberships TO ppg_security;
GRANT SELECT, DELETE ON ppg_identity.unit_memberships TO ppg_provisioner;
GRANT INSERT (user_id, organization_id, unit_id, role, requested_at, requested_by) ON ppg_identity.unit_memberships TO ppg_provisioner;
GRANT UPDATE (approved_at, approved_by) ON ppg_identity.unit_memberships TO ppg_provisioner;
GRANT SELECT (id, name, created_at, country, fcp_code_format) ON ppg.organizations TO ppg_app;
GRANT SELECT ON ppg.organizations TO ppg_provisioner;
GRANT INSERT (name, name_key, country, fcp_code_format, created_by) ON ppg.organizations TO ppg_provisioner;
GRANT UPDATE (country, fcp_code_format) ON ppg.organizations TO ppg_provisioner;
GRANT SELECT (id) ON ppg.organizations TO ppg_audit_writer;
-- W6-3 option (b): ppg_app reads no creation columns of an FCP.
GRANT SELECT (id, organization_id, name, code), INSERT (organization_id, name, code) ON ppg.units TO ppg_app;
GRANT SELECT (id, organization_id, name, code), UPDATE (name) ON ppg.units TO ppg_provisioner;
GRANT INSERT (actor_user_id, actor_role, organization_id, unit_id, action, target_type, target_id, details)
  ON ppg_audit.audit_events TO ppg_audit_writer;
GRANT SELECT ON ppg_meta.table_classification TO ppg_app;

-- §4.1, §4.2. Functions are wrapped in (SELECT …) so each is evaluated once per statement.
CREATE POLICY users_sec_read ON ppg_identity.users FOR SELECT TO ppg_security USING (true);
CREATE POLICY users_sec_insert ON ppg_identity.users FOR INSERT TO ppg_security WITH CHECK (true);
CREATE POLICY users_prov_read ON ppg_identity.users FOR SELECT TO ppg_provisioner
  USING ((SELECT ppg_auth.is_platform_admin_session()) IS TRUE);
CREATE POLICY sessions_sec_select ON ppg_identity.sessions FOR SELECT TO ppg_security USING (true);
CREATE POLICY sessions_sec_insert ON ppg_identity.sessions FOR INSERT TO ppg_security WITH CHECK (true);
CREATE POLICY sessions_sec_delete ON ppg_identity.sessions FOR DELETE TO ppg_security USING (true);
CREATE POLICY memb_sec_read ON ppg_identity.memberships FOR SELECT TO ppg_security USING (true);
CREATE POLICY memb_prov_insert ON ppg_identity.memberships FOR INSERT TO ppg_provisioner
  WITH CHECK ((SELECT ppg_auth.is_platform_admin_session()) IS TRUE AND role = 'org_admin'
              AND created_by = (SELECT ppg_auth.session_user_id()));
CREATE POLICY um_sec_read ON ppg_identity.unit_memberships FOR SELECT TO ppg_security USING (true);
CREATE POLICY um_prov_read ON ppg_identity.unit_memberships FOR SELECT TO ppg_provisioner
  USING (organization_id = (SELECT ppg_auth.current_org()) OR ppg_auth.may_approve_unit(unit_id));
CREATE POLICY um_prov_request ON ppg_identity.unit_memberships FOR INSERT TO ppg_provisioner
  WITH CHECK (organization_id = (SELECT ppg_auth.current_org()) AND (SELECT ppg_auth.current_org_role()) = 'org_admin'
              AND requested_by = (SELECT ppg_auth.session_user_id()) AND approved_by IS NULL
              AND NOT ppg_auth.is_org_admin(user_id, organization_id));
CREATE POLICY um_prov_approve ON ppg_identity.unit_memberships FOR UPDATE TO ppg_provisioner
  USING (approved_by IS NULL AND ppg_auth.may_approve_unit(unit_id))
  WITH CHECK (approved_by = (SELECT ppg_auth.session_user_id()) AND NOT ppg_auth.is_org_admin(user_id, organization_id));
CREATE POLICY um_prov_remove ON ppg_identity.unit_memberships FOR DELETE TO ppg_provisioner
  USING (organization_id = (SELECT ppg_auth.current_org()) AND (SELECT ppg_auth.current_org_role()) = 'org_admin');
CREATE POLICY org_member_read ON ppg.organizations FOR SELECT TO ppg_app
  USING (id IN (SELECT m.organization_id FROM ppg_auth.my_memberships() m));
CREATE POLICY org_prov_read ON ppg.organizations FOR SELECT TO ppg_provisioner
  USING ((SELECT ppg_auth.is_platform_admin_session()) IS TRUE);
CREATE POLICY org_prov_insert ON ppg.organizations FOR INSERT TO ppg_provisioner
  WITH CHECK ((SELECT ppg_auth.is_platform_admin_session()) IS TRUE AND created_by = (SELECT ppg_auth.session_user_id()));
CREATE POLICY org_prov_set_country ON ppg.organizations FOR UPDATE TO ppg_provisioner
  USING ((SELECT ppg_auth.is_platform_admin_session()) IS TRUE)
  WITH CHECK ((SELECT ppg_auth.is_platform_admin_session()) IS TRUE);
CREATE POLICY org_audit_ids ON ppg.organizations FOR SELECT TO ppg_audit_writer USING (true);
CREATE POLICY tenant_guard ON ppg.units AS RESTRICTIVE FOR ALL TO ppg_app
  USING (organization_id = (SELECT ppg_auth.current_org()))
  WITH CHECK (organization_id = (SELECT ppg_auth.current_org()));
CREATE POLICY units_read ON ppg.units FOR SELECT TO ppg_app USING (true);
CREATE POLICY units_insert ON ppg.units FOR INSERT TO ppg_app
  WITH CHECK ((SELECT ppg_auth.current_org_role()) = 'org_admin');
CREATE POLICY units_prov_read ON ppg.units FOR SELECT TO ppg_provisioner
  USING (organization_id = (SELECT ppg_auth.current_org()));
CREATE POLICY units_prov_correct ON ppg.units FOR UPDATE TO ppg_provisioner
  USING (organization_id = (SELECT ppg_auth.current_org()) AND (SELECT ppg_auth.current_org_role()) = 'org_admin')
  WITH CHECK (organization_id = (SELECT ppg_auth.current_org()) AND (SELECT ppg_auth.current_org_role()) = 'org_admin');
-- §12a item 3 (C1): only for set_organization_country_and_format, which returns and records only a count.
CREATE POLICY units_prov_admin_count ON ppg.units FOR SELECT TO ppg_provisioner
  USING ((SELECT ppg_auth.is_platform_admin_session()) IS TRUE);
CREATE POLICY audit_insert ON ppg_audit.audit_events FOR INSERT TO ppg_audit_writer WITH CHECK (true);

RESET ROLE;
