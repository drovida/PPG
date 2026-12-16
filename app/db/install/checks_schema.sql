-- B3 checks, read-only: T2 (ADR-001 §4.3, §12a, §14.2) and the B3 part of T3a (§3.5), for the tables the migrations
-- create. Run as the superuser in the ppg database once migration 0002 has run. One PASS or FAIL line per check.
-- One statement, with no transaction of its own, so a test can run it after changing something on purpose.
-- Added with B4: the tenant_guard policy and the policy manifest (T4), unit_memberships, on_unit_insert, ppg_app's grants.
WITH RECURSIVE
-- §4.3. rls: true = enabled and forced, false = off, null = no rule. app: what ppg_app may hold.
class_spec(class, rls, guard, app) AS (VALUES
  ('tenant_root', true, true, 'manifest'), ('tenant', true, true, 'manifest'), ('fcp', true, true, 'manifest'),
  ('identity_restricted', true, true, 'none'), ('audit_restricted', true, true, 'none'),
  ('reference_global', NULL::boolean, true, 'manifest'), ('meta', NULL, false, 'read'), ('privileged', false, false, 'none')),
tenant_class(class) AS (VALUES ('tenant_root'), ('tenant'), ('fcp'), ('identity_restricted'), ('audit_restricted')),
approved_schema(name) AS (VALUES ('ppg'), ('ppg_identity'), ('ppg_audit'), ('ppg_auth'), ('ppg_api'), ('ppg_admin'),
  ('ppg_meta'), ('ppg_privileged')),
rel AS (
  SELECT c.oid, n.nspname, format('%s.%s', n.nspname, c.relname) AS relation, c.relkind, c.relrowsecurity,
         c.relforcerowsecurity, c.relowner, c.reloptions
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname ~ '^ppg' AND c.relkind IN ('r', 'p', 'v', 'm', 'f')),
reg AS (
  SELECT t.relation, t.class, t.decision_ref, r.oid
  FROM ppg_meta.table_classification t LEFT JOIN rel r ON r.relation = t.relation),
-- A truncate guard: BEFORE TRUNCATE, for each statement (tgtype 34), enabled.
guard AS (
  SELECT tgrelid FROM pg_trigger
  WHERE tgfoid = 'ppg_privileged.deny_truncate()'::regprocedure AND tgtype = 34 AND tgenabled IN ('O', 'A')),
fk AS (
  SELECT c.conname, c.conrelid, c.confrelid, c.conkey, c.confkey
  FROM pg_constraint c JOIN rel r ON r.oid = c.conrelid WHERE c.contype = 'f'),
-- Tables with a foreign-key path, direct or through other tables, into a tenant_root or tenant table.
reach(src, target) AS (
  SELECT fk.conrelid, fk.confrelid FROM fk JOIN reg t ON t.oid = fk.confrelid WHERE t.class IN ('tenant_root', 'tenant')
  UNION
  SELECT fk.conrelid, reach.target FROM fk JOIN reach ON reach.src = fk.confrelid),
-- §3.5: the functions migration 0002 creates.
fn_spec(sig, owner, definer, grantees) AS (VALUES
  ('ppg.units_fixed()', 'ppg_security', true, ARRAY['ppg_owner']),
  ('ppg.organizations_fixed()', 'ppg_security', true, ARRAY['ppg_owner']),
  ('ppg_audit.audit_events_append_only()', 'ppg_owner', false, '{}'::text[])),
-- Feature 01's triggers. tgtype: row 1, before 2, insert 4, delete 8, update 16.
trg_spec(tbl, name, fn, tgtype) AS (VALUES
  ('ppg.organizations', 'organizations_fixed', 'ppg.organizations_fixed()', 23),
  ('ppg.units', 'units_fixed', 'ppg.units_fixed()', 19),
  ('ppg_audit.audit_events', 'audit_events_append_only', 'ppg_audit.audit_events_append_only()', 27)),
checks(id, ok, detail) AS (
  ---------------------------------------------------------------- T2: inventory (§4.3)
  SELECT 'T2.schemas_approved',
         NOT EXISTS (SELECT FROM rel WHERE nspname NOT IN (SELECT name FROM approved_schema)),
         coalesce((SELECT string_agg(relation, ', ') FROM rel WHERE nspname NOT IN (SELECT name FROM approved_schema)),
                  'every relation is in an approved schema')
  UNION ALL
  SELECT 'T2.registered',
         NOT EXISTS (SELECT FROM rel WHERE relation NOT IN (SELECT relation FROM reg)),
         coalesce('not registered: ' || (SELECT string_agg(relation, ', ' ORDER BY relation) FROM rel
                                         WHERE relation NOT IN (SELECT relation FROM reg)),
                  (SELECT count(*) FROM rel) || ' relations, all registered')
  UNION ALL
  SELECT 'T2.registry_exists',
         NOT EXISTS (SELECT FROM reg WHERE oid IS NULL),
         coalesce('registered but missing: ' || (SELECT string_agg(relation, ', ') FROM reg WHERE oid IS NULL),
                  'every registered relation exists')
  ---------------------------------------------------------------- T2: protection by class (§4.3, §8.3)
  UNION ALL
  SELECT 'T2.protection.' || g.relation,
         g.oid IS NOT NULL
         AND (s.rls IS NULL OR (s.rls AND r.relrowsecurity AND r.relforcerowsecurity) OR (NOT s.rls AND NOT r.relrowsecurity))
         AND (NOT s.guard OR g.oid IN (SELECT tgrelid FROM guard))
         AND (g.class <> 'privileged' OR r.relowner = 'postgres'::regrole)
         AND CASE s.app
               WHEN 'none' THEN NOT has_table_privilege('ppg_app', g.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
                                AND NOT has_any_column_privilege('ppg_app', g.oid, 'SELECT, INSERT, UPDATE, REFERENCES')
               WHEN 'read' THEN NOT has_table_privilege('ppg_app', g.oid, 'INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
                                AND NOT has_any_column_privilege('ppg_app', g.oid, 'INSERT, UPDATE, REFERENCES')
               ELSE true END,
         format('%s: row security %s, forced %s, truncate guard %s, owner %s', g.class, r.relrowsecurity,
                r.relforcerowsecurity, g.oid IN (SELECT tgrelid FROM guard), r.relowner::regrole)
  FROM reg g JOIN class_spec s ON s.class = g.class LEFT JOIN rel r ON r.oid = g.oid
  UNION ALL
  -- No indirect tenancy: tenant and FCP tables carry their own keys.
  SELECT 'T2.tenant_keys',
         NOT EXISTS (SELECT FROM reg g, unnest(CASE g.class WHEN 'fcp' THEN ARRAY['organization_id', 'unit_id']
                                                               ELSE ARRAY['organization_id'] END) AS k(col)
                     WHERE g.class IN ('tenant', 'fcp') AND NOT EXISTS (
                       SELECT FROM pg_attribute a WHERE a.attrelid = g.oid AND a.attname = k.col AND NOT a.attisdropped
                         AND a.attnotnull AND a.atttypid = 'uuid'::regtype)),
         'organization_id (and unit_id for FCP tables) uuid NOT NULL on every tenant and FCP table'
  UNION ALL
  SELECT 'T2.tenant_columns',
         NOT EXISTS (SELECT FROM rel r JOIN pg_attribute a ON a.attrelid = r.oid AND a.attnum > 0 AND NOT a.attisdropped
                     LEFT JOIN reg g ON g.oid = r.oid
                     WHERE a.attname ~ '^(organization_id|org_id|unit_id|fcp_id)$|_unit_id$|_organization_id$'
                       AND (g.class IS NULL OR g.class NOT IN (SELECT class FROM tenant_class))),
         coalesce('outside tenant and restricted classes: ' || (
           SELECT string_agg(r.relation || '.' || a.attname, ', ') FROM rel r
           JOIN pg_attribute a ON a.attrelid = r.oid AND a.attnum > 0 AND NOT a.attisdropped LEFT JOIN reg g ON g.oid = r.oid
           WHERE a.attname ~ '^(organization_id|org_id|unit_id|fcp_id)$|_unit_id$|_organization_id$'
             AND (g.class IS NULL OR g.class NOT IN (SELECT class FROM tenant_class))),
           'tenant key columns only in tenant and restricted classes')
  UNION ALL
  SELECT 'T2.foreign_key_paths',
         NOT EXISTS (SELECT FROM reach LEFT JOIN reg g ON g.oid = reach.src
                     WHERE g.class IS NULL OR (g.class NOT IN (SELECT class FROM tenant_class) AND g.decision_ref IS NULL)),
         coalesce('path into tenant data from: ' || (
           SELECT string_agg(DISTINCT r.relation, ', ') FROM reach JOIN rel r ON r.oid = reach.src LEFT JOIN reg g ON g.oid = reach.src
           WHERE g.class IS NULL OR (g.class NOT IN (SELECT class FROM tenant_class) AND g.decision_ref IS NULL)),
           'no path into tenant data from an unclassified table')
  UNION ALL
  SELECT 'T2.composite_tenant_keys',
         NOT EXISTS (SELECT FROM fk JOIN reg t ON t.oid = fk.confrelid
                     WHERE t.class IN ('tenant', 'fcp') AND NOT (cardinality(fk.conkey) > 1
                       AND EXISTS (SELECT FROM pg_attribute a WHERE a.attrelid = fk.conrelid AND a.attnum = ANY (fk.conkey)
                                     AND a.attname = 'organization_id')
                       AND EXISTS (SELECT FROM pg_attribute a WHERE a.attrelid = fk.confrelid AND a.attnum = ANY (fk.confkey)
                                     AND a.attname = 'organization_id'))),
         coalesce('not composite: ' || (SELECT string_agg(fk.conname, ', ') FROM fk JOIN reg t ON t.oid = fk.confrelid
                     WHERE t.class IN ('tenant', 'fcp') AND NOT (cardinality(fk.conkey) > 1
                       AND EXISTS (SELECT FROM pg_attribute a WHERE a.attrelid = fk.conrelid AND a.attnum = ANY (fk.conkey)
                                     AND a.attname = 'organization_id'))),
                  'every key into a tenant or FCP table includes organization_id')
  UNION ALL
  SELECT 'T2.no_materialized_views', NOT EXISTS (SELECT FROM rel WHERE relkind = 'm'),
         coalesce((SELECT string_agg(relation, ', ') FROM rel WHERE relkind = 'm'), 'none')
  UNION ALL
  SELECT 'T2.views_security_invoker',
         NOT EXISTS (SELECT FROM rel WHERE relkind = 'v' AND NOT coalesce(reloptions && ARRAY['security_invoker=true',
                       'security_invoker=on', 'security_invoker=1', 'security_invoker=yes'], false)),
         coalesce((SELECT string_agg(relation, ', ') FROM rel WHERE relkind = 'v' AND NOT coalesce(reloptions
                     && ARRAY['security_invoker=true', 'security_invoker=on', 'security_invoker=1', 'security_invoker=yes'], false)),
                  'no view without security_invoker')
  UNION ALL
  -- §4.5, D18: none on tenant tables without review, and no review has approved any.
  SELECT 'T2.no_extended_statistics',
         NOT EXISTS (SELECT FROM pg_statistic_ext s JOIN reg g ON g.oid = s.stxrelid WHERE g.class IN ('tenant_root', 'tenant', 'fcp')),
         coalesce((SELECT string_agg(s.stxname, ', ') FROM pg_statistic_ext s JOIN reg g ON g.oid = s.stxrelid
                   WHERE g.class IN ('tenant_root', 'tenant', 'fcp')), 'none')
  ---------------------------------------------------------------- T2: Feature 01's rules (§4.6.9 item 1a, §12a)
  UNION ALL
  SELECT 'T2.units_columns',
         (SELECT array_agg(attname::text ORDER BY attname) FROM pg_attribute
          WHERE attrelid = 'ppg.units'::regclass AND attnum > 0 AND NOT attisdropped)
           = ARRAY['code', 'created_at', 'created_by', 'id', 'name', 'organization_id'],
         (SELECT string_agg(attname, ', ' ORDER BY attnum) FROM pg_attribute
          WHERE attrelid = 'ppg.units'::regclass AND attnum > 0 AND NOT attisdropped)
  UNION ALL
  SELECT 'T2.unique.' || u.name,
         EXISTS (SELECT FROM pg_index i WHERE i.indrelid = u.tbl::regclass AND i.indisunique AND i.indisvalid
                   AND i.indpred IS NULL AND pg_get_indexdef(i.indexrelid) LIKE '% USING btree (' || u.cols || ')'),
         u.what
  FROM (VALUES ('organizations_name_key', 'ppg.organizations', 'name_key', 'D-052, D-077: one name key per Organization'),
               ('units_code', 'ppg.units', 'lower(code)', 'D-065: an FCP code once in PPG, without letter case'),
               ('units_name', 'ppg.units', 'organization_id, lower(name)', 'D-066: an FCP name once per Organization, without letter case'),
               ('users_email', 'ppg_identity.users', 'lower(email)', 'an email once, without letter case'))
       AS u(name, tbl, cols, what)
  UNION ALL
  SELECT 'T2.check.' || k.name,
         EXISTS (SELECT FROM pg_constraint c WHERE c.conname = k.name AND c.conrelid = 'ppg.organizations'::regclass
                   AND c.contype = 'c' AND c.convalidated),
         coalesce((SELECT pg_get_constraintdef(c.oid) FROM pg_constraint c
                   WHERE c.conname = k.name AND c.conrelid = 'ppg.organizations'::regclass), 'missing')
  FROM (VALUES ('organizations_country_approved'), ('organizations_format_needs_country')) AS k(name)
  UNION ALL
  SELECT 'T2.trigger.' || s.name,
         EXISTS (SELECT FROM pg_trigger t WHERE t.tgrelid = s.tbl::regclass AND t.tgname = s.name AND t.tgtype = s.tgtype
                   AND t.tgenabled IN ('O', 'A') AND t.tgfoid = to_regprocedure(s.fn) AND cardinality(t.tgattr::int2[]) = 0),
         format('on %s, function %s', s.tbl, s.fn)
  FROM trg_spec s
  UNION ALL
  -- §12a, revision 14: only the owner may change an Organization's other columns or delete one.
  SELECT 'T2.organizations_no_other_writes',
         NOT EXISTS (SELECT FROM pg_roles r, pg_attribute a
                     WHERE NOT r.rolsuper AND r.oid <> 'ppg_owner'::regrole AND r.rolname !~ '^pg_'
                       AND a.attrelid = 'ppg.organizations'::regclass AND a.attnum > 0 AND NOT a.attisdropped
                       AND a.attname NOT IN ('country', 'fcp_code_format')
                       AND has_column_privilege(r.oid, a.attrelid, a.attnum, 'UPDATE'))
         AND NOT EXISTS (SELECT FROM pg_roles r WHERE NOT r.rolsuper AND r.oid <> 'ppg_owner'::regrole AND r.rolname !~ '^pg_'
                           AND has_table_privilege(r.oid, 'ppg.organizations'::regclass, 'DELETE')),
         'no role but the owner can update other columns or delete'
  ---------------------------------------------------------------- T3a: the functions of migration 0002 (§3.5, §7.3)
  UNION ALL
  SELECT 'T3a.function.' || s.sig,
         p.oid IS NOT NULL AND p.proowner::regrole::text = s.owner AND p.prosecdef = s.definer
         AND p.proconfig = ARRAY['search_path=pg_catalog, pg_temp'] AND p.proacl IS NOT NULL
         AND coalesce((SELECT array_agg(a.grantee::regrole::text ORDER BY a.grantee::regrole::text)
                       FROM aclexplode(p.proacl) a WHERE a.grantee <> p.proowner), '{}') = s.grantees,
         format('owner %s, definer %s, access %s', p.proowner::regrole, p.prosecdef, p.proacl)
  FROM fn_spec s LEFT JOIN pg_proc p ON p.oid = to_regprocedure(s.sig)
)
SELECT CASE WHEN ok IS TRUE THEN 'PASS' ELSE 'FAIL' END || '|' || id || '|' || coalesce(detail, '') FROM checks ORDER BY id;
