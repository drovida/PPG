-- B2: open a change window for ppg_migrator (ADR-001 §8.5.4 item 3, M2 under D-082). Run with psql, as the superuser in
-- "postgres"; it ends in "ppg".
-- pg-dev.ts sets the window's password just before this, as a SCRAM hash with statement logging off (§11).
-- These statements are logged: role and membership changes appear only in the privileged statement log (§8.5.2).
-- On the development instance a window is opened only with the Product Owner's approval of the migrations it runs.

DO $do$
BEGIN
  IF NOT (
       (coalesce(current_setting('ppg.instance_purpose', true), '') = 'development'
        AND coalesce(current_setting('ppg.disposable_instance', true), '') = ''
        AND current_setting('port') = '55432')
    OR (coalesce(current_setting('ppg.disposable_instance', true), '') = 'on'
        AND coalesce(current_setting('ppg.instance_purpose', true), '') = ''
        AND current_setting('port') <> '55432')) THEN
    RAISE EXCEPTION 'PPG window refused: this is neither the development instance nor a throwaway instance';
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'ppg_migrator' AND rolcanlogin)
     OR EXISTS (SELECT FROM pg_auth_members WHERE member = 'ppg_migrator'::regrole) THEN
    RAISE EXCEPTION 'PPG window refused: a window is already open (or was not closed)';
  END IF;
END $do$;

-- §3.3: no admin option, no inheritance, SET allowed.
GRANT ppg_owner, ppg_security, ppg_provisioner, ppg_audit_writer TO ppg_migrator WITH INHERIT FALSE, SET TRUE;
ALTER ROLE ppg_migrator LOGIN;

-- §8.5.3: between windows nobody may call create_user. It exists only after migration 0006.
\connect ppg
DO $do$
BEGIN
  IF to_regprocedure('ppg_admin.create_user(text,text,text,boolean)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION ppg_admin.create_user(text, text, text, boolean) TO ppg_migrator;
  END IF;
END $do$;
