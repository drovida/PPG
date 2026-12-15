-- T19 committed test data. Superuser, trial_t19.
-- Change from the ADR: it asks for many units named 'Zq-B' in Organization B, but unit
-- names are unique inside an Organization. Here 300 other Organizations have one unit
-- with that name each, and ppg.trial_item carries values that may repeat.
INSERT INTO ppg.organizations (name) SELECT 'Synthetic filler ' || n FROM generate_series(1, 300) n;
INSERT INTO ppg.units (organization_id, name)
  SELECT id, 'Zq-B' FROM ppg.organizations WHERE name LIKE 'Synthetic filler %';
INSERT INTO ppg.units (organization_id, name)
  SELECT '00000000-0000-4000-8000-00000000000b', 'B-unit-' || n FROM generate_series(1, 2000) n;
INSERT INTO ppg.trial_item (organization_id, label, amount)
  SELECT '00000000-0000-4000-8000-00000000000a', 'A-item-' || n, n FROM generate_series(1, 100) n;
INSERT INTO ppg.trial_item (organization_id, label, amount)
  SELECT '00000000-0000-4000-8000-00000000000b',
         CASE WHEN n <= 5000 THEN 'Zq-B' ELSE 'B-item-' || n END,
         CASE WHEN n <= 5000 THEN 777000 ELSE n END
  FROM generate_series(1, 9900) n;
ANALYZE ppg.units;
ANALYZE ppg.trial_item;

SELECT 'RESULT|T19.f2.statistics_exist|' || CASE WHEN count(*) = 3 THEN 'pass' ELSE 'fail' END || '|' || count(*) || ' of 3 columns'
FROM pg_stats WHERE schemaname = 'ppg'
 AND (tablename, attname) IN (('units', 'name'), ('trial_item', 'label'), ('trial_item', 'amount'));

SELECT 'RECORD|T19.f2.leakproof.' || p.proname || '|' || p.proleakproof || '|' || p.oid::regprocedure
FROM pg_proc p WHERE p.oid IN (
  'texteq(text,text)'::regprocedure, 'text_ge(text,text)'::regprocedure, 'text_lt(text,text)'::regprocedure,
  'uuid_eq(uuid,uuid)'::regprocedure, 'numeric_eq(numeric,numeric)'::regprocedure, 'numeric_gt(numeric,numeric)'::regprocedure);
