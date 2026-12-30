-- PROPOSED, NOT APPROVED: the account of the database watcher (scripts/pg-watch.ts). Run as the superuser in "postgres".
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
CREATE ROLE ppg_watch LOGIN INHERIT CONNECTION LIMIT 13; -- 5 for the watcher, 3 for a proposed baseline beside it, 5 for a watcher that was just ended
-- 1. The 24 settings PostgreSQL hides from an ordinary account. Settings only, no data.
GRANT pg_read_all_settings TO ppg_watch WITH INHERIT TRUE, SET FALSE;
-- 2. The system catalogs of ppg. Any account that may connect can read them; the tables stay closed.
GRANT CONNECT ON DATABASE ppg TO ppg_watch;
-- 3. That a role or its password was written again, never the password hash.
GRANT SELECT (rolname, xmin) ON pg_catalog.pg_authid TO ppg_watch;
-- 4. Who is connected, without pg_read_all_stats: that role would also show the text of everybody's statements.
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
COMMIT;
