-- T19(iii), second half: remove statistics collected earlier. Superuser, trial_t19.
-- pg_clear_attribute_stats() needs PostgreSQL 18 or later.
SELECT pg_clear_attribute_stats('ppg', 'units', 'name', false);
SELECT pg_clear_attribute_stats('ppg', 'trial_item', 'label', false);
SELECT pg_clear_attribute_stats('ppg', 'trial_item', 'amount', false);

SELECT 'RESULT|T19.iii.cleared|' || CASE WHEN count(*) = 0 THEN 'pass' ELSE 'fail' END || '|' || count(*) || ' columns still have statistics'
FROM pg_stats WHERE schemaname = 'ppg'
 AND (tablename, attname) IN (('units', 'name'), ('trial_item', 'label'), ('trial_item', 'amount'));
