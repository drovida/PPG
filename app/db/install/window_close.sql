-- B2: close the change window (ADR-001 §8.5.4 item 3). Run with psql, as the superuser in "postgres"; it ends in "ppg".
-- Order as the ADR gives it: no login, end the remaining migrator sessions and confirm none is left,
-- take the memberships away (M2), and remove the window's password, so the next window needs a new one.
-- Safe to run again on a window that is already closed.

ALTER ROLE ppg_migrator NOLOGIN;
-- A loop, not "WHERE usename = ... AND pg_terminate_backend(pid)": the planner may run the function before
-- the filter and end every session (seen in the B2 test on a throwaway instance, 16 Dec 2026).
-- Waits up to 5 seconds for each session to end.
DO $do$
DECLARE p integer;
BEGIN
  FOR p IN SELECT pid FROM pg_stat_activity WHERE usename = 'ppg_migrator' AND pid <> pg_backend_pid() LOOP
    PERFORM pg_terminate_backend(p, 5000);
  END LOOP;
  -- The session list is a snapshot taken once per transaction; take a fresh one before checking.
  PERFORM pg_stat_clear_snapshot();
  IF EXISTS (SELECT FROM pg_stat_activity WHERE usename = 'ppg_migrator') THEN
    RAISE EXCEPTION 'PPG window not closed: a ppg_migrator session is still running';
  END IF;
END $do$;
REVOKE ppg_owner, ppg_security, ppg_provisioner, ppg_audit_writer FROM ppg_migrator;
ALTER ROLE ppg_migrator PASSWORD NULL;

-- §8.5.3: the right to call create_user (migration 0006) goes too. Only if it is there, so that a window without it
-- leaves no line in the change log.
\connect ppg
DO $do$
BEGIN
  IF EXISTS (SELECT FROM pg_proc p, aclexplode(p.proacl) a
             WHERE p.oid = to_regprocedure('ppg_admin.create_user(text,text,text,boolean)') AND a.grantee = 'ppg_migrator'::regrole) THEN
    REVOKE EXECUTE ON FUNCTION ppg_admin.create_user(text, text, text, boolean) FROM ppg_migrator;
  END IF;
END $do$;
