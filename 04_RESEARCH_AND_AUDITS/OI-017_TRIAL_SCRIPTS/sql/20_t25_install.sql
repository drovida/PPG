-- T25 setup: test helpers, the change log, and log_ddl() under design L
-- (owned by ppg_ddl_logger). Run as the superuser in trial_t25.

CREATE SCHEMA trial;
GRANT USAGE ON SCHEMA trial TO PUBLIC;

-- Runs a command that must fail with one exact SQLSTATE. Always undone.
CREATE FUNCTION trial.expect_error(p_id text, p_sql text, p_state text) RETURNS void
LANGUAGE plpgsql AS $fn$
DECLARE v_state text; v_msg text;
BEGIN
  BEGIN
    EXECUTE p_sql;
    RAISE EXCEPTION 'the command was not blocked' USING ERRCODE = 'TR001';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_msg = MESSAGE_TEXT;
  END;
  RAISE NOTICE 'RESULT|%|%|expected %, got %: %', p_id,
    CASE WHEN v_state = p_state THEN 'pass' ELSE 'fail' END, p_state, v_state, v_msg;
END $fn$;

-- Runs a command and records what happened. Always undone.
CREATE FUNCTION trial.observe(p_id text, p_sql text) RETURNS void
LANGUAGE plpgsql AS $fn$
DECLARE v_state text; v_msg text;
BEGIN
  BEGIN
    EXECUTE p_sql;
    RAISE EXCEPTION 'the command succeeded' USING ERRCODE = 'TR001';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_msg = MESSAGE_TEXT;
  END;
  RAISE NOTICE 'RECORD|%|%|%', p_id,
    CASE WHEN v_state = 'TR001' THEN 'succeeded' ELSE 'blocked ' || v_state END, v_msg;
END $fn$;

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
GRANT USAGE ON SCHEMA ppg_privileged TO ppg_ddl_logger;
GRANT INSERT (event, command_tag, object_type, schema_name, object_identity, in_extension,
              is_original, is_normal, is_temporary, no_objects, login_role, set_role, txid)
  ON ppg_privileged.ddl_log TO ppg_ddl_logger;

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

  IF n = 0 THEN
    INSERT INTO ppg_privileged.ddl_log (event, command_tag, no_objects, login_role, set_role, txid)
    VALUES (TG_EVENT, TG_TAG, true, session_user, pg_catalog.current_setting('role'), pg_catalog.pg_current_xact_id());
  END IF;
END $fn$;
ALTER FUNCTION ppg_privileged.log_ddl() OWNER TO ppg_ddl_logger;
REVOKE ALL ON FUNCTION ppg_privileged.log_ddl() FROM PUBLIC;

CREATE EVENT TRIGGER ppg_ddl_end  ON ddl_command_end EXECUTE FUNCTION ppg_privileged.log_ddl();
CREATE EVENT TRIGGER ppg_ddl_drop ON sql_drop        EXECUTE FUNCTION ppg_privileged.log_ddl();
