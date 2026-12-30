-- Put the statistics settings back and check them. Superuser, trial_t19.
ALTER TABLE ppg.units      ALTER COLUMN name   SET STATISTICS -1;
ALTER TABLE ppg.trial_item ALTER COLUMN label  SET STATISTICS -1;
ALTER TABLE ppg.trial_item ALTER COLUMN amount SET STATISTICS -1;
ANALYZE ppg.units;
ANALYZE ppg.trial_item;

SELECT 'RESULT|T19.cleanup|' || CASE WHEN count(*) = 0 THEN 'pass' ELSE 'fail' END || '|' || count(*) || ' columns not at the default'
FROM pg_attribute WHERE attrelid IN ('ppg.units'::regclass, 'ppg.trial_item'::regclass)
 AND attnum > 0 AND coalesce(attstattarget, -1) <> -1;
