-- What the D-056 check needs in the one database that PPG uses: "ppg", or in a disposable installation one test database.
-- Run as the superuser in that database. watch_role.sql runs it for "ppg"; the tests of M3 part 1 run it for PPG's test database.
-- For disposable installations only (B6_PO_DECISIONS_AND_M3_READINESS.md, questions 2 and 3). It is no migration.
DO $do$
BEGIN
  IF NOT (coalesce(current_setting('ppg.disposable_instance', true), '') = 'on'
          AND coalesce(current_setting('ppg.instance_purpose', true), '') = ''
          AND current_setting('port') <> '55432') THEN
    RAISE EXCEPTION 'PPG watcher refused: this is not a throwaway instance';
  END IF;
END $do$;

BEGIN;
-- 1. ppg_watch reads the system catalogs here. Any account that may connect can read them; the tables stay closed.
SELECT format('GRANT CONNECT ON DATABASE %I TO ppg_watch', current_database()) \gexec
-- 2. A default setting of its own, so that a change that is put back leaves a trace (see watch_role.sql).
SELECT format('ALTER ROLE ppg_watch IN DATABASE %I SET search_path = pg_catalog, pg_temp', current_database()) \gexec

-- 3. ppg_app sees whether the account ppg_watch was written again. A number, never a password or its hash. PPG notices a new password
-- with it even if the watcher says nothing or something false. A view, not a function: so no code runs with a superuser's rights,
-- which the proposed guard (save_guard.sql) would take for a way around it.
CREATE SCHEMA ppg_watch;
CREATE VIEW ppg_watch.written WITH (security_barrier) AS SELECT xmin::text AS version FROM pg_catalog.pg_authid WHERE rolname = 'ppg_watch';
GRANT USAGE ON SCHEMA ppg_watch TO ppg_app;
GRANT SELECT ON ppg_watch.written TO ppg_app;

-- 4. ppg_app reads the numbers of the log of structure changes and nothing else in it, so that PPG stops at every new one (PO-R4-10, choice A).
GRANT USAGE ON SCHEMA ppg_privileged TO ppg_app;
GRANT SELECT (id) ON ppg_privileged.ddl_log TO ppg_app;

-- 5. PostgreSQL lets every account make "large objects". That would be writing.
REVOKE EXECUTE ON FUNCTION pg_catalog.lo_creat(integer), pg_catalog.lo_create(oid), pg_catalog.lo_from_bytea(oid, bytea) FROM PUBLIC;
COMMIT;
