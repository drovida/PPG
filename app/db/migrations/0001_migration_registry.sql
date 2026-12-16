-- 0001: the migration registry, one row per applied migration (B2). Written only by the migration runner.
-- Owned by ppg_owner like every table in its schemas (§3.4); no other role is granted anything on it.
-- ppg_backup reads it through pg_read_all_data.
SET LOCAL ROLE ppg_owner;

CREATE TABLE ppg_meta.schema_migrations (
  name       text PRIMARY KEY CHECK (name ~ '^[0-9]{4}_[a-z0-9_]+\.sql$'),
  sha256     text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  applied_at timestamptz NOT NULL DEFAULT now(),
  applied_by text NOT NULL
);

-- §8.3 (D17): deterrence and detection.
CREATE TRIGGER schema_migrations_deny_truncate BEFORE TRUNCATE ON ppg_meta.schema_migrations
  FOR EACH STATEMENT EXECUTE FUNCTION ppg_privileged.deny_truncate();

RESET ROLE;
