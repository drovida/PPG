-- T19 base data: two made-up Organizations, one made-up user. Superuser, trial_t19.
-- Short messages only, so that a failing line cannot print a secret (F3).
\set VERBOSITY terse
\getenv token PPG_TRIAL_TOKEN
INSERT INTO ppg.organizations (id, name) VALUES
  ('00000000-0000-4000-8000-00000000000a', 'Synthetic Organization A'),
  ('00000000-0000-4000-8000-00000000000b', 'Synthetic Organization B');
INSERT INTO ppg_identity.users (id, email) VALUES
  ('00000000-0000-4000-8000-0000000000a1', 'alice@example.test');
INSERT INTO ppg_identity.memberships (user_id, organization_id, role) VALUES
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000a', 'org_admin');
INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES
  (encode(sha256(convert_to(:'token', 'UTF8')), 'hex'), '00000000-0000-4000-8000-0000000000a1', now() + interval '1 day');
INSERT INTO ppg.units (organization_id, name)
  SELECT '00000000-0000-4000-8000-00000000000a', 'A-unit-' || n FROM generate_series(1, 3) n;
INSERT INTO ppg.units (organization_id, name)
  SELECT '00000000-0000-4000-8000-00000000000b', 'B-base-' || n FROM generate_series(1, 3) n;
ANALYZE ppg_meta.table_classification;
