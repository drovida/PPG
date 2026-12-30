-- T25(6), item 8: owner, rights and event triggers after pg_dump and pg_restore.
-- Run as the superuser in trial_t25_restore.
SELECT 'RESULT|T25.6.restore_function|'
       || CASE WHEN r.rolname = 'ppg_ddl_logger' AND p.prosecdef
                AND p.proconfig = ARRAY['search_path=pg_catalog, pg_temp']
                AND NOT EXISTS (SELECT FROM aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a WHERE a.grantee = 0)
               THEN 'pass' ELSE 'fail' END || '|owner ' || r.rolname || ', definer ' || p.prosecdef
FROM pg_proc p JOIN pg_roles r ON r.oid = p.proowner
WHERE p.oid = 'ppg_privileged.log_ddl()'::regprocedure;

SELECT 'RESULT|T25.6.restore_event_triggers|' || CASE WHEN count(*) = 2 THEN 'pass' ELSE 'fail' END
       || '|' || count(*) || ' enabled'
FROM pg_event_trigger WHERE evtname IN ('ppg_ddl_end', 'ppg_ddl_drop') AND evtenabled = 'O';

SELECT coalesce(max(id), 0) AS mark FROM ppg_privileged.ddl_log \gset
SET ROLE ppg_owner;
CREATE POLICY t25_restored ON ppg.units FOR SELECT TO ppg_app USING (true);
RESET ROLE;
SELECT 'RESULT|T25.6.restore_logging|' || CASE WHEN count(*) = 1 THEN 'pass' ELSE 'fail' END || '|rows ' || count(*)
FROM ppg_privileged.ddl_log WHERE id > :mark AND object_identity = 't25_restored on ppg.units';
