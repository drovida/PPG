-- The account of the database watcher (scripts/pg-watch.ts). Run as the superuser in "postgres"; its last parts change to "template1" and "ppg".
-- For disposable installations only, under the Product Owner's seven conditions of 30 December 2026 (B6_PO_DECISIONS_AND_M3_READINESS.md).
-- It refuses the development instance: a new account, a new right on ppg and two new pg_hba lines change ADR-001 §3.1,
-- §3.2a and §3.2c, and need the Product Owner's approval first. pg-watch-test.ts runs it on a throwaway instance.
DO $do$
BEGIN
  IF NOT (coalesce(current_setting('ppg.disposable_instance', true), '') = 'on'
          AND coalesce(current_setting('ppg.instance_purpose', true), '') = ''
          AND current_setting('port') <> '55432') THEN
    RAISE EXCEPTION 'PPG watcher refused: this is not a throwaway instance';
  END IF;
END $do$;

BEGIN;
-- Not a superuser, no BYPASSRLS, no table of ppg, no write right. Its password is set separately, as a SCRAM hash.
-- The limit is exactly what the watcher holds all the time (SLOTS in pg-watch.ts). So while it runs, PostgreSQL itself refuses everybody else
-- who signs in with this password, also for a moment. If one of the six is missing, the watcher isn't clear.
CREATE ROLE ppg_watch LOGIN INHERIT CONNECTION LIMIT 6;
-- PostgreSQL lets every account change its own password and default settings. One setting of its own in every place where it may sign in,
-- so that a change that is put back leaves a trace: without a row there would be nothing to compare.
ALTER ROLE ppg_watch SET search_path = pg_catalog, pg_temp;
ALTER ROLE ppg_watch IN DATABASE postgres SET search_path = pg_catalog, pg_temp;
ALTER ROLE ppg_watch IN DATABASE template1 SET search_path = pg_catalog, pg_temp;
-- 1. The 24 settings PostgreSQL hides from an ordinary account. Settings only, no data.
GRANT pg_read_all_settings TO ppg_watch WITH INHERIT TRUE, SET FALSE;
-- 2. That a role or its password was written again, never the password hash.
GRANT SELECT (rolname, xmin) ON pg_catalog.pg_authid TO ppg_watch;
-- 3. Who is connected, without pg_read_all_stats: that role would also show the text of everybody's statements.
CREATE SCHEMA ppg_watch;
-- superuser: is one, or may become one (SET ROLE); null if the account can't be determined, for example because it was dropped.
-- badge: a fingerprint of the application name, never the name itself.
CREATE FUNCTION ppg_watch.sessions()
RETURNS TABLE (pid integer, account text, db text, address text, kind text, started timestamptz, superuser boolean, starting boolean, badge text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $fn$
  SELECT a.pid, a.usename::text, a.datname::text, host(a.client_addr), a.backend_type, a.backend_start,
    CASE WHEN a.usename IS NOT NULL THEN EXISTS (SELECT FROM pg_roles s WHERE s.rolsuper AND pg_has_role(a.usesysid, s.oid, 'MEMBER')) END,
    coalesce(a.state = 'starting', false), encode(sha256(convert_to(a.application_name, 'UTF8')), 'hex')
  FROM pg_stat_activity a WHERE a.pid <> pg_backend_pid()
$fn$;
REVOKE ALL ON FUNCTION ppg_watch.sessions() FROM PUBLIC;
GRANT USAGE ON SCHEMA ppg_watch TO ppg_watch;
GRANT EXECUTE ON FUNCTION ppg_watch.sessions() TO ppg_watch;
-- 4. What PostgreSQL gives to everybody, and ppg_watch must not have: temporary tables, and "large objects" in every database.
REVOKE TEMPORARY ON DATABASE postgres, template1 FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION pg_catalog.lo_creat(integer), pg_catalog.lo_create(oid), pg_catalog.lo_from_bytea(oid, bytea) FROM PUBLIC;
COMMIT;
\connect template1
REVOKE EXECUTE ON FUNCTION pg_catalog.lo_creat(integer), pg_catalog.lo_create(oid), pg_catalog.lo_from_bytea(oid, bytea) FROM PUBLIC;
\connect ppg
\ir watch_database.sql
