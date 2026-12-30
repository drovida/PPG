-- Is the trial design really isolating Organizations? Run as ppg_app in trial_t19.
-- If any line here fails, the runner stops: later results would mean nothing.
-- Short messages only, so that a failing line cannot print a secret (F3).
\set VERBOSITY terse
\getenv token PPG_TRIAL_TOKEN
SELECT 'RESULT|SETUP.login_role|' || CASE WHEN session_user = 'ppg_app' AND NOT rolsuper AND NOT rolbypassrls
       THEN 'pass' ELSE 'fail' END || '|' || session_user FROM pg_roles WHERE rolname = current_user;
SELECT 'RESULT|SETUP.no_context|' || CASE WHEN count(*) = 0 THEN 'pass' ELSE 'fail' END || '|rows ' || count(*) FROM ppg.units;

BEGIN;
SELECT set_config('ppg.session_token', :'token', true) IS NOT NULL
   AND set_config('ppg.org_id', '00000000-0000-4000-8000-00000000000a', true) IS NOT NULL AS context_a;
SELECT 'RESULT|SETUP.own_rows|' || CASE WHEN count(*) = 3 THEN 'pass' ELSE 'fail' END || '|rows ' || count(*) FROM ppg.units;
SELECT 'RESULT|SETUP.other_rows|' || CASE WHEN count(*) = 0 THEN 'pass' ELSE 'fail' END || '|rows ' || count(*)
FROM ppg.units WHERE organization_id = '00000000-0000-4000-8000-00000000000b';
DO $do$
DECLARE v_state text := 'not blocked';
BEGIN
  BEGIN
    INSERT INTO ppg.units (organization_id, name) VALUES ('00000000-0000-4000-8000-00000000000b', 'intruder');
  EXCEPTION WHEN OTHERS THEN v_state := SQLSTATE;
  END;
  RAISE NOTICE 'RESULT|SETUP.other_insert|%|%', CASE WHEN v_state = '42501' THEN 'pass' ELSE 'fail' END, v_state;
  v_state := 'not blocked';
  BEGIN
    EXECUTE 'SET LOCAL ROLE ppg_ddl_logger';
  EXCEPTION WHEN OTHERS THEN v_state := SQLSTATE;
  END;
  RAISE NOTICE 'RESULT|SETUP.no_role_switch|%|%', CASE WHEN v_state = '42501' THEN 'pass' ELSE 'fail' END, v_state;
END $do$;
ROLLBACK;

BEGIN;
SELECT set_config('ppg.session_token', :'token', true) IS NOT NULL
   AND set_config('ppg.org_id', '00000000-0000-4000-8000-00000000000b', true) IS NOT NULL AS context_b;
SELECT 'RESULT|SETUP.not_member|' || CASE WHEN count(*) = 0 THEN 'pass' ELSE 'fail' END || '|rows ' || count(*) FROM ppg.units;
ROLLBACK;
