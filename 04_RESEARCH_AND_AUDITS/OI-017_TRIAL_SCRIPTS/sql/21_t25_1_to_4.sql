-- T25(1) to (4). Run as the superuser in trial_t25, after 20_t25_install.sql.

-- ---------------------------------------------------------------- T25(1)
GRANT CREATE ON SCHEMA ppg_auth TO ppg_security, ppg_provisioner, ppg_audit_writer;
SELECT coalesce(max(id), 0) AS mark FROM ppg_privileged.ddl_log \gset

SET ROLE ppg_owner;
ALTER TABLE ppg.units NO FORCE ROW LEVEL SECURITY;
ALTER TABLE ppg.units FORCE ROW LEVEL SECURITY;
CREATE POLICY t25_policy ON ppg.units FOR SELECT TO ppg_app USING (true);
ALTER TABLE ppg.units DISABLE TRIGGER units_deny_truncate;
ALTER TABLE ppg.units ENABLE TRIGGER units_deny_truncate;
GRANT SELECT ON ppg.units TO ppg_provisioner;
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
  ('alter_table',        'ALTER TABLE',              'ppg.units',                      'ppg_owner',        4),
  ('create_policy',      'CREATE POLICY',            't25_policy on ppg.units',        'ppg_owner',        1),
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
DROP POLICY t25_policy ON ppg.units;
REVOKE SELECT ON ppg.units FROM ppg_provisioner;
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

CREATE FUNCTION trial.bad_end() RETURNS event_trigger LANGUAGE plpgsql
  AS $fn$ BEGIN PERFORM count(*) FROM pg_event_trigger_dropped_objects(); END $fn$;
CREATE FUNCTION trial.bad_drop() RETURNS event_trigger LANGUAGE plpgsql
  AS $fn$ BEGIN PERFORM count(*) FROM pg_event_trigger_ddl_commands(); END $fn$;
CREATE TABLE ppg.t25_y (a integer);

CREATE EVENT TRIGGER t25_bad_end ON ddl_command_end EXECUTE FUNCTION trial.bad_end();
SELECT trial.expect_error('T25.3.wrong_function_at_end', 'CREATE TABLE ppg.t25_x (a integer)', '39P03');
DROP EVENT TRIGGER t25_bad_end;

-- The ADR expects an error here. The PostgreSQL 18 source suggests there is none,
-- so the outcome is recorded, not judged.
CREATE EVENT TRIGGER t25_bad_drop ON sql_drop EXECUTE FUNCTION trial.bad_drop();
SELECT trial.observe('T25.3.wrong_function_at_drop', 'DROP TABLE ppg.t25_y');
DROP EVENT TRIGGER t25_bad_drop;
DROP TABLE ppg.t25_y;

CREATE EVENT TRIGGER t25_unknown ON ddl_command_start EXECUTE FUNCTION ppg_privileged.log_ddl();
SELECT trial.expect_error('T25.3.unknown_event', 'CREATE TABLE ppg.t25_x (a integer)', 'P0001');
DROP EVENT TRIGGER t25_unknown;

-- ---------------------------------------------------------------- T25(4)
-- Event triggers are off while the fault is put in place, or log_ddl would block the setup.
ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
SET ROLE ppg_owner;
CREATE POLICY t25_keep ON ppg.units FOR SELECT TO ppg_app USING (true);
RESET ROLE;
CREATE FUNCTION trial.fail_insert() RETURNS trigger LANGUAGE plpgsql
  AS $fn$ BEGIN RAISE EXCEPTION 'injected log failure' USING ERRCODE = 'TR002'; END $fn$;
CREATE TRIGGER t25_fail BEFORE INSERT ON ppg_privileged.ddl_log
  FOR EACH ROW EXECUTE FUNCTION trial.fail_insert();
ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;

SET ROLE ppg_owner;
SELECT trial.expect_error('T25.4.no_force',      'ALTER TABLE ppg.units NO FORCE ROW LEVEL SECURITY', 'TR002');
SELECT trial.expect_error('T25.4.create_policy', 'CREATE POLICY t25_new ON ppg.units FOR SELECT TO ppg_app USING (true)', 'TR002');
SELECT trial.expect_error('T25.4.drop_policy',   'DROP POLICY t25_keep ON ppg.units', 'TR002');
SELECT trial.expect_error('T25.4.drop_guard',    'DROP TRIGGER units_deny_truncate ON ppg.units', 'TR002');
RESET ROLE;

SELECT 'RESULT|T25.4.catalog_unchanged|'
       || CASE WHEN c.relforcerowsecurity
                AND EXISTS     (SELECT FROM pg_policy  WHERE polrelid = c.oid AND polname = 't25_keep')
                AND NOT EXISTS (SELECT FROM pg_policy  WHERE polrelid = c.oid AND polname = 't25_new')
                AND EXISTS     (SELECT FROM pg_trigger WHERE tgrelid  = c.oid AND tgname  = 'units_deny_truncate')
               THEN 'pass' ELSE 'fail' END || '|FORCE, policies and guard as before'
FROM pg_class c WHERE c.oid = 'ppg.units'::regclass;

ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
DROP TRIGGER t25_fail ON ppg_privileged.ddl_log;
ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;
