-- B2: runs before every migration, in the migration's own transaction, as ppg_migrator (pg-dev.ts migrate).
-- One run at a time, and never the same migration twice.
SET LOCAL ROLE ppg_owner;
SELECT pg_advisory_xact_lock(7300117);
SELECT set_config('ppg_migration.name', :'name', true);
DO $do$
BEGIN
  IF to_regclass('ppg_meta.schema_migrations') IS NOT NULL THEN
    IF EXISTS (SELECT FROM ppg_meta.schema_migrations WHERE name = current_setting('ppg_migration.name')) THEN
      RAISE EXCEPTION 'migration % was already applied', current_setting('ppg_migration.name');
    END IF;
  END IF;
END $do$;
-- The migration starts as ppg_migrator and switches role itself (§7.3).
RESET ROLE;
