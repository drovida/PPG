-- T19(v): table sizes and activity counters that ppg_app can see. Run as ppg_app in trial_t19.
SELECT 'RECORD|T19.v.size_' || relname || '|' || reltuples || ' rows|' || relpages || ' pages'
FROM pg_class WHERE oid IN ('ppg.units'::regclass, 'ppg.trial_item'::regclass);

SELECT 'RECORD|T19.v.counters|' || count(*) || ' tables|live rows ' || coalesce(sum(n_live_tup), 0)
       || ', inserted ' || coalesce(sum(n_tup_ins), 0)
FROM pg_stat_user_tables WHERE schemaname = 'ppg' AND relname IN ('units', 'trial_item');
