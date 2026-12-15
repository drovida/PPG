-- T19(iii), first half: switch statistics off for the sensitive columns. Superuser, trial_t19.
ALTER TABLE ppg.units      ALTER COLUMN name   SET STATISTICS 0;
ALTER TABLE ppg.trial_item ALTER COLUMN label  SET STATISTICS 0;
ALTER TABLE ppg.trial_item ALTER COLUMN amount SET STATISTICS 0;
ANALYZE ppg.units;
ANALYZE ppg.trial_item;

-- The ADR expects the old statistics to be gone. The PostgreSQL 18 source suggests that
-- ANALYZE only skips the column, so old values may stay. Recorded, not judged.
SELECT 'RECORD|T19.iii.old_statistics_left|' || count(*) || ' of 3 columns|after SET STATISTICS 0 and ANALYZE'
FROM pg_stats WHERE schemaname = 'ppg'
 AND (tablename, attname) IN (('units', 'name'), ('trial_item', 'label'), ('trial_item', 'amount'));
