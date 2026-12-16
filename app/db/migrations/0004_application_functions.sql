-- 0004: the application functions (B4 Part 2; ADR-001 §3.5, §4.6.9 items 1a, 3, 3a, 6, 7, §7.1, §7.2, §8.1, §12a).
-- Run by pg-dev.ts migrate. Every function is a definer function in ppg_api, callable by ppg_app only. The actor always
-- comes from session_user_id(); error messages never repeat caller input. The context functions give nothing outside
-- READ COMMITTED (D-086), so neither do these.
-- Not here: login, logout, current_user_profile and create_user (login redesign OPEN, §6.2); the D-078 failure record
-- (OPEN); denial_counters and flood limits (D5, D-079: no numbers yet).
SET LOCAL ROLE ppg_owner;
-- §7.3 with B3's finding: the owner's own GRANT names the schema, so USAGE is lent with CREATE and both are taken back.
GRANT USAGE, CREATE ON SCHEMA ppg_api TO ppg_provisioner, ppg_audit_writer;

---------------------------------------------------------------- ppg_provisioner: Organizations (§7.2, §12a)
SET LOCAL ROLE ppg_provisioner;

-- A platform-administrator session only. The name key comes from the application (B3 choice 2). As in Feature 01, the
-- first administrator's membership.granted is written before organization.created.
CREATE FUNCTION ppg_api.create_organization(p_name text, p_name_key text, p_country text, p_code_format text, p_admin_email text)
  RETURNS TABLE (id uuid, name text, created_at timestamptz, country text, fcp_code_format text)
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
  v_admin record;
  v_org ppg.organizations%ROWTYPE;
BEGIN
  IF v_actor IS NULL OR ppg_auth.is_platform_admin_session() IS NOT TRUE THEN
    RAISE EXCEPTION 'not_platform_admin' USING ERRCODE = '42501';
  END IF;
  SELECT u.id, u.is_platform_admin INTO v_admin FROM ppg_identity.users u WHERE lower(u.email) = lower(p_admin_email);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'admin_user_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF v_admin.is_platform_admin THEN
    RAISE EXCEPTION 'platform_admin_not_allowed' USING ERRCODE = '22023';
  END IF;
  INSERT INTO ppg.organizations AS o (name, name_key, country, fcp_code_format, created_by)
  VALUES (p_name, p_name_key, p_country, p_code_format, v_actor) RETURNING o.* INTO v_org;
  INSERT INTO ppg_identity.memberships AS m (user_id, organization_id, role, created_by) VALUES (v_admin.id, v_org.id, 'org_admin', v_actor);
  PERFORM ppg_audit.write_event('membership.granted', v_org.id, NULL, 'user', v_admin.id::text, jsonb_build_object('role', 'org_admin'));
  PERFORM ppg_audit.write_event('organization.created', v_org.id, NULL, 'organization', v_org.id::text,
    jsonb_build_object('name', v_org.name, 'country', v_org.country, 'codeFormat', v_org.fcp_code_format));
  RETURN QUERY SELECT v_org.id, v_org.name, v_org.created_at, v_org.country, v_org.fcp_code_format;
END $$;

-- The Organizations' own values only, never an FCP.
CREATE FUNCTION ppg_api.list_organizations_for_admin()
  RETURNS TABLE (id uuid, name text, created_at timestamptz, country text, fcp_code_format text)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF ppg_auth.is_platform_admin_session() IS NOT TRUE THEN
    RAISE EXCEPTION 'not_platform_admin' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT o.id, o.name, o.created_at, o.country, o.fcp_code_format FROM ppg.organizations o ORDER BY o.name;
END $$;

-- D-068, Feature 01's rule: only a value still empty is filled, once, with a conditional update; a country already set
-- may only be given again unchanged, with a format. The code pattern comes from the application (B3 choice 5). Only the
-- number of FCP codes outside the format is recorded (C1): no FCP code, name or ID leaves the function.
CREATE FUNCTION ppg_api.set_organization_country_and_format(p_organization_id uuid, p_country text, p_code_format text,
                                                             p_code_pattern text, p_reason text)
  RETURNS TABLE (id uuid, name text, created_at timestamptz, country text, fcp_code_format text)
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_old ppg.organizations%ROWTYPE;
  v_new ppg.organizations%ROWTYPE;
  v_outside integer;
BEGIN
  IF ppg_auth.is_platform_admin_session() IS NOT TRUE THEN
    RAISE EXCEPTION 'not_platform_admin' USING ERRCODE = '42501';
  END IF;
  IF p_reason IS NULL OR btrim(p_reason) = '' OR (p_code_format IS NULL) <> (p_code_pattern IS NULL) THEN
    RAISE EXCEPTION 'invalid_field' USING ERRCODE = '22023';
  END IF;
  SELECT o.* INTO v_old FROM ppg.organizations o WHERE o.id = p_organization_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;
  IF v_old.fcp_code_format IS NOT NULL
     OR (v_old.country IS NOT NULL AND (v_old.country IS DISTINCT FROM p_country OR p_code_format IS NULL)) THEN
    RAISE EXCEPTION 'already_set' USING ERRCODE = '55000';
  END IF;
  UPDATE ppg.organizations o SET country = p_country, fcp_code_format = p_code_format
  WHERE o.id = p_organization_id AND o.country IS NOT DISTINCT FROM v_old.country AND o.fcp_code_format IS NULL
  RETURNING o.* INTO v_new;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'already_set' USING ERRCODE = '55000';
  END IF;
  IF p_code_pattern IS NOT NULL THEN
    SELECT count(*) INTO v_outside FROM ppg.units u
    WHERE u.organization_id = p_organization_id AND u.code !~ ('^(?:' || p_code_pattern || ')$');
  END IF;
  PERFORM ppg_audit.write_event('organization.country_and_format_set', p_organization_id, NULL, 'organization',
    p_organization_id::text,
    jsonb_build_object('from', jsonb_build_object('country', v_old.country, 'codeFormat', v_old.fcp_code_format),
                       'to', jsonb_build_object('country', p_country, 'codeFormat', p_code_format), 'reason', p_reason)
    || CASE WHEN v_outside IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('existingCodesOutsideFormat', v_outside) END);
  RETURN QUERY SELECT v_new.id, v_new.name, v_new.created_at, v_new.country, v_new.fcp_code_format;
END $$;

---------------------------------------------------------------- ppg_provisioner: FCP names (§4.6.9 item 1a, D-066)
CREATE FUNCTION ppg_api.correct_unit_name(p_unit_id uuid, p_name text, p_reason text)
  RETURNS TABLE (id uuid, organization_id uuid, name text, code text)
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_org uuid := ppg_auth.current_org();
  v_old text;
BEGIN
  IF v_org IS NULL THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;
  IF ppg_auth.current_org_role() IS DISTINCT FROM 'org_admin' THEN
    RAISE EXCEPTION 'not_org_admin' USING ERRCODE = '42501';
  END IF;
  IF p_reason IS NULL OR btrim(p_reason) = '' OR p_name IS NULL OR btrim(p_name) = '' THEN
    RAISE EXCEPTION 'invalid_field' USING ERRCODE = '22023';
  END IF;
  -- An unknown FCP and another Organization's FCP give the same answer (§4.4).
  SELECT u.name INTO v_old FROM ppg.units u WHERE u.id = p_unit_id AND u.organization_id = v_org;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;
  IF v_old = p_name THEN
    RAISE EXCEPTION 'same_name' USING ERRCODE = '22023';
  END IF;
  UPDATE ppg.units u SET name = p_name WHERE u.id = p_unit_id AND u.organization_id = v_org;
  PERFORM ppg_audit.write_event('unit.name_corrected', v_org, NULL, 'unit', p_unit_id::text,
    jsonb_build_object('from', v_old, 'to', p_name, 'reason', p_reason));
  RETURN QUERY SELECT u.id, u.organization_id, u.name, u.code FROM ppg.units u WHERE u.id = p_unit_id AND u.organization_id = v_org;
END $$;

---------------------------------------------------------------- ppg_provisioner: FCP assignments (§4.6.9 items 3, 3a, 6, 7)
-- Each returns a result, never rows: requested, approved, removed, removed_audit_failed, refused or unauthenticated.
-- Every refusal gives the same "refused", so an unknown FCP, another Organization's FCP and an FCP the caller can't act on
-- look alike (item 7), and writes one assignment_not_allowed denial (item 6). The role values are OPEN (W6-2): only a
-- short lowercase name is taken, so no free text reaches the audit trail.
CREATE FUNCTION ppg_api.request_unit_assignment(p_user_id uuid, p_unit_id uuid, p_role text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
  v_org uuid := ppg_auth.current_org();
  v_unit uuid;
  v_ok boolean := false;
BEGIN
  IF v_actor IS NULL THEN
    RETURN 'unauthenticated';
  END IF;
  IF v_org IS NOT NULL AND p_user_id IS NOT NULL THEN
    PERFORM ppg_auth.lock_member(v_org, p_user_id);
    SELECT u.id INTO v_unit FROM ppg.units u WHERE u.id = p_unit_id AND u.organization_id = v_org;
    v_ok := v_unit IS NOT NULL AND ppg_auth.current_org_role() = 'org_admin' AND p_user_id <> v_actor
            AND NOT ppg_auth.is_org_admin(p_user_id, v_org) AND p_role ~ '^[a-z][a-z_]{0,39}$';
  END IF;
  IF coalesce(v_ok, false) THEN
    BEGIN
      INSERT INTO ppg_identity.unit_memberships AS um (user_id, organization_id, unit_id, role, requested_at, requested_by)
      VALUES (p_user_id, v_org, v_unit, p_role, statement_timestamp(), v_actor);
    EXCEPTION WHEN foreign_key_violation THEN
      v_ok := false;  -- the person isn't a member of the Organization: the key proves it (item 4)
    END;
  END IF;
  IF NOT coalesce(v_ok, false) THEN
    PERFORM ppg_audit.write_event('permission.denied', v_org, v_unit, 'user', p_user_id::text,
      jsonb_build_object('operation', 'unit_assignment.request', 'reason', 'assignment_not_allowed'));
    RETURN 'refused';
  END IF;
  PERFORM ppg_audit.write_event('unit_assignment.requested', v_org, v_unit, 'user', p_user_id::text, jsonb_build_object('role', p_role));
  RETURN 'requested';
END $$;

-- The approver may have no Organization context (a PF), so the assignment's own row gives the Organization; the
-- um_prov_read policy shows the row only in the caller's Organization or where may_approve_unit allows. The "approved as
-- deputy PF" flag (D-094 (1)) waits for W6-1; until then may_approve_unit refuses every approval.
CREATE FUNCTION ppg_api.approve_unit_assignment(p_user_id uuid, p_unit_id uuid, p_role text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
  v_org uuid;
  v_requested_by uuid;
  v_approved_by uuid;
  v_ok boolean := false;
BEGIN
  IF v_actor IS NULL THEN
    RETURN 'unauthenticated';
  END IF;
  SELECT um.organization_id INTO v_org FROM ppg_identity.unit_memberships um
  WHERE um.user_id = p_user_id AND um.unit_id = p_unit_id AND um.role = p_role;
  IF v_org IS NOT NULL THEN
    PERFORM ppg_auth.lock_member(v_org, p_user_id);
    -- Read again after the lock: another transaction may have changed it in the meantime.
    SELECT um.organization_id, um.requested_by, um.approved_by INTO v_org, v_requested_by, v_approved_by
    FROM ppg_identity.unit_memberships um WHERE um.user_id = p_user_id AND um.unit_id = p_unit_id AND um.role = p_role;
    v_ok := v_org IS NOT NULL AND v_approved_by IS NULL AND v_actor <> v_requested_by AND v_actor <> p_user_id
            AND ppg_auth.may_approve_unit(p_unit_id) AND NOT ppg_auth.is_org_admin(p_user_id, v_org);
  END IF;
  IF coalesce(v_ok, false) THEN
    UPDATE ppg_identity.unit_memberships um SET approved_at = statement_timestamp(), approved_by = v_actor
    WHERE um.user_id = p_user_id AND um.unit_id = p_unit_id AND um.role = p_role AND um.approved_by IS NULL;
    v_ok := FOUND;
  END IF;
  IF NOT coalesce(v_ok, false) THEN
    PERFORM ppg_audit.write_event('permission.denied', coalesce(v_org, ppg_auth.current_org()),
      CASE WHEN v_org IS NOT NULL THEN p_unit_id END, 'user', p_user_id::text,
      jsonb_build_object('operation', 'unit_assignment.approve', 'reason', 'assignment_not_allowed'));
    RETURN 'refused';
  END IF;
  PERFORM ppg_audit.write_event('unit_assignment.approved', v_org, p_unit_id, 'user', p_user_id::text, jsonb_build_object('role', p_role));
  RETURN 'approved';
END $$;

-- W6-4: the Organization administrator removes, pending or approved, without a second approval. W6-5 (D3 option (b),
-- D-078) and item 7: removal reduces access, so it stands even if its audit write fails. Only that write is inside the
-- protected block (a savepoint); any other error aborts the removal. The application then writes the failure record
-- (D-078, OPEN). This is the one exception to §7.1's "no exception handler around audit writes", as item 7 specifies.
CREATE FUNCTION ppg_api.remove_unit_assignment(p_user_id uuid, p_unit_id uuid, p_role text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
  v_org uuid := ppg_auth.current_org();
  v_unit uuid;
  v_ok boolean := false;
BEGIN
  IF v_actor IS NULL THEN
    RETURN 'unauthenticated';
  END IF;
  IF v_org IS NOT NULL AND p_user_id IS NOT NULL THEN
    PERFORM ppg_auth.lock_member(v_org, p_user_id);
    SELECT u.id INTO v_unit FROM ppg.units u WHERE u.id = p_unit_id AND u.organization_id = v_org;
    IF ppg_auth.current_org_role() = 'org_admin' THEN
      DELETE FROM ppg_identity.unit_memberships um
      WHERE um.user_id = p_user_id AND um.unit_id = p_unit_id AND um.role = p_role AND um.organization_id = v_org;
      v_ok := FOUND;
    END IF;
  END IF;
  IF NOT v_ok THEN
    PERFORM ppg_audit.write_event('permission.denied', v_org, v_unit, 'user', p_user_id::text,
      jsonb_build_object('operation', 'unit_assignment.remove', 'reason', 'assignment_not_allowed'));
    RETURN 'refused';
  END IF;
  BEGIN
    PERFORM ppg_audit.write_event('unit_assignment.removed', v_org, p_unit_id, 'user', p_user_id::text, jsonb_build_object('role', p_role));
  EXCEPTION WHEN OTHERS THEN
    RETURN 'removed_audit_failed';
  END;
  RETURN 'removed';
END $$;

REVOKE ALL ON FUNCTION ppg_api.create_organization(text, text, text, text, text), ppg_api.list_organizations_for_admin(),
  ppg_api.set_organization_country_and_format(uuid, text, text, text, text), ppg_api.correct_unit_name(uuid, text, text),
  ppg_api.request_unit_assignment(uuid, uuid, text), ppg_api.approve_unit_assignment(uuid, uuid, text),
  ppg_api.remove_unit_assignment(uuid, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_api.create_organization(text, text, text, text, text), ppg_api.list_organizations_for_admin(),
  ppg_api.set_organization_country_and_format(uuid, text, text, text, text), ppg_api.correct_unit_name(uuid, text, text),
  ppg_api.request_unit_assignment(uuid, uuid, text), ppg_api.approve_unit_assignment(uuid, uuid, text),
  ppg_api.remove_unit_assignment(uuid, uuid, text) TO ppg_app;

---------------------------------------------------------------- ppg_audit_writer: denials (§8.1, D4)
SET LOCAL ROLE ppg_audit_writer;

-- §8.1's table: the caller gives only the action and the operation; the actor and the Organization come from the
-- database. The context is ppg.org_id: C0 none, C1 malformed, C2 no such Organization, C3 not the caller's, C4 the
-- caller's. Any other combination raises and writes nothing. No flood cap: D-079 sets no numbers yet (D5).
CREATE FUNCTION ppg_api.record_denial(p_action text, p_operation text) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
  v_setting text := current_setting('ppg.org_id', true);
  v_id uuid;
  v_case text;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'denial_not_recorded' USING ERRCODE = '42501';
  END IF;
  v_case := CASE
    WHEN coalesce(v_setting, '') = '' THEN 'C0'
    WHEN v_setting !~ '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$' THEN 'C1'
    WHEN NOT EXISTS (SELECT FROM ppg.organizations o WHERE o.id = v_setting::uuid) THEN 'C2'
    WHEN ppg_auth.current_org() IS NULL THEN 'C3'
    ELSE 'C4' END;
  IF v_case IN ('C2', 'C3', 'C4') THEN
    v_id := v_setting::uuid;
  END IF;
  IF p_action = 'access.denied' AND p_operation IN ('units.list', 'units.read', 'units.create') AND v_case IN ('C1', 'C2', 'C3') THEN
    PERFORM ppg_audit.write_event('access.denied', CASE WHEN v_case = 'C3' THEN v_id END, NULL, 'organization',
      CASE WHEN v_case IN ('C2', 'C3') THEN v_id::text END,
      jsonb_build_object('operation', p_operation, 'reason', CASE v_case WHEN 'C1' THEN 'malformed_id' WHEN 'C2' THEN 'not_found'
        WHEN 'C3' THEN CASE WHEN ppg_auth.is_platform_admin_session() THEN 'platform_admin' ELSE 'not_member' END END));
  ELSIF p_action = 'permission.denied' AND p_operation = 'organization.create' AND v_case = 'C0'
        AND ppg_auth.is_platform_admin_session() IS DISTINCT FROM true THEN
    PERFORM ppg_audit.write_event('permission.denied', NULL, NULL, 'organization', NULL, jsonb_build_object('operation', p_operation));
  ELSIF p_action = 'permission.denied' AND p_operation = 'unit.create' AND v_case = 'C4'
        AND ppg_auth.current_org_role() IS DISTINCT FROM 'org_admin' THEN
    PERFORM ppg_audit.write_event('permission.denied', v_id, NULL, 'unit', NULL, jsonb_build_object('operation', p_operation));
  ELSE
    RAISE EXCEPTION 'denial_not_recorded' USING ERRCODE = '42501';
  END IF;
END $$;

REVOKE ALL ON FUNCTION ppg_api.record_denial(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_api.record_denial(text, text) TO ppg_app;

SET LOCAL ROLE ppg_owner;
REVOKE USAGE, CREATE ON SCHEMA ppg_api FROM ppg_provisioner, ppg_audit_writer;

RESET ROLE;
