-- B1, part 2 of 2: inside the ppg database (ADR-001 §12 step 1). Run once, as the superuser, in one transaction.
-- Schemas §3.2b, EXECUTE defaults §3.5, and ppg_privileged with the change log §8.3 and §8.3b (design L, D-071).
-- pgcrypto and its schema ppg_ext are left out: whether they're needed is decided with the login redesign (§3.2b).

DO $do$
BEGIN
  IF NOT (
       (coalesce(current_setting('ppg.instance_purpose', true), '') = 'development'
        AND coalesce(current_setting('ppg.disposable_instance', true), '') = ''
        AND current_setting('port') = '55432')
    OR (coalesce(current_setting('ppg.disposable_instance', true), '') = 'on'
        AND coalesce(current_setting('ppg.instance_purpose', true), '') = ''
        AND current_setting('port') <> '55432')) THEN
    RAISE EXCEPTION 'PPG setup refused: this is neither the development instance nor a throwaway instance';
  END IF;
END $do$;

-- §3.2b
REVOKE ALL ON SCHEMA public FROM PUBLIC;

CREATE SCHEMA ppg_identity AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg          AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_audit    AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_auth     AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_api      AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_admin    AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_meta     AUTHORIZATION ppg_owner;
CREATE SCHEMA ppg_privileged AUTHORIZATION postgres;

GRANT USAGE ON SCHEMA ppg_identity TO ppg_security, ppg_provisioner;
GRANT USAGE ON SCHEMA ppg          TO ppg_app, ppg_provisioner, ppg_audit_writer;
GRANT USAGE ON SCHEMA ppg_audit    TO ppg_security, ppg_provisioner, ppg_audit_writer;
GRANT USAGE ON SCHEMA ppg_auth     TO ppg_app, ppg_security, ppg_provisioner, ppg_audit_writer;
GRANT USAGE ON SCHEMA ppg_api      TO ppg_app, ppg_login; -- ppg_login: this schema only, and no table (PO-R4-08)
GRANT USAGE ON SCHEMA ppg_admin    TO ppg_migrator;
GRANT USAGE ON SCHEMA ppg_meta     TO ppg_app;
-- ppg_owner only to attach deny_truncate; ppg_ddl_logger only to write ddl_log (§3.2b, §8.3b).
GRANT USAGE ON SCHEMA ppg_privileged TO ppg_owner, ppg_ddl_logger;
-- ppg_backup reads through pg_read_all_data and needs no grant here.

-- §3.5: no function is callable by PUBLIC, whoever creates it.
ALTER DEFAULT PRIVILEGES FOR ROLE ppg_owner, ppg_security, ppg_provisioner, ppg_audit_writer, ppg_ddl_logger, postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- §3.4, §8.3b: owned by postgres; only log_ddl() writes to it, as ppg_ddl_logger. RLS not enabled.
CREATE TABLE ppg_privileged.ddl_log (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  logged_at       timestamptz NOT NULL DEFAULT clock_timestamp(),
  event           text NOT NULL,
  command_tag     text,
  object_type     text,
  schema_name     text,
  object_identity text,
  in_extension    boolean,
  is_original     boolean,
  is_normal       boolean,
  is_temporary    boolean,
  no_objects      boolean,
  login_role      text NOT NULL,
  set_role        text NOT NULL,
  txid            xid8 NOT NULL
);
REVOKE ALL ON ppg_privileged.ddl_log FROM PUBLIC;
-- The 13 columns log_ddl() supplies; the trial showed each one is needed and nothing more (T25(6)).
GRANT INSERT (event, command_tag, object_type, schema_name, object_identity, in_extension,
              is_original, is_normal, is_temporary, no_objects, login_role, set_role, txid)
  ON ppg_privileged.ddl_log TO ppg_ddl_logger;

-- §8.3b option A: one function, an explicit branch per event, no exception handler, no dynamic SQL.
CREATE FUNCTION ppg_privileged.log_ddl() RETURNS event_trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $fn$
DECLARE
  r record;
  n integer := 0;
BEGIN
  IF TG_EVENT = 'ddl_command_end' THEN
    FOR r IN
      SELECT c.command_tag, c.object_type, c.schema_name, c.object_identity, c.in_extension
      FROM pg_catalog.pg_event_trigger_ddl_commands() AS c
    LOOP
      n := n + 1;
      INSERT INTO ppg_privileged.ddl_log
        (event, command_tag, object_type, schema_name, object_identity, in_extension, login_role, set_role, txid)
      VALUES
        (TG_EVENT, r.command_tag, r.object_type, r.schema_name, r.object_identity, r.in_extension,
         session_user, pg_catalog.current_setting('role'), pg_catalog.pg_current_xact_id());
    END LOOP;
  ELSIF TG_EVENT = 'sql_drop' THEN
    FOR r IN
      SELECT d.object_type, d.schema_name, d.object_identity, d.original, d.normal, d.is_temporary
      FROM pg_catalog.pg_event_trigger_dropped_objects() AS d
    LOOP
      n := n + 1;
      INSERT INTO ppg_privileged.ddl_log
        (event, command_tag, object_type, schema_name, object_identity, is_original, is_normal, is_temporary,
         login_role, set_role, txid)
      VALUES
        (TG_EVENT, TG_TAG, r.object_type, r.schema_name, r.object_identity, r.original, r.normal, r.is_temporary,
         session_user, pg_catalog.current_setting('role'), pg_catalog.pg_current_xact_id());
    END LOOP;
  ELSE
    RAISE EXCEPTION 'log_ddl: unsupported event';
  END IF;

  -- A firing that reports no objects is still recorded.
  IF n = 0 THEN
    INSERT INTO ppg_privileged.ddl_log (event, command_tag, no_objects, login_role, set_role, txid)
    VALUES (TG_EVENT, TG_TAG, true, session_user, pg_catalog.current_setting('role'), pg_catalog.pg_current_xact_id());
  END IF;
END $fn$;
ALTER FUNCTION ppg_privileged.log_ddl() OWNER TO ppg_ddl_logger;
REVOKE ALL ON FUNCTION ppg_privileged.log_ddl() FROM PUBLIC;

-- §8.3 (D17): deterrence and detection, not a security boundary. Not a definer function.
CREATE FUNCTION ppg_privileged.deny_truncate() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp
AS $fn$ BEGIN RAISE EXCEPTION 'TRUNCATE is not allowed'; END $fn$;
REVOKE ALL ON FUNCTION ppg_privileged.deny_truncate() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ppg_privileged.deny_truncate() TO ppg_owner;

-- Last, so that from here on every covered schema change in ppg is recorded.
CREATE EVENT TRIGGER ppg_ddl_end  ON ddl_command_end EXECUTE FUNCTION ppg_privileged.log_ddl();
CREATE EVENT TRIGGER ppg_ddl_drop ON sql_drop        EXECUTE FUNCTION ppg_privileged.log_ddl();
