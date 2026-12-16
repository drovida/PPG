-- T25 (1) to (4) and (6), plus the truncate guard: the change log under design L (ADR-001 §8.3, §8.3b, §14.2).
-- Adapted from the reviewed trial scripts (04_RESEARCH_AND_AUDITS/OI-017_TRIAL_SCRIPTS/sql/21 and 22) to B1's objects.
-- These tests change the database and undo everything except ddl_log rows, so they run ONLY on a throwaway instance.
-- Run as the superuser in the ppg database, after 01 and 02. Prints RESULT (judged) and RECORD (observed) lines.
-- Not covered here: T25(5) and (8) need a real ppg_migrator login (Tier C, B5).

DO $do$
BEGIN
  IF coalesce(current_setting('ppg.disposable_instance', true), '') <> 'on' OR current_setting('port') = '55432' THEN
    RAISE EXCEPTION 'T25 refused: it runs only on a throwaway instance';
  END IF;
END $do$;

CREATE SCHEMA t25;
GRANT USAGE ON SCHEMA t25 TO PUBLIC;

-- Runs a command that must fail with one exact SQLSTATE. Always undone.
CREATE FUNCTION t25.expect_error(p_id text, p_sql text, p_state text) RETURNS void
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
CREATE FUNCTION t25.observe(p_id text, p_sql text) RETURNS void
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
-- B1 revokes PUBLIC EXECUTE by default; these test helpers are called under SET ROLE.
GRANT EXECUTE ON FUNCTION t25.expect_error(text, text, text), t25.observe(text, text) TO PUBLIC;

-- A stand-in tenant table, made the way B3's tables will be: owned by ppg_owner, forced RLS, a truncate guard.
SET ROLE ppg_owner;
CREATE TABLE ppg.t25_units (id integer PRIMARY KEY, name text);
ALTER TABLE ppg.t25_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE ppg.t25_units FORCE ROW LEVEL SECURITY;
CREATE TRIGGER t25_units_deny_truncate BEFORE TRUNCATE ON ppg.t25_units
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
CREATE TABLE ppg_identity.t25_secret (id integer);
RESET ROLE;

-- ---------------------------------------------------------------- truncate guard (§8.3)
SET ROLE ppg_owner;
SELECT t25.expect_error('T2.truncate_guard', 'TRUNCATE ppg.t25_units', 'P0001');
SELECT t25.expect_error('T2.truncate_guard_cascade', 'TRUNCATE ppg.t25_units CASCADE', 'P0001');
RESET ROLE;
SET ROLE ppg_app;
SELECT t25.expect_error('T3a.app_cannot_truncate', 'TRUNCATE ppg.t25_units', '42501');
RESET ROLE;

-- ---------------------------------------------------------------- T25(1)
GRANT CREATE ON SCHEMA ppg_auth TO ppg_security, ppg_provisioner, ppg_audit_writer;
SELECT coalesce(max(id), 0) AS mark FROM ppg_privileged.ddl_log \gset

SET ROLE ppg_owner;
ALTER TABLE ppg.t25_units NO FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg.t25_units FORCE ROW LEVEL SECURITY;
CREATE POLICY t25_policy ON ppg.t25_units FOR SELECT TO ppg_app USING (true);
ALTER TABLE ppg.t25_units DISABLE TRIGGER t25_units_deny_truncate;
ALTER TABLE ppg.t25_units ENABLE TRIGGER t25_units_deny_truncate;
GRANT SELECT ON ppg.t25_units TO ppg_provisioner;
ALTER DEFAULT PRIVILEGES IN SCHEMA ppg GRANT SELECT ON TABLES TO ppg_provisioner;
SET ROLE ppg_security;
CREATE OR REPLACE FUNCTION ppg_auth.t25_fn_security() RETURNS integer LANGUAGE sql AS 'SELECT 1';
SET ROLE ppg_provisioner;
CREATE OR REPLACE FUNCTION ppg_auth.t25_fn_provisioner() RETURNS integer LANGUAGE sql AS 'SELECT 1';
SET ROLE ppg_audit_writer;
CREATE OR REPLACE FUNCTION ppg_auth.t25_fn_audit_writer() RETURNS integer LANGUAGE sql AS 'SELECT 1';
RESET ROLE;

SELECT 'RESULT|T25.1.' || v.id || '|'
       || CASE WHEN count(l.id) = v.want
                AND bool_and(l.set_role = v.role AND l.login_role = 'postgres') THEN 'pass' ELSE 'fail' END
       || '|rows ' || count(l.id) || ' of ' || v.want || ', roles ' || coalesce(string_agg(DISTINCT l.set_role, ','), 'none')
FROM (VALUES
  ('alter_table',        'ALTER TABLE',              'ppg.t25_units',                  'ppg_owner',        4),
  ('create_policy',      'CREATE POLICY',            't25_policy on ppg.t25_units',    'ppg_owner',        1),
  ('grant',              'GRANT',                    NULL,                             'ppg_owner',        1),
  ('default_privileges', 'ALTER DEFAULT PRIVILEGES', NULL,                             'ppg_owner',        1),
  ('fn_security',        'CREATE FUNCTION',          'ppg_auth.t25_fn_security()',     'ppg_security',     1),
  ('fn_provisioner',     'CREATE FUNCTION',          'ppg_auth.t25_fn_provisioner()',  'ppg_provisioner',  1),
  ('fn_audit_writer',    'CREATE FUNCTION',          'ppg_auth.t25_fn_audit_writer()', 'ppg_audit_writer', 1)
) AS v(id, tag, ident, role, want)
LEFT JOIN ppg_privileged.ddl_log l
  ON l.id > :mark AND l.event = 'ddl_command_end' AND l.command_tag = v.tag
 AND (v.ident IS NULL OR l.object_identity = v.ident)
GROUP BY v.id, v.role, v.want;

-- Undo
REVOKE CREATE ON SCHEMA ppg_auth FROM ppg_security, ppg_provisioner, ppg_audit_writer;
SET ROLE ppg_owner;
DROP POLICY t25_policy ON ppg.t25_units;
REVOKE SELECT ON ppg.t25_units FROM ppg_provisioner;
ALTER DEFAULT PRIVILEGES IN SCHEMA ppg REVOKE SELECT ON TABLES FROM ppg_provisioner;

-- ---------------------------------------------------------------- T25(2)
CREATE TABLE ppg.t25_tab (id integer PRIMARY KEY, note text);
CREATE INDEX t25_idx ON ppg.t25_tab (note);
CREATE POLICY t25_tab_policy  ON ppg.t25_tab FOR SELECT TO ppg_app USING (true);
CREATE POLICY t25_tab_policy2 ON ppg.t25_tab FOR SELECT TO ppg_app USING (true);
CREATE TRIGGER t25_guard BEFORE TRUNCATE ON ppg.t25_tab
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();
RESET ROLE;
SELECT coalesce(max(id), 0) AS mark FROM ppg_privileged.ddl_log \gset
SET ROLE ppg_owner;
DROP POLICY t25_tab_policy ON ppg.t25_tab;
DROP TRIGGER t25_guard ON ppg.t25_tab;
DROP FUNCTION ppg_auth.t25_fn_security();
DROP TABLE ppg.t25_tab;
RESET ROLE;

SELECT 'RESULT|T25.2.' || v.id || '|'
       || CASE WHEN count(l.id) = 1 AND bool_and(l.is_original = v.original AND l.set_role = 'ppg_owner')
               THEN 'pass' ELSE 'fail' END
       || '|rows ' || count(l.id) || ', original ' || coalesce(bool_and(l.is_original)::text, 'none')
FROM (VALUES
  ('policy',     'policy',   't25_tab_policy on ppg.t25_tab',  true),
  ('trigger',    'trigger',  't25_guard on ppg.t25_tab',       true),
  ('function',   'function', 'ppg_auth.t25_fn_security()',     true),
  ('table',      'table',    'ppg.t25_tab',                    true),
  ('dep_index',  'index',    'ppg.t25_idx',                    false),
  ('dep_policy', 'policy',   't25_tab_policy2 on ppg.t25_tab', false)
) AS v(id, type, ident, original)
LEFT JOIN ppg_privileged.ddl_log l
  ON l.id > :mark AND l.event = 'sql_drop' AND l.object_type = v.type AND l.object_identity = v.ident
GROUP BY v.id;

SELECT 'RESULT|T25.2.order|'
       || CASE WHEN count(*) = 4 AND bool_and(last_drop < first_end) THEN 'pass' ELSE 'fail' END
       || '|' || count(*) || ' DROP commands, sql_drop rows must come before ddl_command_end rows'
FROM (
  SELECT max(id) FILTER (WHERE event = 'sql_drop') AS last_drop,
         min(id) FILTER (WHERE event = 'ddl_command_end') AS first_end
  FROM ppg_privileged.ddl_log WHERE id > :mark GROUP BY txid
) t;

SELECT 'RECORD|T25.2.end_rows|' || count(*) || ' rows|markers (no objects reported): '
       || count(*) FILTER (WHERE no_objects)
FROM ppg_privileged.ddl_log WHERE id > :mark AND event = 'ddl_command_end';

-- ---------------------------------------------------------------- T25(3)
SELECT 'RESULT|T25.3.source|'
       || CASE WHEN (length(prosrc) - length(replace(prosrc, 'pg_event_trigger_ddl_commands', '')))
                    = length('pg_event_trigger_ddl_commands')
                AND (length(prosrc) - length(replace(prosrc, 'pg_event_trigger_dropped_objects', '')))
                    = length('pg_event_trigger_dropped_objects')
               THEN 'pass' ELSE 'fail' END || '|each event function appears once in log_ddl'
FROM pg_proc WHERE oid = 'ppg_privileged.log_ddl()'::regprocedure;

SELECT 'RESULT|T25.3.marker|' || CASE WHEN count(*) > 0 THEN 'pass' ELSE 'fail' END
       || '|marker rows ' || count(*)
FROM ppg_privileged.ddl_log WHERE no_objects;

CREATE FUNCTION t25.bad_end() RETURNS event_trigger LANGUAGE plpgsql
  AS $fn$ BEGIN PERFORM count(*) FROM pg_event_trigger_dropped_objects(); END $fn$;
CREATE FUNCTION t25.bad_drop() RETURNS event_trigger LANGUAGE plpgsql
  AS $fn$ BEGIN PERFORM count(*) FROM pg_event_trigger_ddl_commands(); END $fn$;
CREATE TABLE ppg.t25_y (a integer);

CREATE EVENT TRIGGER t25_bad_end ON ddl_command_end EXECUTE FUNCTION t25.bad_end();
SELECT t25.expect_error('T25.3.wrong_function_at_end', 'CREATE TABLE ppg.t25_x (a integer)', '39P03');
DROP EVENT TRIGGER t25_bad_end;

-- The ADR expects an error here; on 18.7 the trial saw none, so the outcome is recorded, not judged.
CREATE EVENT TRIGGER t25_bad_drop ON sql_drop EXECUTE FUNCTION t25.bad_drop();
SELECT t25.observe('T25.3.wrong_function_at_drop', 'DROP TABLE ppg.t25_y');
DROP EVENT TRIGGER t25_bad_drop;
DROP TABLE ppg.t25_y;

CREATE EVENT TRIGGER t25_unknown ON ddl_command_start EXECUTE FUNCTION ppg_privileged.log_ddl();
SELECT t25.expect_error('T25.3.unknown_event', 'CREATE TABLE ppg.t25_x (a integer)', 'P0001');
DROP EVENT TRIGGER t25_unknown;

-- ---------------------------------------------------------------- T25(4)
-- Event triggers are off while the fault is put in place, or log_ddl would block the setup.
ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
SET ROLE ppg_owner;
CREATE POLICY t25_keep ON ppg.t25_units FOR SELECT TO ppg_app USING (true);
RESET ROLE;
CREATE FUNCTION t25.fail_insert() RETURNS trigger LANGUAGE plpgsql
  AS $fn$ BEGIN RAISE EXCEPTION 'injected log failure' USING ERRCODE = 'TR002'; END $fn$;
CREATE TRIGGER t25_fail BEFORE INSERT ON ppg_privileged.ddl_log
  FOR EACH ROW EXECUTE FUNCTION t25.fail_insert();
ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;

SET ROLE ppg_owner;
SELECT t25.expect_error('T25.4.no_force',      'ALTER TABLE ppg.t25_units NO FORCE ROW LEVEL SECURITY', 'TR002');
SELECT t25.expect_error('T25.4.create_policy', 'CREATE POLICY t25_new ON ppg.t25_units FOR SELECT TO ppg_app USING (true)', 'TR002');
SELECT t25.expect_error('T25.4.drop_policy',   'DROP POLICY t25_keep ON ppg.t25_units', 'TR002');
SELECT t25.expect_error('T25.4.drop_guard',    'DROP TRIGGER t25_units_deny_truncate ON ppg.t25_units', 'TR002');
RESET ROLE;

SELECT 'RESULT|T25.4.catalog_unchanged|'
       || CASE WHEN c.relforcerowsecurity
                AND EXISTS     (SELECT FROM pg_policy  WHERE polrelid = c.oid AND polname = 't25_keep')
                AND NOT EXISTS (SELECT FROM pg_policy  WHERE polrelid = c.oid AND polname = 't25_new')
                AND EXISTS     (SELECT FROM pg_trigger WHERE tgrelid  = c.oid AND tgname  = 't25_units_deny_truncate')
               THEN 'pass' ELSE 'fail' END || '|FORCE, policies and guard as before'
FROM pg_class c WHERE c.oid = 'ppg.t25_units'::regclass;

ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
DROP TRIGGER t25_fail ON ppg_privileged.ddl_log;
ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;

-- ---------------------------------------------------------------- T25(6a): exactly the rights it needs
SELECT 'RESULT|T25.6.no_extra_rights|'
       || CASE WHEN (SELECT count(*) FROM ppg_privileged.ddl_log WHERE set_role = 'ppg_owner') > 0
                AND NOT has_any_column_privilege('ppg_ddl_logger', 'ppg_privileged.ddl_log', 'SELECT')
                AND NOT has_sequence_privilege('ppg_ddl_logger',
                      pg_get_serial_sequence('ppg_privileged.ddl_log', 'id'), 'USAGE')
                AND NOT has_function_privilege('ppg_owner', 'ppg_privileged.log_ddl()', 'EXECUTE')
               THEN 'pass' ELSE 'fail' END
       || '|logging worked without SELECT, sequence USAGE, or EXECUTE for the firing role';

-- Remove each right in turn. The command must then be refused, not go unrecorded.
DO $do$
DECLARE v record; v_sql text;
BEGIN
  FOR v IN SELECT * FROM (VALUES
      ('event', 'create'), ('command_tag', 'create'), ('object_type', 'create'), ('schema_name', 'create'),
      ('object_identity', 'create'), ('in_extension', 'create'), ('login_role', 'create'), ('set_role', 'create'),
      ('txid', 'create'), ('is_original', 'drop'), ('is_normal', 'drop'), ('is_temporary', 'drop'),
      ('no_objects', 'drop')) AS t(col, probe)
  LOOP
    ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
    ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
    EXECUTE format('REVOKE INSERT (%I) ON ppg_privileged.ddl_log FROM ppg_ddl_logger', v.col);
    ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
    ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;
    v_sql := CASE v.probe
      WHEN 'create' THEN 'CREATE POLICY t25_new ON ppg.t25_units FOR SELECT TO ppg_app USING (true)'
      ELSE 'DROP POLICY t25_keep ON ppg.t25_units' END;
    SET LOCAL ROLE ppg_owner;
    PERFORM t25.expect_error('T25.6.without_' || v.col, v_sql, '42501');
    RESET ROLE;
    ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
    ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
    EXECUTE format('GRANT INSERT (%I) ON ppg_privileged.ddl_log TO ppg_ddl_logger', v.col);
    ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
    ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;
  END LOOP;
END $do$;

ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
REVOKE USAGE ON SCHEMA ppg_privileged FROM ppg_ddl_logger;
ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;
SET ROLE ppg_owner;
SELECT t25.expect_error('T25.6.without_schema_usage',
  'CREATE POLICY t25_new ON ppg.t25_units FOR SELECT TO ppg_app USING (true)', '42501');
RESET ROLE;
ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
GRANT USAGE ON SCHEMA ppg_privileged TO ppg_ddl_logger;
ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;

-- With every right back, the same command works and is logged.
SELECT coalesce(max(id), 0) AS mark FROM ppg_privileged.ddl_log \gset
SET ROLE ppg_owner;
CREATE POLICY t25_after ON ppg.t25_units FOR SELECT TO ppg_app USING (true);
RESET ROLE;
SELECT 'RESULT|T25.6.rights_restored|' || CASE WHEN count(*) = 1 THEN 'pass' ELSE 'fail' END || '|rows ' || count(*)
FROM ppg_privileged.ddl_log
WHERE id > :mark AND object_identity = 't25_after on ppg.t25_units' AND event = 'ddl_command_end';

-- ---------------------------------------------------------------- T25(6b): how far a flaw could reach
-- Each probe stands for a flawed log function. Design L must block it; design S (owned by postgres)
-- is recorded for comparison. Everything is undone. The main log is off so only the probe can refuse.
ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
DO $do$
DECLARE v record; v_cmd text := 'CREATE POLICY t25_new ON ppg.t25_units FOR SELECT TO ppg_app USING (true)';
BEGIN
  FOR v IN
    SELECT o.design, o.owner, p.id, p.body
    FROM (VALUES ('L', 'ppg_ddl_logger'), ('S', 'postgres')) AS o(design, owner),
         (VALUES ('read_identity', 'PERFORM count(*) FROM ppg_identity.t25_secret'),
                 ('write_table',   'INSERT INTO ppg.t25_units (id, name) VALUES (1, ''t25 probe'')'),
                 ('create_role',   'CREATE ROLE t25_probe_role')) AS p(id, body)
  LOOP
    EXECUTE format('CREATE FUNCTION ppg_privileged.t25_probe() RETURNS event_trigger LANGUAGE plpgsql '
      || 'SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS %L', 'BEGIN ' || v.body || '; END');
    EXECUTE format('ALTER FUNCTION ppg_privileged.t25_probe() OWNER TO %I', v.owner);
    CREATE EVENT TRIGGER t25_probe ON ddl_command_end EXECUTE FUNCTION ppg_privileged.t25_probe();
    SET LOCAL ROLE ppg_owner;
    IF v.design = 'L' THEN
      PERFORM t25.expect_error('T25.6.L_' || v.id, v_cmd, '42501');
    ELSE
      PERFORM t25.observe('T25.6.S_' || v.id, v_cmd);
    END IF;
    RESET ROLE;
    DROP EVENT TRIGGER t25_probe;
    DROP FUNCTION ppg_privileged.t25_probe();
  END LOOP;
END $do$;
ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;

SELECT 'RESULT|T25.6.probe_undone|'
       || CASE WHEN NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 't25_probe_role')
                AND NOT EXISTS (SELECT FROM ppg.t25_units)
                AND NOT EXISTS (SELECT FROM pg_event_trigger WHERE evtname = 't25_probe')
               THEN 'pass' ELSE 'fail' END || '|no probe role, row or trigger is left';

-- ---------------------------------------------------------------- clean-up
DROP TABLE ppg.t25_units;
DROP TABLE ppg_identity.t25_secret;
DROP FUNCTION ppg_auth.t25_fn_provisioner(), ppg_auth.t25_fn_audit_writer();
DROP SCHEMA t25 CASCADE;

SELECT 'RESULT|T25.cleanup|'
       || CASE WHEN NOT EXISTS (SELECT FROM pg_class WHERE relname LIKE 't25%')
                AND NOT EXISTS (SELECT FROM pg_proc WHERE proname LIKE 't25%')
                AND NOT EXISTS (SELECT FROM pg_namespace WHERE nspname = 't25')
                AND NOT EXISTS (SELECT FROM pg_event_trigger WHERE evtname LIKE 't25%')
                AND NOT EXISTS (SELECT FROM pg_policy WHERE polname LIKE 't25%')
                AND NOT EXISTS (SELECT FROM pg_roles WHERE rolname LIKE 't25%')
               THEN 'pass' ELSE 'fail' END || '|no test object is left';
