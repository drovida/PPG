-- T19(ii), and again for (iii). Run as ppg_app in trial_t19, acting for Organization A.
-- Compares the planner's row estimate for a value that only other Organizations have
-- with the estimate for a value that nobody has. A difference is a leak of information.
-- Organization A's own amounts are 1 to 100, so in every pair only hidden rows can differ.
-- psql variable "phase": before, zero or cleared.
-- Short messages only, so that a failing line cannot print a secret (F3).
\set VERBOSITY terse
\getenv token PPG_TRIAL_TOKEN
BEGIN;
SELECT set_config('ppg.session_token', :'token', true) IS NOT NULL
   AND set_config('ppg.org_id', '00000000-0000-4000-8000-00000000000a', true) IS NOT NULL
   AND set_config('trial.phase', :'phase', true) IS NOT NULL AS context_a;

DO $do$
DECLARE v record; j json; v_present numeric; v_absent numeric; v_absent2 numeric; v_hidden bigint; v_unequal text[] := '{}';
BEGIN
  SELECT count(*) INTO v_hidden FROM ppg.trial_item WHERE label = 'Zq-B';
  RAISE NOTICE 'RESULT|T19.%.rows_hidden|%|rows of other Organizations visible: %', current_setting('trial.phase'),
    CASE WHEN v_hidden = 0 THEN 'pass' ELSE 'fail' END, v_hidden;
  -- Control (F5, S2-06): each pair has a second search, of the same kind, that nobody matches.
  -- The two searches that nobody matches must get the same estimate, in every pair.
  -- If they do not, a difference in that phase proves nothing.
  FOR v IN SELECT * FROM (VALUES
    ('item_label',  'ppg.trial_item WHERE label = ''Zq-B''',  'ppg.trial_item WHERE label = ''nobody-has-this''',
                    'ppg.trial_item WHERE label = ''nor-this-one'''),
    ('item_amount', 'ppg.trial_item WHERE amount = 777000',   'ppg.trial_item WHERE amount = 777001',
                    'ppg.trial_item WHERE amount = 777002'),
    ('item_amount_over', 'ppg.trial_item WHERE amount > 500000', 'ppg.trial_item WHERE amount > 900000',
                         'ppg.trial_item WHERE amount > 950000'),
    ('item_org',    'ppg.trial_item WHERE organization_id = ''00000000-0000-4000-8000-00000000000b''',
                    'ppg.trial_item WHERE organization_id = ''00000000-0000-4000-8000-00000000000f''',
                    'ppg.trial_item WHERE organization_id = ''00000000-0000-4000-8000-00000000000e'''),
    ('unit_name',   'ppg.units WHERE name = ''Zq-B''',        'ppg.units WHERE name = ''nobody-has-this''',
                    'ppg.units WHERE name = ''nor-this-one'''),
    ('unit_name_range', 'ppg.units WHERE name >= ''B-unit-'' AND name < ''B-unit.''',
                        'ppg.units WHERE name >= ''X-unit-'' AND name < ''X-unit.''',
                        'ppg.units WHERE name >= ''Y-unit-'' AND name < ''Y-unit.'''),
    ('unit_org',    'ppg.units WHERE organization_id = ''00000000-0000-4000-8000-00000000000b''',
                    'ppg.units WHERE organization_id = ''00000000-0000-4000-8000-00000000000f''',
                    'ppg.units WHERE organization_id = ''00000000-0000-4000-8000-00000000000e''')
  ) AS t(id, q_present, q_absent, q_absent2)
  LOOP
    EXECUTE 'EXPLAIN (FORMAT JSON) SELECT * FROM ' || v.q_present INTO j;
    v_present := (j -> 0 -> 'Plan' ->> 'Plan Rows')::numeric;
    EXECUTE 'EXPLAIN (FORMAT JSON) SELECT * FROM ' || v.q_absent INTO j;
    v_absent := (j -> 0 -> 'Plan' ->> 'Plan Rows')::numeric;
    EXECUTE 'EXPLAIN (FORMAT JSON) SELECT * FROM ' || v.q_absent2 INTO j;
    v_absent2 := (j -> 0 -> 'Plan' ->> 'Plan Rows')::numeric;
    IF v_absent <> v_absent2 THEN v_unequal := v_unequal || format('%s (%s and %s)', v.id, v_absent, v_absent2); END IF;
    RAISE NOTICE 'RECORD|T19.%.%|differs=%|estimated rows: present %, absent %', current_setting('trial.phase'), v.id,
      CASE WHEN v_present <> v_absent THEN 'yes' ELSE 'no' END, v_present, v_absent;
  END LOOP;
  RAISE NOTICE 'RESULT|T19.%.control|%|pairs whose two absent searches differ: %', current_setting('trial.phase'),
    CASE WHEN cardinality(v_unequal) = 0 THEN 'pass' ELSE 'fail' END, COALESCE(NULLIF(array_to_string(v_unequal, ', '), ''), 'none');
END $do$;

-- One ordinary query, to see whether plans get worse.
EXPLAIN SELECT * FROM ppg.trial_item WHERE label = 'A-item-5';
ROLLBACK;
