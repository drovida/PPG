-- OI-017 local trial. Run once, as the superuser, in the database "postgres".
-- Creates the roles and three empty databases inside the disposable instance.
-- No role has a password: the server accepts only the signed-in Windows user (plan 3.2).
-- Stop before the session token is used if the server could write statements to its log (F3),
-- or if a command could run on without the runner (plan 3.1).
DO $do$
BEGIN
  IF current_setting('log_min_error_statement') <> 'panic' OR current_setting('log_statement') <> 'none'
     OR current_setting('log_min_duration_statement') <> '-1' OR current_setting('log_min_duration_sample') <> '-1'
     OR current_setting('statement_timeout') <> '2min' THEN
    RAISE EXCEPTION 'the server settings are not those of the plan';
  END IF;
END $do$;

CREATE ROLE ppg_owner        NOLOGIN NOINHERIT;
CREATE ROLE ppg_security     NOLOGIN NOINHERIT;
CREATE ROLE ppg_provisioner  NOLOGIN NOINHERIT;
CREATE ROLE ppg_audit_writer NOLOGIN NOINHERIT;
CREATE ROLE ppg_ddl_logger   NOLOGIN NOINHERIT;
CREATE ROLE ppg_app          LOGIN   NOINHERIT;
-- The design gives ppg_backup a login. The trial only uses SET ROLE, so it has none here.
CREATE ROLE ppg_backup       NOLOGIN INHERIT BYPASSRLS;
GRANT pg_read_all_data TO ppg_backup;

CREATE DATABASE trial_t25         TEMPLATE template0;
CREATE DATABASE trial_t25_restore TEMPLATE template0;
CREATE DATABASE trial_t19         TEMPLATE template0;
REVOKE ALL ON DATABASE trial_t25, trial_t25_restore, trial_t19, postgres, template1 FROM PUBLIC;
GRANT CONNECT ON DATABASE trial_t19 TO ppg_app;
