-- B1, part 1 of 2: cluster-wide setup (ADR-001 §12 step 1). Run once, as the superuser, in database "postgres".
-- Roles §3.1 and §3.3, database permissions §3.2a, logging §11 and §8.3, ppg_app settings §10.
-- Not one transaction (ALTER SYSTEM can't run in one). It stops at the first error and is never rerun:
-- CREATE ROLE fails if a role exists, so a second run changes nothing.

-- Only the development instance or a throwaway instance (§14.1), never a pilot or production one.
DO $do$
BEGIN
  IF NOT (
       (coalesce(current_setting('ppg.instance_purpose', true), '') = 'development'
        AND coalesce(current_setting('ppg.disposable_instance', true), '') = ''
        AND current_setting('port') = '55432')
    OR (coalesce(current_setting('ppg.disposable_instance', true), '') = 'on'
        AND coalesce(current_setting('ppg.instance_purpose', true), '') = ''
        AND current_setting('port') <> '55432')) THEN
    RAISE EXCEPTION 'PPG setup refused: this is neither the development instance nor a throwaway instance';
  END IF;
END $do$;

-- §3.1. NOINHERIT: a role holds no rights passively through a later membership (§3.3).
CREATE ROLE ppg_owner        NOLOGIN NOINHERIT;
CREATE ROLE ppg_security     NOLOGIN NOINHERIT;
CREATE ROLE ppg_provisioner  NOLOGIN NOINHERIT;
CREATE ROLE ppg_audit_writer NOLOGIN NOINHERIT;
CREATE ROLE ppg_ddl_logger   NOLOGIN NOINHERIT;   -- design L (D-071): owns log_ddl() only
CREATE ROLE ppg_app          LOGIN   NOINHERIT;   -- no CONNECTION LIMIT in development (D-088)
CREATE ROLE ppg_login        LOGIN   NOINHERIT;   -- signing in and the last step of signing out, nothing else (PO-R4-08)
-- M2 (D-082): between change windows the migrator has no login and no memberships.
-- A window grants them and the window's close takes them away again (B2, §8.5.4).
CREATE ROLE ppg_migrator     NOLOGIN NOINHERIT;
-- Backup controls are still OPEN (D9). It gets its §3.1 attributes; with no password it can't log in yet.
CREATE ROLE ppg_backup       LOGIN   INHERIT BYPASSRLS;
GRANT pg_read_all_data TO ppg_backup WITH INHERIT TRUE;
-- No role gets a password here. Passwords are set later as SCRAM hashes with logging off (§11).

-- §10. Timeouts: development values, D-103. Defaults for a well-behaved application, not limits (§5.1).
ALTER ROLE ppg_app SET default_transaction_isolation = 'read committed';
ALTER ROLE ppg_app SET statement_timeout = '5s';
ALTER ROLE ppg_app SET idle_in_transaction_session_timeout = '10s';
ALTER ROLE ppg_app SET transaction_timeout = '15s';
-- The same values for ppg_login (PO-R4-09).
ALTER ROLE ppg_login SET default_transaction_isolation = 'read committed';
ALTER ROLE ppg_login SET statement_timeout = '5s';
ALTER ROLE ppg_login SET idle_in_transaction_session_timeout = '10s';
ALTER ROLE ppg_login SET transaction_timeout = '15s';
-- §8.3: every statement by the privileged roles is logged, data changes included.
ALTER ROLE ppg_migrator SET log_statement = 'all';
ALTER ROLE ppg_backup   SET log_statement = 'all';
ALTER ROLE postgres     SET log_statement = 'all';

-- §3.2a: owned by postgres; PUBLIC loses CONNECT, CREATE and TEMPORARY.
CREATE DATABASE ppg OWNER postgres TEMPLATE template0;
REVOKE ALL ON DATABASE ppg FROM PUBLIC;
GRANT CONNECT ON DATABASE ppg TO ppg_app, ppg_login, ppg_migrator, ppg_backup;

-- §11: no parameter values, short errors, connections logged, English messages, no auto_explain.
ALTER SYSTEM SET log_statement = 'ddl';
ALTER SYSTEM SET log_parameter_max_length = 0;
ALTER SYSTEM SET log_parameter_max_length_on_error = 0;
ALTER SYSTEM SET log_error_verbosity = 'terse';
ALTER SYSTEM SET log_connections = 'on';
ALTER SYSTEM SET log_disconnections = 'on';
ALTER SYSTEM SET lc_messages = 'C';
-- Not named by the ADR: the user and database on each line, so the privileged log shows who did what.
ALTER SYSTEM SET log_line_prefix = '%m [%p] %u@%d ';
SELECT pg_reload_conf();
