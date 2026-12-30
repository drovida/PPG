-- T19(ii) and (iii), the matched comparison (S3-02). Superuser, trial_t19, right after
-- 34_t19_estimates.sql, in the phases "before" and "cleared".
-- Each search is estimated twice as ppg_app, acting for Organization A: once with the real data,
-- and once after only the hidden rows of other Organizations were changed so that no search
-- matches them, keeping the same number of rows and the same frequencies. Everything is undone.
-- The searches and Organization A's rows stay the same, so a different estimate can come only
-- from hidden data. Searches on Organization A's own rows are the control: they must not change.
-- Not in the phase "zero": old statistics stay there whatever the data, so this would show nothing.
-- The rolled-back changes leave old row versions, so T19(v) sizes and counters include them.
\set VERBOSITY terse
\getenv token PPG_TRIAL_TOKEN
BEGIN;
SELECT set_config('ppg.session_token', :'token', true) IS NOT NULL
   AND set_config('ppg.org_id', '00000000-0000-4000-8000-00000000000a', true) IS NOT NULL
   AND set_config('trial.phase', :'phase', true) IS NOT NULL
   AND set_config('trial.searches', $s$[
  ["item_label",       "ppg.trial_item WHERE label = 'Zq-B'"],
  ["item_amount",      "ppg.trial_item WHERE amount = 777000"],
  ["item_amount_over", "ppg.trial_item WHERE amount > 500000"],
  ["item_org",         "ppg.trial_item WHERE organization_id = '00000000-0000-4000-8000-00000000000b'"],
  ["unit_name",        "ppg.units WHERE name = 'Zq-B'"],
  ["unit_name_range",  "ppg.units WHERE name >= 'B-unit-' AND name < 'B-unit.'"],
  ["unit_org",         "ppg.units WHERE organization_id = '00000000-0000-4000-8000-00000000000b'"],
  ["control_item_label",       "ppg.trial_item WHERE label = 'A-item-5'"],
  ["control_item_amount",      "ppg.trial_item WHERE amount = 5"],
  ["control_item_amount_under", "ppg.trial_item WHERE amount < 50"],
  ["control_item_org",         "ppg.trial_item WHERE organization_id = '00000000-0000-4000-8000-00000000000a'"],
  ["control_unit_name",        "ppg.units WHERE name = 'A-unit-1'"],
  ["control_unit_name_range",  "ppg.units WHERE name >= 'A-unit-' AND name < 'A-unit.'"],
  ["control_unit_org",         "ppg.units WHERE organization_id = '00000000-0000-4000-8000-00000000000a'"]
]$s$, true) IS NOT NULL AS context_a;

-- 1. Estimates with the real data.
SET LOCAL ROLE ppg_app;
DO $do$
DECLARE s json; j json; v_real jsonb := '{}';
BEGIN
  FOR s IN SELECT * FROM json_array_elements(current_setting('trial.searches')::json) LOOP
    EXECUTE 'EXPLAIN (FORMAT JSON) SELECT * FROM ' || (s ->> 1) INTO j;
    v_real := v_real || jsonb_build_object(s ->> 0, (j -> 0 -> 'Plan' ->> 'Plan Rows')::numeric);
  END LOOP;
  PERFORM set_config('trial.real', v_real::text, true);
END $do$;
RESET ROLE;

-- 2. Change only the hidden rows: Organization B's rows move to Organization C, and the
-- searched values get other values that occur nowhere else, as often as before.
-- First count, so that the check below proves the new values were unused and are now exactly
-- as frequent as the values they replace (S4-01).
SELECT set_config('trial.counts', json_build_object(
  'amount_777000', (SELECT count(*) FROM ppg.trial_item WHERE amount = 777000),
  'amount_3000',   (SELECT count(*) FROM ppg.trial_item WHERE amount = 3000),
  'item_zq_b',     (SELECT count(*) FROM ppg.trial_item WHERE label = 'Zq-B'),
  'item_zq_c',     (SELECT count(*) FROM ppg.trial_item WHERE label = 'Zq-C'),
  'unit_zq_b',     (SELECT count(*) FROM ppg.units WHERE name = 'Zq-B'),
  'unit_zq_c',     (SELECT count(*) FROM ppg.units WHERE name = 'Zq-C'),
  'unit_b_dash',   (SELECT count(*) FROM ppg.units WHERE name >= 'B-unit-' AND name < 'B-unit.'),
  'unit_b_slash',  (SELECT count(*) FROM ppg.units WHERE name >= 'B-unit/' AND name < 'B-unit0')
)::text, true) IS NOT NULL AS counted;
INSERT INTO ppg.organizations (id, name) VALUES ('00000000-0000-4000-8000-00000000000c', 'Synthetic Organization C (undone at the end)');
UPDATE ppg.trial_item SET organization_id = '00000000-0000-4000-8000-00000000000c',
  label = CASE WHEN label = 'Zq-B' THEN 'Zq-C' ELSE label END,
  amount = CASE WHEN amount = 777000 THEN 3000 ELSE amount END
WHERE organization_id = '00000000-0000-4000-8000-00000000000b';
UPDATE ppg.units SET organization_id = '00000000-0000-4000-8000-00000000000c', name = replace(name, 'B-unit-', 'B-unit/')
WHERE organization_id = '00000000-0000-4000-8000-00000000000b';
UPDATE ppg.units SET name = 'Zq-C' WHERE name = 'Zq-B';
ANALYZE ppg.units;
ANALYZE ppg.trial_item;

-- The change is checked, so that a change that did nothing cannot look like "no difference".
DO $do$
DECLARE s json; n bigint; v_left text[] := '{}'; v_before jsonb := current_setting('trial.counts')::jsonb; v_check record;
BEGIN
  -- Before the change: the old values as in sql/33, the new values unused.
  FOR v_check IN SELECT * FROM (VALUES ('amount_777000', 5000), ('item_zq_b', 5000), ('unit_zq_b', 300), ('unit_b_dash', 2000),
      ('amount_3000', 0), ('item_zq_c', 0), ('unit_zq_c', 0), ('unit_b_slash', 0)) AS t(name, wanted) LOOP
    IF (v_before ->> v_check.name)::bigint <> v_check.wanted THEN
      v_left := v_left || format('before the change %s: %s, not %s', v_check.name, v_before ->> v_check.name, v_check.wanted);
    END IF;
  END LOOP;
  -- After the change: each new value exactly as frequent as the old one was.
  FOR v_check IN SELECT * FROM (VALUES
      ('amount_3000', 'ppg.trial_item WHERE amount = 3000', 'amount_777000'),
      ('item_zq_c', 'ppg.trial_item WHERE label = ''Zq-C''', 'item_zq_b'),
      ('unit_zq_c', 'ppg.units WHERE name = ''Zq-C''', 'unit_zq_b'),
      ('unit_b_slash', 'ppg.units WHERE name >= ''B-unit/'' AND name < ''B-unit0''', 'unit_b_dash')) AS t(name, search, replaced) LOOP
    EXECUTE 'SELECT count(*) FROM ' || v_check.search INTO n;
    IF n <> (v_before ->> v_check.replaced)::bigint THEN
      v_left := v_left || format('after the change %s: %s, not %s', v_check.name, n, v_before ->> v_check.replaced);
    END IF;
  END LOOP;
  FOR s IN SELECT * FROM json_array_elements(current_setting('trial.searches')::json) WHERE value ->> 0 NOT LIKE 'control\_%' LOOP
    EXECUTE 'SELECT count(*) FROM ' || (s ->> 1) INTO n;
    IF n <> 0 THEN v_left := v_left || format('%s (%s rows)', s ->> 0, n); END IF;
  END LOOP;
  SELECT count(*) INTO n FROM ppg.trial_item WHERE organization_id = '00000000-0000-4000-8000-00000000000c';
  IF n <> 9900 THEN v_left := v_left || format('items moved: %s of 9900', n); END IF;
  SELECT count(*) INTO n FROM ppg.units WHERE organization_id = '00000000-0000-4000-8000-00000000000c';
  IF n <> 2003 THEN v_left := v_left || format('units moved: %s of 2003', n); END IF;
  RAISE NOTICE 'RESULT|T19.%.hidden_changed|%|searches that still match rows, or counts not as required: %', current_setting('trial.phase'),
    CASE WHEN cardinality(v_left) = 0 THEN 'pass' ELSE 'fail' END, COALESCE(NULLIF(array_to_string(v_left, ', '), ''), 'none');
END $do$;

-- 3. The same searches again, as ppg_app.
SET LOCAL ROLE ppg_app;
DO $do$
DECLARE s json; j json; v_real jsonb := current_setting('trial.real')::jsonb; v_id text; v_changed numeric; v_unequal text[] := '{}';
BEGIN
  FOR s IN SELECT * FROM json_array_elements(current_setting('trial.searches')::json) LOOP
    v_id := s ->> 0;
    EXECUTE 'EXPLAIN (FORMAT JSON) SELECT * FROM ' || (s ->> 1) INTO j;
    v_changed := (j -> 0 -> 'Plan' ->> 'Plan Rows')::numeric;
    IF v_id LIKE 'control\_%' THEN
      IF v_changed <> (v_real ->> v_id)::numeric THEN v_unequal := v_unequal || format('%s (%s and %s)', v_id, v_real ->> v_id, v_changed); END IF;
    ELSE
      RAISE NOTICE 'RECORD|T19.%.%.hidden|differs=%|estimated rows: real data %, hidden rows changed %', current_setting('trial.phase'), v_id,
        CASE WHEN v_changed <> (v_real ->> v_id)::numeric THEN 'yes' ELSE 'no' END, v_real ->> v_id, v_changed;
    END IF;
  END LOOP;
  RAISE NOTICE 'RESULT|T19.%.hidden_control|%|searches on Organization A''s own rows whose estimate changed: %', current_setting('trial.phase'),
    CASE WHEN cardinality(v_unequal) = 0 THEN 'pass' ELSE 'fail' END, COALESCE(NULLIF(array_to_string(v_unequal, ', '), ''), 'none');
END $do$;
ROLLBACK;
