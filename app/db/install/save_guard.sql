-- The guard at the end of every save (Decision 1, for B6). Accepted by the Product Owner on 1 January 2027 for disposable test
-- installations with made-up data only; what was added since (lock 3) isn't accepted yet. Run as the superuser in PPG's database; for the
-- development instance it would be a reviewed migration, and it isn't one. scripts/pg-watch.ts holds the three locks it asks about,
-- src/postgres.ts asks for every save, scripts/pg-guard-test.ts tests it with PPG itself.
--
-- PostgreSQL runs it by itself when a transaction that wrote a row wants to commit, whatever program or command wrote it. It
-- refuses the save unless PPG asked the watcher during the last half second, and the watcher itself looked during the last half
-- second and found everything clear. And the save has to show that PPG makes it, not another program that knows PPG's password.
-- Lock 1: the watcher holds it alone while it looks, a save holds it with others until it is over. So no save ends during a look.
-- Lock 2: the watcher holds it only while its last look was clear and PPG serves. Its second number is the time of that look by
-- PostgreSQL's own clock, in milliseconds. It vanishes with the watcher's connection, and it grows too old when the watcher hangs.
-- Lock 3: held together with lock 2. Its number is a part of the fingerprint of PPG's first question to the watcher (the ticket), a
-- random text that only the running PPG and the watcher know. Everybody may see the number; nobody can find the text that gives it.
--
-- What it can't do: it doesn't protect itself. The owner of the tables and a superuser can switch it off, change or remove it, and
-- then it refuses nothing. The watcher sees that at its next quick look and PPG stops. PostgreSQL's very last step, writing the
-- save to the disk, can't be interrupted. If that takes longer than a second, the watcher reports that it can't hold up the saves,
-- and lists them. The guard sees rows only, so the right to make large objects, which PostgreSQL gives to everybody, is taken away below.
DO $do$
BEGIN
  IF NOT (coalesce(current_setting('ppg.disposable_instance', true), '') = 'on'
          AND coalesce(current_setting('ppg.instance_purpose', true), '') = ''
          AND current_setting('port') <> '55432') THEN
    RAISE EXCEPTION 'PPG save guard refused: this is not a throwaway instance';
  END IF;
END $do$;

BEGIN;
CREATE SCHEMA ppg_guard AUTHORIZATION ppg_owner;
CREATE FUNCTION ppg_guard.save_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $fn$
DECLARE
  v_asked timestamptz := nullif(current_setting('ppg.asked', true), '')::timestamptz;
  v_ticket bigint := ('x' || left(encode(sha256(convert_to(coalesce(current_setting('ppg.ticket', true), ''), 'UTF8')), 'hex'), 16))::bit(64)::bigint;
  v_clear boolean;
  v_ours boolean;
BEGIN
  -- From here PostgreSQL itself ends the transaction after half a second. A limit that already runs keeps its old end when only
  -- its value is changed, so it is switched off first. Whether one runs can't be read: its value may stand there without it.
  PERFORM set_config('transaction_timeout', '0', true);
  PERFORM set_config('transaction_timeout', '500ms', true);
  -- Only at COMMIT itself, because then no command can follow. SET CONSTRAINTS could bring this check forward, lift the limit
  -- again and save much later.
  IF coalesce(current_query(), '') !~* '^\s*commit\s*;?\s*$' OR v_asked IS NULL OR clock_timestamp() < v_asked OR clock_timestamp() - v_asked > interval '500 ms' THEN
    RAISE EXCEPTION 'save_not_checked' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock_shared(7300118, 1);
  -- Whose lock it is counts too: PPG's own account can't take the watcher's place.
  -- The time starts again at 0 every 24.8 days, hence the second %. objsubid: 2 for a lock with two numbers, 1 for one with a single long number.
  SELECT bool_or(l.objsubid = 2 AND l.classid = 7300119 AND ((extract(epoch FROM clock_timestamp()) * 1000)::bigint % 2147483647 - l.objid::bigint + 2147483647) % 2147483647 <= 500),
      bool_or(l.objsubid = 1 AND ((l.classid::bigint << 32) | l.objid::bigint) = v_ticket)
    INTO v_clear, v_ours FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
    WHERE l.locktype = 'advisory' AND l.database = (SELECT d.oid FROM pg_database d WHERE d.datname = current_database())
      AND l.mode = 'ExclusiveLock' AND l.granted AND a.usename = 'ppg_watch';
  IF v_clear IS NOT TRUE THEN
    RAISE EXCEPTION 'watcher_not_clear' USING ERRCODE = '42501';
  ELSIF v_ours IS NOT TRUE THEN
    RAISE EXCEPTION 'save_not_from_ppg' USING ERRCODE = '42501';
  END IF;
  RETURN NULL;
END $fn$;
ALTER FUNCTION ppg_guard.save_guard() OWNER TO ppg_owner;
REVOKE ALL ON FUNCTION ppg_guard.save_guard() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION pg_catalog.lo_creat(integer), pg_catalog.lo_create(oid), pg_catalog.lo_from_bytea(oid, bytea) FROM PUBLIC;

-- Every table without the guard, complete and switched on, and which of PPG's accounts may write it. No account may stand there.
-- Left out: superusers, PostgreSQL's own roles, and the three accounts that work only during maintenance or on its own log.
CREATE VIEW ppg_guard.unguarded_tables AS
  SELECT c.oid::regclass AS relation,
    (SELECT string_agg(r.rolname, ', ' ORDER BY r.rolname) FROM pg_roles r
     WHERE NOT r.rolsuper AND r.rolname !~ '^pg_' AND r.rolname NOT IN ('ppg_owner', 'ppg_migrator', 'ppg_ddl_logger')
       AND (has_any_column_privilege(r.oid, c.oid, 'INSERT, UPDATE') OR has_table_privilege(r.oid, c.oid, 'DELETE'))) AS writers
  FROM pg_class c
  WHERE c.relkind IN ('r', 'p') AND c.relnamespace::regnamespace::text !~ '^(pg_|information_schema)'
    AND NOT EXISTS (SELECT FROM pg_trigger t WHERE t.tgrelid = c.oid AND t.tgfoid = 'ppg_guard.save_guard()'::regprocedure
      AND t.tgtype = 29 -- after every row that is inserted, updated or deleted
      AND t.tgdeferrable AND t.tginitdeferred AND t.tgenabled = 'A' AND t.tgqual IS NULL AND t.tgattr = '');
ALTER VIEW ppg_guard.unguarded_tables OWNER TO ppg_owner;

-- Every way I know in which one of PPG's accounts could save something that the guard doesn't see. It has to be empty: with
-- "--guarded" the watcher is never clear and proposes no baseline while there is a line, whoever approved the change that made it.
-- "outside": superusers and the roles whose rights unguarded_tables leaves out. What runs as one of them, or may become one, counts.
CREATE VIEW ppg_guard.ways_around AS
WITH a AS (SELECT oid, rolname, rolcanlogin FROM pg_roles WHERE NOT rolsuper AND rolname !~ '^pg_' AND rolname NOT IN ('ppg_owner', 'ppg_migrator', 'ppg_ddl_logger')),
outside AS (SELECT oid, rolname FROM pg_roles r WHERE NOT EXISTS (SELECT FROM a WHERE a.oid = r.oid)
  AND rolname NOT IN ('pg_read_all_data', 'pg_read_all_settings', 'pg_read_all_stats', 'pg_stat_scan_tables', 'pg_monitor', 'pg_read_server_files')),
rel AS (SELECT oid, oid::regclass::text AS name, relkind, relowner FROM pg_class WHERE relnamespace::regnamespace::text !~ '^(pg_|information_schema)')
  SELECT writers AS account, format('it may change rows of %s, which has no complete guard', relation) AS way FROM ppg_guard.unguarded_tables WHERE writers IS NOT NULL
UNION ALL SELECT a.rolname, format('it may empty %s with TRUNCATE', name) FROM a, rel WHERE relkind IN ('r', 'p') AND has_table_privilege(a.oid, rel.oid, 'TRUNCATE')
UNION ALL SELECT a.rolname, format('it may change rows through %s, which is no table and can''t have the guard', name) FROM a, rel
  WHERE relkind IN ('v', 'm', 'f') AND (has_any_column_privilege(a.oid, rel.oid, 'INSERT, UPDATE') OR has_table_privilege(a.oid, rel.oid, 'DELETE'))
UNION ALL SELECT a.rolname, format('it may change the counter %s', name) FROM a, rel WHERE relkind = 'S' AND has_sequence_privilege(a.oid, rel.oid, 'USAGE, UPDATE')
UNION ALL SELECT a.rolname, format('%s belongs to it', name) FROM a JOIN rel ON relowner = a.oid
UNION ALL SELECT a.rolname, format('it may make objects in the schema %s', n.nspname) FROM a, pg_namespace n WHERE n.nspname !~ '^pg_(toast_)?temp_' AND has_schema_privilege(a.oid, n.oid, 'CREATE')
UNION ALL SELECT a.rolname, 'it may make schemas or temporary tables' FROM a WHERE has_database_privilege(a.oid, current_database(), 'CREATE, TEMP')
UNION ALL SELECT a.rolname, format('it may run %s, which works with the rights of %s', p.oid::regprocedure, o.rolname) FROM a, pg_proc p JOIN outside o ON o.oid = p.proowner
  WHERE p.prosecdef AND has_function_privilege(a.oid, p.oid, 'EXECUTE')
UNION ALL SELECT 'every account', format('a trigger on %s runs %s with the rights of %s', t.tgrelid::regclass, p.oid::regprocedure, o.rolname) FROM pg_trigger t JOIN pg_proc p ON p.oid = t.tgfoid JOIN outside o ON o.oid = p.proowner
  WHERE p.prosecdef AND p.oid <> 'ppg_guard.save_guard()'::regprocedure
UNION ALL SELECT a.rolname, format('it may make large objects with %s', p.oid::regprocedure) FROM a, pg_proc p
  WHERE p.pronamespace = 'pg_catalog'::regnamespace AND p.proname IN ('lo_creat', 'lo_create', 'lo_from_bytea', 'lo_import') AND has_function_privilege(a.oid, p.oid, 'EXECUTE')
UNION ALL SELECT 'every account', 'there is a large object' WHERE EXISTS (SELECT FROM pg_largeobject_metadata)
UNION ALL SELECT a.rolname, format('it may act as %s', o.rolname) FROM a, outside o WHERE a.rolcanlogin AND pg_has_role(a.oid, o.oid, 'MEMBER')
UNION ALL SELECT coalesce(a.rolname, 'every account'), format('it may change the setting %s', p.parname) FROM pg_parameter_acl p, aclexplode(p.paracl) x LEFT JOIN a ON a.oid = x.grantee WHERE x.grantee = 0 OR a.oid IS NOT NULL;
ALTER VIEW ppg_guard.ways_around OWNER TO ppg_owner;
GRANT USAGE ON SCHEMA ppg_guard TO ppg_watch;
GRANT SELECT ON ppg_guard.ways_around TO ppg_watch;

DO $do$
DECLARE t regclass;
BEGIN
  FOR t IN SELECT relation FROM ppg_guard.unguarded_tables WHERE writers IS NOT NULL LOOP
    EXECUTE format('CREATE CONSTRAINT TRIGGER save_guard AFTER INSERT OR UPDATE OR DELETE ON %s DEFERRABLE INITIALLY DEFERRED
      FOR EACH ROW EXECUTE FUNCTION ppg_guard.save_guard()', t);
    EXECUTE format('ALTER TABLE %s ENABLE ALWAYS TRIGGER save_guard', t);
  END LOOP;
END $do$;
COMMIT;
