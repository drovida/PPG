-- T19(i): who can read the statistics views? Superuser with SET ROLE, trial_t19.
-- Everything runs in one transaction and is rolled back.
BEGIN;
INSERT INTO ppg.units (organization_id, name)
  SELECT '00000000-0000-4000-8000-00000000000b', 'F1-unit-' || n FROM generate_series(1, 500) n;
CREATE STATISTICS ppg.f1_ext ON organization_id, name, (lower(name)) FROM ppg.units;
-- Control: same owner, no row-level security, so only the ownership filter acts.
CREATE SCHEMA ppg_testctl AUTHORIZATION ppg_owner;
CREATE TABLE ppg_testctl.stat_control (a integer, b text);
ALTER TABLE ppg_testctl.stat_control OWNER TO ppg_owner;
INSERT INTO ppg_testctl.stat_control SELECT n % 10, 'control-' || n % 7 FROM generate_series(1, 500) n;
CREATE STATISTICS ppg_testctl.ctl_ext ON a, b, (lower(b)) FROM ppg_testctl.stat_control;
ANALYZE ppg.units;
ANALYZE ppg_testctl.stat_control;

DO $do$
DECLARE
  r text; s integer; u_ext integer; u_expr integer; c_ext integer; c_expr integer;
  v_active boolean; v_active_off boolean;
BEGIN
  FOREACH r IN ARRAY ARRAY['postgres', 'ppg_app', 'ppg_security', 'ppg_provisioner', 'ppg_audit_writer', 'ppg_owner', 'ppg_backup']
  LOOP
    EXECUTE format('SET LOCAL ROLE %I', r);
    SELECT count(*) INTO s      FROM pg_stats           WHERE schemaname = 'ppg' AND tablename = 'units';
    SELECT count(*) INTO u_ext  FROM pg_stats_ext       WHERE schemaname = 'ppg' AND tablename = 'units';
    SELECT count(*) INTO u_expr FROM pg_stats_ext_exprs WHERE schemaname = 'ppg' AND tablename = 'units';
    SELECT count(*) INTO c_ext  FROM pg_stats_ext       WHERE schemaname = 'ppg_testctl';
    SELECT count(*) INTO c_expr FROM pg_stats_ext_exprs WHERE schemaname = 'ppg_testctl';
    RESET ROLE;
    IF r = 'ppg_backup' THEN
      RAISE NOTICE 'RECORD|T19.i.ppg_backup_pg_stats|% rows|expected: present', s;
      RAISE NOTICE 'RESULT|T19.i.ppg_backup_ext|%|units % and %',
        CASE WHEN u_ext = 0 AND u_expr = 0 THEN 'pass' ELSE 'fail' END, u_ext, u_expr;
    ELSE
      RAISE NOTICE 'RESULT|T19.i.%|%|pg_stats %, units ext % and %, control ext % and %', r,
        CASE WHEN CASE r
            WHEN 'postgres'  THEN s > 0 AND u_ext > 0 AND u_expr > 0 AND c_ext > 0 AND c_expr > 0
            WHEN 'ppg_owner' THEN s = 0 AND u_ext = 0 AND u_expr = 0 AND c_ext > 0 AND c_expr > 0
            ELSE                  s = 0 AND u_ext = 0 AND u_expr = 0 AND c_ext = 0 AND c_expr = 0 END
          THEN 'pass' ELSE 'fail' END, s, u_ext, u_expr, c_ext, c_expr;
    END IF;
  END LOOP;

  SET LOCAL ROLE ppg_app;
  SELECT count(*) INTO s FROM pg_stats WHERE schemaname = 'ppg_meta' AND tablename = 'table_classification';
  v_active := row_security_active('ppg.units');
  SET LOCAL row_security = off;
  v_active_off := row_security_active('ppg.units');
  SET LOCAL row_security = on;
  RESET ROLE;
  RAISE NOTICE 'RESULT|T19.i.app_unprotected_table|%|rows % (shows that the view can return rows)',
    CASE WHEN s > 0 THEN 'pass' ELSE 'fail' END, s;
  RAISE NOTICE 'RESULT|T19.i.active_app|%|normal %, with row_security off %',
    CASE WHEN v_active AND v_active_off THEN 'pass' ELSE 'fail' END, v_active, v_active_off;

  SET LOCAL ROLE ppg_owner;
  v_active := row_security_active('ppg.units');
  RESET ROLE;
  RAISE NOTICE 'RESULT|T19.i.active_owner|%|%', CASE WHEN v_active THEN 'pass' ELSE 'fail' END, v_active;
  SET LOCAL ROLE ppg_backup;
  v_active := row_security_active('ppg.units');
  RESET ROLE;
  RAISE NOTICE 'RESULT|T19.i.inactive_backup|%|%', CASE WHEN NOT v_active THEN 'pass' ELSE 'fail' END, v_active;

  -- Without FORCE the owner sees the statistics. This shows that FORCE is what hid them.
  SET LOCAL ROLE ppg_owner;
  ALTER TABLE ppg.units NO FORCE ROW LEVEL SECURITY;
  SELECT count(*) INTO u_ext FROM pg_stats_ext WHERE schemaname = 'ppg' AND tablename = 'units';
  RESET ROLE;
  RAISE NOTICE 'RESULT|T19.i.force_is_the_cause|%|rows without FORCE %',
    CASE WHEN u_ext > 0 THEN 'pass' ELSE 'fail' END, u_ext;
END $do$;
ROLLBACK;

SELECT 'RESULT|T19.i.rolled_back|'
       || CASE WHEN to_regnamespace('ppg_testctl') IS NULL
                AND NOT EXISTS (SELECT FROM pg_statistic_ext WHERE stxname IN ('f1_ext', 'ctl_ext'))
                AND NOT EXISTS (SELECT FROM ppg.units WHERE name LIKE 'F1-%')
                AND (SELECT relforcerowsecurity FROM pg_class WHERE oid = 'ppg.units'::regclass)
               THEN 'pass' ELSE 'fail' END || '|nothing is left, FORCE is set';
