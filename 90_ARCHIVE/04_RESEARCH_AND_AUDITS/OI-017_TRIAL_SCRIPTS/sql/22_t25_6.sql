-- T25(6): can a low-privilege role own log_ddl()? Run as the superuser in
-- trial_t25, after 21_t25_1_to_4.sql. Policy ppg.units/t25_keep exists.

-- ---------------------------------------------------------------- (a) exact rights
SELECT 'RESULT|T25.6.owner|'
       || CASE WHEN r.rolname = 'ppg_ddl_logger' AND p.prosecdef
                AND p.proconfig = ARRAY['search_path=pg_catalog, pg_temp'] THEN 'pass' ELSE 'fail' END
       || '|owner ' || r.rolname || ', definer ' || p.prosecdef || ', ' || coalesce(array_to_string(p.proconfig, ';'), 'no settings')
FROM pg_proc p JOIN pg_roles r ON r.oid = p.proowner
WHERE p.oid = 'ppg_privileged.log_ddl()'::regprocedure;

SELECT 'RESULT|T25.6.event_triggers|'
       || CASE WHEN count(*) = 2 AND bool_and(e.evtenabled = 'O' AND r.rolname = 'postgres'
                AND e.evtfoid = 'ppg_privileged.log_ddl()'::regprocedure) THEN 'pass' ELSE 'fail' END
       || '|' || count(*) || ' event triggers'
FROM pg_event_trigger e JOIN pg_roles r ON r.oid = e.evtowner;

SELECT 'RESULT|T25.6.role_attributes|'
       || CASE WHEN NOT (r.rolsuper OR r.rolcanlogin OR r.rolbypassrls OR r.rolcreaterole OR r.rolcreatedb OR r.rolreplication)
                AND NOT EXISTS (SELECT FROM pg_auth_members m WHERE r.oid IN (m.roleid, m.member))
               THEN 'pass' ELSE 'fail' END || '|no login, no special rights, no memberships'
FROM pg_roles r WHERE r.rolname = 'ppg_ddl_logger';

-- The log has rows written through ppg_ddl_logger, so these rights were not needed.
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
      WHEN 'create' THEN 'CREATE POLICY t25_new ON ppg.units FOR SELECT TO ppg_app USING (true)'
      ELSE 'DROP POLICY t25_keep ON ppg.units' END;
    SET LOCAL ROLE ppg_owner;
    PERFORM trial.expect_error('T25.6.without_' || v.col, v_sql, '42501');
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
SELECT trial.expect_error('T25.6.without_schema_usage',
  'CREATE POLICY t25_new ON ppg.units FOR SELECT TO ppg_app USING (true)', '42501');
RESET ROLE;
ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
GRANT USAGE ON SCHEMA ppg_privileged TO ppg_ddl_logger;
ALTER EVENT TRIGGER ppg_ddl_end ENABLE;
ALTER EVENT TRIGGER ppg_ddl_drop ENABLE;

-- With every right back, the same command works and is logged.
SELECT coalesce(max(id), 0) AS mark FROM ppg_privileged.ddl_log \gset
SET ROLE ppg_owner;
CREATE POLICY t25_after ON ppg.units FOR SELECT TO ppg_app USING (true);
RESET ROLE;
SELECT 'RESULT|T25.6.rights_restored|' || CASE WHEN count(*) = 1 THEN 'pass' ELSE 'fail' END || '|rows ' || count(*)
FROM ppg_privileged.ddl_log
WHERE id > :mark AND object_identity = 't25_after on ppg.units' AND event = 'ddl_command_end';

-- ---------------------------------------------------------------- (b) how far a flaw could reach
-- Each probe stands for a flawed log function. Design L must block it.
-- Design S (owned by postgres) is recorded for comparison. Everything is undone.
-- The main log is off here, so that only the probe itself can cause a refusal (F6).
ALTER EVENT TRIGGER ppg_ddl_end DISABLE;
ALTER EVENT TRIGGER ppg_ddl_drop DISABLE;
DO $do$
DECLARE v record; v_cmd text := 'CREATE POLICY t25_new ON ppg.units FOR SELECT TO ppg_app USING (true)';
BEGIN
  FOR v IN
    SELECT o.design, o.owner, p.id, p.body
    FROM (VALUES ('L', 'ppg_ddl_logger'), ('S', 'postgres')) AS o(design, owner),
         (VALUES ('read_users',  'PERFORM count(*) FROM ppg_identity.users'),
                 ('write_table', 'INSERT INTO ppg.organizations (name) VALUES (''t25 probe'')'),
                 ('create_role', 'CREATE ROLE t25_probe_role')) AS p(id, body)
  LOOP
    EXECUTE format('CREATE FUNCTION ppg_privileged.t25_probe() RETURNS event_trigger LANGUAGE plpgsql '
      || 'SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS %L', 'BEGIN ' || v.body || '; END');
    EXECUTE format('ALTER FUNCTION ppg_privileged.t25_probe() OWNER TO %I', v.owner);
    CREATE EVENT TRIGGER t25_probe ON ddl_command_end EXECUTE FUNCTION ppg_privileged.t25_probe();
    SET LOCAL ROLE ppg_owner;
    IF v.design = 'L' THEN
      PERFORM trial.expect_error('T25.6.L_' || v.id, v_cmd, '42501');
    ELSE
      PERFORM trial.observe('T25.6.S_' || v.id, v_cmd);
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
                AND NOT EXISTS (SELECT FROM ppg.organizations WHERE name = 't25 probe')
                AND NOT EXISTS (SELECT FROM pg_event_trigger WHERE evtname = 't25_probe')
               THEN 'pass' ELSE 'fail' END || '|no probe role, row or trigger is left';
