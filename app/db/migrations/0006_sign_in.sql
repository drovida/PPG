-- 0006: signing in, signing out, accounts, and no audit event without its person and role (M2; ADR-001 §3.5, §6.2, §7.1, §7.3,
-- §7.5, §8.2; D-053, D-054, D-058, D-078, D-080, D-083, D-085, D-098 (5); PO-R4-01, -06, -07, -08, -11). Run by pg-dev.ts migrate.
-- Every function here is a definer function with a pinned search_path, no dynamic SQL and no exception handler. Error messages
-- never repeat caller input. The account ppg_login must exist already (db/install/01_cluster.sql).
-- Two SQLSTATEs are new: PPG01 = nobody is signed in (any more), PPG02 = signed in, but without a role this event needs.
-- Not here: limits on sign-in attempts (OI-021), password change and reset (D-085), the drift stop (D-056).
SET LOCAL ROLE ppg_owner;

---------------------------------------------------------------- ppg_owner: the table for failed audit writes (D-054, D-078, D-098 (5))
-- One row: access really ended, but the event about it couldn't be saved. The row and the end are saved together or not at all.
-- No text typed by anybody, no token, no email and no error message.
CREATE TABLE ppg_audit.audit_failures (
  id              uuid PRIMARY KEY,
  occurred_at     timestamptz NOT NULL DEFAULT now(),
  action          text NOT NULL CONSTRAINT audit_failures_action CHECK (action IN ('auth.logout', 'unit_assignment.removed')),
  actor_user_id   uuid NOT NULL,
  organization_id uuid,
  unit_id         uuid,
  target_user_id  uuid,
  target_role     text,
  -- A sign-out names only the person. The removal of an FCP assignment names all of the assignment.
  CONSTRAINT audit_failures_complete CHECK (
    num_nonnulls(organization_id, unit_id, target_user_id, target_role) = CASE action WHEN 'auth.logout' THEN 0 ELSE 4 END)
);
ALTER TABLE ppg_audit.audit_failures ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
-- The function of 0002, which only raises. Its message names audit_events.
CREATE TRIGGER audit_failures_append_only BEFORE UPDATE OR DELETE ON ppg_audit.audit_failures
  FOR EACH ROW EXECUTE FUNCTION ppg_audit.audit_events_append_only();
CREATE TRIGGER audit_failures_deny_truncate BEFORE TRUNCATE ON ppg_audit.audit_failures
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
INSERT INTO ppg_meta.table_classification (relation, class) VALUES ('ppg_audit.audit_failures', 'audit_restricted');
GRANT INSERT (id, action, actor_user_id, organization_id, unit_id, target_user_id, target_role) ON ppg_audit.audit_failures TO ppg_audit_writer;
CREATE POLICY audit_failures_insert ON ppg_audit.audit_failures FOR INSERT TO ppg_audit_writer WITH CHECK (true);
-- D-083: every new table has its own backup grant.
GRANT SELECT ON ppg_audit.audit_failures TO ppg_backup;

-- §7.3: lent for this migration only, and taken back at the end.
GRANT CREATE ON SCHEMA ppg_audit TO ppg_audit_writer;
GRANT USAGE, CREATE ON SCHEMA ppg_api TO ppg_provisioner, ppg_security;
GRANT USAGE, CREATE ON SCHEMA ppg_admin TO ppg_security;

---------------------------------------------------------------- ppg_audit_writer: events and failures (§8.2)
SET LOCAL ROLE ppg_audit_writer;

-- Replaces the function of 0003; its owner and grants stay. The person and the role are now read in one query, so both come
-- from the same moment, and an event without them is refused: the action is undone, as if the sign-out had come first.
CREATE OR REPLACE FUNCTION ppg_audit.write_event(p_action text, p_organization_id uuid, p_unit_id uuid, p_target_type text,
                                                 p_target_id text, p_details jsonb) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid;
  v_role text;
BEGIN
  IF p_action IS NULL OR p_action !~ '^[a-z][a-z_]*(\.[a-z][a-z_]*)+$' THEN
    RAISE EXCEPTION 'not a valid audit action';
  END IF;
  SELECT s.id, CASE WHEN s.id IS NULL THEN NULL
                    WHEN ppg_auth.is_platform_admin_session() THEN 'platform_admin'
                    WHEN p_organization_id = ppg_auth.current_org() THEN ppg_auth.current_org_role() END
    INTO v_actor, v_role FROM (SELECT ppg_auth.session_user_id() AS id) s;
  IF p_action IN ('auth.login.failed', 'user.created') THEN
    -- By design these two have no person. Each comes from one login account only; session_user names that account.
    IF v_actor IS NOT NULL OR session_user <> (CASE p_action WHEN 'user.created' THEN 'ppg_migrator' ELSE 'ppg_login' END) THEN
      RAISE EXCEPTION 'event_not_allowed' USING ERRCODE = '42501';
    END IF;
  ELSIF v_actor IS NULL THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = 'PPG01';
  ELSIF v_role IS NULL AND p_action NOT IN ('auth.login.succeeded', 'auth.logout', 'access.denied', 'permission.denied',
                                            'unit_assignment.approved') THEN
    RAISE EXCEPTION 'role_missing' USING ERRCODE = 'PPG02';
  END IF;
  INSERT INTO ppg_audit.audit_events (actor_user_id, actor_role, organization_id, unit_id, action, target_type, target_id, details)
  VALUES (v_actor, v_role, p_organization_id, p_unit_id, p_action, p_target_type, p_target_id, p_details::text);
END $$;

-- One failure row, and its ID. The person comes from the session, never from the caller. The table's rules check the rest.
CREATE FUNCTION ppg_audit.write_failure(p_action text, p_organization_id uuid, p_unit_id uuid, p_target_user_id uuid, p_target_role text)
  RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
  v_id uuid := gen_random_uuid();
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = 'PPG01';
  END IF;
  INSERT INTO ppg_audit.audit_failures (id, action, actor_user_id, organization_id, unit_id, target_user_id, target_role)
  VALUES (v_id, p_action, v_actor, p_organization_id, p_unit_id, p_target_user_id, p_target_role);
  RETURN v_id;
END $$;

REVOKE ALL ON FUNCTION ppg_audit.write_failure(text, uuid, uuid, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_audit.write_failure(text, uuid, uuid, uuid, text) TO ppg_security, ppg_provisioner;

---------------------------------------------------------------- ppg_provisioner: removing an FCP assignment (D-098 (5), PO-R4-06)
SET LOCAL ROLE ppg_provisioner;

-- Replaces the function of 0004; its owner and grants stay. Without its exception handler, the removal and its event are saved
-- together or not at all. The result removed_audit_failed is gone.
CREATE OR REPLACE FUNCTION ppg_api.remove_unit_assignment(p_user_id uuid, p_unit_id uuid, p_role text) RETURNS text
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
  PERFORM ppg_audit.write_event('unit_assignment.removed', v_org, p_unit_id, 'user', p_user_id::text, jsonb_build_object('role', p_role));
  RETURN 'removed';
END $$;

-- Only after the function above failed: the same checks, and the removal together with a failure row instead of the event. If the
-- row can't be saved either, nothing is removed (PO-R4-06). gone: an administrator asked, and there is no such assignment.
CREATE FUNCTION ppg_api.remove_unit_assignment_fallback(p_user_id uuid, p_unit_id uuid, p_role text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_actor uuid := ppg_auth.session_user_id();
  v_org uuid := ppg_auth.current_org();
  v_unit uuid;
  v_removed ppg_identity.unit_memberships%ROWTYPE;
BEGIN
  IF v_actor IS NULL THEN
    RETURN 'unauthenticated';
  END IF;
  IF v_org IS NOT NULL AND p_user_id IS NOT NULL THEN
    PERFORM ppg_auth.lock_member(v_org, p_user_id);
    SELECT u.id INTO v_unit FROM ppg.units u WHERE u.id = p_unit_id AND u.organization_id = v_org;
    IF ppg_auth.current_org_role() = 'org_admin' THEN
      DELETE FROM ppg_identity.unit_memberships um
      WHERE um.user_id = p_user_id AND um.unit_id = p_unit_id AND um.role = p_role AND um.organization_id = v_org
      RETURNING um.* INTO v_removed;
      IF NOT FOUND THEN
        RETURN 'gone';
      END IF;
      PERFORM ppg_audit.write_failure('unit_assignment.removed', v_removed.organization_id, v_removed.unit_id, v_removed.user_id, v_removed.role);
      RETURN 'removed';
    END IF;
  END IF;
  PERFORM ppg_audit.write_event('permission.denied', v_org, v_unit, 'user', p_user_id::text,
    jsonb_build_object('operation', 'unit_assignment.remove', 'reason', 'assignment_not_allowed'));
  RETURN 'refused';
END $$;

REVOKE ALL ON FUNCTION ppg_api.remove_unit_assignment_fallback(uuid, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_api.remove_unit_assignment_fallback(uuid, uuid, text) TO ppg_app;

---------------------------------------------------------------- ppg_security: signing in, for ppg_login only (D-053, PO-R4-08)
SET LOCAL ROLE ppg_security;

-- One person's ID and stored hash. The application checks the password (D-053). An email is compared without letter case.
CREATE FUNCTION ppg_api.login_lookup(p_email text) RETURNS TABLE (user_id uuid, password_hash text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT u.id, u.password_hash FROM ppg_identity.users u WHERE lower(u.email) = lower(p_email)
$$;

-- The password was right: the session and its event, together. The new token is in ppg.session_token, as in every request, so
-- the event finds its person. The database's clock decides when the session ends: after 8 hours at the latest.
CREATE FUNCTION ppg_api.login_succeed(p_user_id uuid, p_ttl_ms integer)
  RETURNS TABLE (id uuid, email text, display_name text, is_platform_admin boolean)
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_token text := current_setting('ppg.session_token', true);
BEGIN
  IF coalesce(v_token, '') !~ '^[A-Za-z0-9_-]{43}$' OR p_ttl_ms IS NULL OR p_ttl_ms NOT BETWEEN 1 AND 28800000 THEN
    RAISE EXCEPTION 'invalid_session' USING ERRCODE = '22023';
  END IF;
  INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at)
  VALUES (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), p_user_id, statement_timestamp() + p_ttl_ms * interval '1 millisecond');
  -- A new statement, so it sees the row above. It also refuses any isolation level but READ COMMITTED (D-086).
  IF ppg_auth.session_user_id() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'session_not_created' USING ERRCODE = '55000';
  END IF;
  PERFORM ppg_audit.write_event('auth.login.succeeded', NULL, NULL, 'user', p_user_id::text, NULL);
  RETURN QUERY SELECT u.id, u.email, u.display_name, u.is_platform_admin FROM ppg_identity.users u WHERE u.id = p_user_id;
END $$;

-- A wrong password, or an unknown email (NULL). write_event refuses it while somebody is signed in.
CREATE FUNCTION ppg_api.login_fail(p_user_id uuid) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF p_user_id IS NOT NULL AND NOT EXISTS (SELECT FROM ppg_identity.users u WHERE u.id = p_user_id) THEN
    RAISE EXCEPTION 'user_not_found' USING ERRCODE = 'P0002';
  END IF;
  PERFORM ppg_audit.write_event('auth.login.failed', NULL, NULL, CASE WHEN p_user_id IS NOT NULL THEN 'user' END, p_user_id::text,
                                jsonb_build_object('reason', 'invalid_credentials'));
END $$;

-- Removes sessions that have already ended by themselves, the oldest first, at most 1,000 at a time. Nobody chooses which. If
-- another one is running, it does nothing.
CREATE FUNCTION ppg_api.purge_expired_sessions() RETURNS integer
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_removed integer;
BEGIN
  IF NOT pg_try_advisory_xact_lock(7300120) THEN
    RETURN 0;
  END IF;
  DELETE FROM ppg_identity.sessions s WHERE s.token_hash IN (
    SELECT x.token_hash FROM ppg_identity.sessions x WHERE x.expires_at <= statement_timestamp() ORDER BY x.expires_at LIMIT 1000);
  GET DIAGNOSTICS v_removed = ROW_COUNT;
  RETURN v_removed;
END $$;

-- The last step of a failed sign-out (D-054): one DELETE and no record in the database, so no record can keep the session open.
-- The answer: was the session still there?
CREATE FUNCTION ppg_api.end_session() RETURNS boolean
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_token text := current_setting('ppg.session_token', true);
BEGIN
  IF coalesce(v_token, '') !~ '^[A-Za-z0-9_-]{43}$' THEN
    RAISE EXCEPTION 'invalid_session' USING ERRCODE = '22023';
  END IF;
  DELETE FROM ppg_identity.sessions s WHERE s.token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex');
  RETURN FOUND;
END $$;

-- PO-R4-11: is any session left? Yes or no, and nothing else.
CREATE FUNCTION ppg_api.sessions_exist() RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (SELECT FROM ppg_identity.sessions)
$$;

---------------------------------------------------------------- ppg_security: the signed-in person, for ppg_app
-- session_user_id() also says NULL at a wrong isolation level or without a token. The three functions below must not take that
-- for "the session has ended", so they check both first and raise an ordinary error.

-- Who is signed in, or no row.
CREATE FUNCTION ppg_api.current_user_profile() RETURNS TABLE (id uuid, email text, display_name text, is_platform_admin boolean)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed'
     OR coalesce(current_setting('ppg.session_token', true), '') !~ '^[A-Za-z0-9_-]{43}$' THEN
    RAISE EXCEPTION 'invalid_session' USING ERRCODE = '22023';
  END IF;
  RETURN QUERY SELECT u.id, u.email, u.display_name, u.is_platform_admin FROM ppg_identity.users u WHERE u.id = ppg_auth.session_user_id();
END $$;

-- §7.5: the event first, because its person comes from the session, and then the end of the session. Both or neither. Of two
-- sign-outs at once, the second finds no session any more (PPG01), and its event is undone.
CREATE FUNCTION ppg_api.logout() RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_token text := current_setting('ppg.session_token', true);
  v_user uuid;
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' OR coalesce(v_token, '') !~ '^[A-Za-z0-9_-]{43}$' THEN
    RAISE EXCEPTION 'invalid_session' USING ERRCODE = '22023';
  END IF;
  v_user := ppg_auth.session_user_id();
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = 'PPG01';
  END IF;
  PERFORM ppg_audit.write_event('auth.logout', NULL, NULL, 'user', v_user::text, NULL);
  DELETE FROM ppg_identity.sessions s WHERE s.token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = 'PPG01';
  END IF;
END $$;

-- D-054, only after logout() failed: the same with a failure row instead of the event. Returns the row's ID.
CREATE FUNCTION ppg_api.revoke_session() RETURNS uuid
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_token text := current_setting('ppg.session_token', true);
  v_row uuid;
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' OR coalesce(v_token, '') !~ '^[A-Za-z0-9_-]{43}$' THEN
    RAISE EXCEPTION 'invalid_session' USING ERRCODE = '22023';
  END IF;
  v_row := ppg_audit.write_failure('auth.logout', NULL, NULL, NULL, NULL); -- raises PPG01 if nobody is signed in
  DELETE FROM ppg_identity.sessions s WHERE s.token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = 'PPG01';
  END IF;
  RETURN v_row;
END $$;

---------------------------------------------------------------- ppg_security: made-up accounts, for the reseed only (D-058, D-085)
-- Nobody may call it. Only an open change window gives ppg_migrator that right (window_open.sql), and closing the window takes it
-- away. It takes a hash and never a password, and only an address at example.test, a name reserved for tests. An email that
-- exists already changes nothing and gives NULL.
CREATE FUNCTION ppg_admin.create_user(p_email text, p_display_name text, p_password_hash text, p_is_platform_admin boolean) RETURNS uuid
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_id uuid;
BEGIN
  IF coalesce(p_email, '') !~* '^[^@[:space:]]+@example\.test$'
     OR coalesce(p_password_hash, '') !~ '^scrypt(\$[0-9]+){3}(\$[A-Za-z0-9+/_=-]{20,}){2}$' THEN
    RAISE EXCEPTION 'invalid_account' USING ERRCODE = '22023';
  END IF;
  INSERT INTO ppg_identity.users AS u (email, display_name, password_hash, is_platform_admin)
  VALUES (p_email, p_display_name, p_password_hash, p_is_platform_admin)
  ON CONFLICT (lower(email)) DO NOTHING RETURNING u.id INTO v_id;
  IF v_id IS NOT NULL THEN
    PERFORM ppg_audit.write_event('user.created', NULL, NULL, 'user', v_id::text,
                                  jsonb_build_object('source', 'reseed', 'platformAdmin', p_is_platform_admin));
  END IF;
  RETURN v_id;
END $$;

REVOKE ALL ON FUNCTION ppg_api.login_lookup(text), ppg_api.login_succeed(uuid, integer), ppg_api.login_fail(uuid),
  ppg_api.purge_expired_sessions(), ppg_api.end_session(), ppg_api.sessions_exist(), ppg_api.current_user_profile(),
  ppg_api.logout(), ppg_api.revoke_session(), ppg_admin.create_user(text, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_api.login_lookup(text), ppg_api.login_succeed(uuid, integer), ppg_api.login_fail(uuid),
  ppg_api.purge_expired_sessions(), ppg_api.end_session(), ppg_api.sessions_exist() TO ppg_login;
GRANT EXECUTE ON FUNCTION ppg_api.current_user_profile(), ppg_api.logout(), ppg_api.revoke_session() TO ppg_app;

---------------------------------------------------------------- ppg_owner: take back what was lent
SET LOCAL ROLE ppg_owner;
REVOKE CREATE ON SCHEMA ppg_audit FROM ppg_audit_writer;
REVOKE USAGE, CREATE ON SCHEMA ppg_api FROM ppg_provisioner, ppg_security;
REVOKE USAGE, CREATE ON SCHEMA ppg_admin FROM ppg_security;

RESET ROLE;
