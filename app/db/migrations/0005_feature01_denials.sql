-- 0005: Feature 01's six other denials (D-102, DECISION_LOG.md §2.29; ADR-001 §8.1, choice 8 of B4 Part 2).
-- Run by pg-dev.ts migrate. 0004 stays as it is: record_denial(text, text) is replaced by record_denial(text, text, uuid),
-- whose third value is optional. Calls with two values work as before, and the 16 cases of §8.1's table are unchanged.
-- The third value is an FCP ID, for case 1 only. It lets the database check that the FCP isn't visible in the caller's
-- Organization, and it is never stored. ppg_audit_writer may read the keys of its own Organization's FCPs, and no others.
SET LOCAL ROLE ppg_owner;
-- §7.3 with B3's finding: the owner's own GRANT names the schema, so USAGE is lent with CREATE and both are taken back.
GRANT USAGE, CREATE ON SCHEMA ppg_api TO ppg_audit_writer;
GRANT SELECT (id, organization_id) ON ppg.units TO ppg_audit_writer;
CREATE POLICY units_audit_ids ON ppg.units FOR SELECT TO ppg_audit_writer
  USING (organization_id = (SELECT ppg_auth.current_org()));

---------------------------------------------------------------- ppg_audit_writer: denials (§8.1, D4, D-102)
SET LOCAL ROLE ppg_audit_writer;
DROP FUNCTION ppg_api.record_denial(text, text);

-- §8.1's table, extended by D-102. The caller gives only the action, the operation and, in case 1, the FCP ID; the actor
-- and the Organization come from the database. The context is ppg.org_id: C0 none, C1 malformed, C2 no such
-- Organization, C3 not the caller's, C4 the caller's. Any other combination raises and writes nothing. No flood cap:
-- D-079 sets no numbers yet (D5).
CREATE FUNCTION ppg_api.record_denial(p_action text, p_operation text, p_unit_id uuid DEFAULT NULL) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
  v_setting text := current_setting('ppg.org_id', true);
  v_admin boolean := ppg_auth.is_platform_admin_session() IS TRUE;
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
  -- An FCP ID is accepted only for case 1.
  IF p_unit_id IS NOT NULL AND NOT (p_action = 'access.denied' AND p_operation IN ('units.read', 'units.correct_name') AND v_case = 'C4') THEN
    RAISE EXCEPTION 'denial_not_recorded' USING ERRCODE = '42501';
  END IF;

  IF p_action = 'access.denied' AND v_case IN ('C1', 'C2', 'C3')
     AND (p_operation IN ('units.list', 'units.read', 'units.create', 'units.correct_name', 'units.unsupported_method')
          -- D-102 case 4: the platform administrator is never refused on this route.
          OR (p_operation = 'organization.set_country_and_format' AND NOT v_admin)) THEN
    PERFORM ppg_audit.write_event('access.denied', CASE WHEN v_case = 'C3' THEN v_id END, NULL, 'organization',
      CASE WHEN v_case IN ('C2', 'C3') THEN v_id::text END,
      jsonb_build_object('operation', p_operation, 'reason', CASE v_case WHEN 'C1' THEN 'malformed_id' WHEN 'C2' THEN 'not_found'
        WHEN 'C3' THEN CASE WHEN v_admin THEN 'platform_admin' ELSE 'not_member' END END));
  ELSIF p_action = 'access.denied' AND p_operation IN ('units.read', 'units.correct_name') AND v_case = 'C4' THEN
    -- D-102 case 1: an FCP the member can't see. No ID means the application found it malformed. An FCP visible in
    -- the caller's Organization is refused; an unknown one and another Organization's are recorded alike, without the ID.
    IF p_unit_id IS NOT NULL AND EXISTS (SELECT FROM ppg.units u WHERE u.id = p_unit_id AND u.organization_id = v_id) THEN
      RAISE EXCEPTION 'denial_not_recorded' USING ERRCODE = '42501';
    END IF;
    PERFORM ppg_audit.write_event('access.denied', v_id, NULL, 'unit', NULL,
      jsonb_build_object('operation', p_operation, 'reason', CASE WHEN p_unit_id IS NULL THEN 'malformed_id' ELSE 'not_found' END));
  ELSIF p_action = 'permission.denied' AND p_operation = 'organization.create' AND v_case = 'C0' AND NOT v_admin THEN
    PERFORM ppg_audit.write_event('permission.denied', NULL, NULL, 'organization', NULL, jsonb_build_object('operation', p_operation));
  ELSIF p_action = 'permission.denied' AND p_operation IN ('unit.create', 'unit.correct_name') AND v_case = 'C4'
        AND ppg_auth.current_org_role() IS DISTINCT FROM 'org_admin' THEN
    PERFORM ppg_audit.write_event('permission.denied', v_id, NULL, 'unit', NULL, jsonb_build_object('operation', p_operation));
  ELSIF p_action = 'permission.denied' AND p_operation = 'organization.set_country_and_format' AND v_case = 'C4' AND NOT v_admin THEN
    -- D-102 case 2: a member of any role.
    PERFORM ppg_audit.write_event('permission.denied', v_id, NULL, 'organization', v_id::text, jsonb_build_object('operation', p_operation));
  ELSE
    RAISE EXCEPTION 'denial_not_recorded' USING ERRCODE = '42501';
  END IF;
END $$;

REVOKE ALL ON FUNCTION ppg_api.record_denial(text, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_api.record_denial(text, text, uuid) TO ppg_app;

SET LOCAL ROLE ppg_owner;
REVOKE USAGE, CREATE ON SCHEMA ppg_api FROM ppg_audit_writer;

RESET ROLE;
