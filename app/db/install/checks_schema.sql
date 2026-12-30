-- B3 and B4 checks, read-only: T2 (ADR-001 §4.3, §4.6.5, §12a, §14.2), T4 (§4.2) and the T3a grants and functions
-- (§3.4, §3.5), for what the migrations create. Run as the superuser in the ppg database once migration 0002 has run.
-- One PASS or FAIL line per check. One statement, with no transaction of its own, so a test can run it after changing
-- something on purpose. What migrations 0003 to 0006 add is expected only once the registry lists them.
WITH RECURSIVE
b4(applied) AS (SELECT EXISTS (SELECT FROM ppg_meta.schema_migrations WHERE name LIKE '0003\_%')),
b5(applied) AS (SELECT EXISTS (SELECT FROM ppg_meta.schema_migrations WHERE name LIKE '0004\_%')),
b6(applied) AS (SELECT EXISTS (SELECT FROM ppg_meta.schema_migrations WHERE name LIKE '0005\_%')),
b7(applied) AS (SELECT EXISTS (SELECT FROM ppg_meta.schema_migrations WHERE name LIKE '0006\_%')),
-- §4.1, §4.6.5: the two guard expressions, as PostgreSQL prints them.
guard_expr(name, expr) AS (VALUES
  ('tenant_guard', '(organization_id = ( SELECT ppg_auth.current_org() AS current_org))'),
  ('unit_guard', '(unit_id = ( SELECT ppg_auth.current_unit() AS current_unit))')),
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
-- §3.5: the functions of migrations 0002 (stage 3), 0003 (stage 4), 0004 (stage 5) and 0006 (stage 6). vol: s = STABLE, v = VOLATILE.
fn_spec(stage, sig, owner, definer, vol, grantees) AS (VALUES
  (3, 'ppg.units_fixed()', 'ppg_security', true, 'v', ARRAY['ppg_owner']),
  (3, 'ppg.organizations_fixed()', 'ppg_security', true, 'v', ARRAY['ppg_owner']),
  (3, 'ppg_audit.audit_events_append_only()', 'ppg_owner', false, 'v', '{}'::text[]),
  (4, 'ppg_auth.session_user_id()', 'ppg_security', true, 's', ARRAY['ppg_app', 'ppg_audit_writer', 'ppg_provisioner']),
  (4, 'ppg_auth.is_platform_admin_session()', 'ppg_security', true, 's', ARRAY['ppg_audit_writer', 'ppg_provisioner']),
  (4, 'ppg_auth.current_org()', 'ppg_security', true, 's', ARRAY['ppg_app', 'ppg_audit_writer', 'ppg_provisioner']),
  (4, 'ppg_auth.current_org_role()', 'ppg_security', true, 's', ARRAY['ppg_app', 'ppg_audit_writer', 'ppg_provisioner']),
  (4, 'ppg_auth.my_memberships()', 'ppg_security', true, 's', ARRAY['ppg_app']),
  (4, 'ppg_auth.current_unit()', 'ppg_security', true, 's', ARRAY['ppg_app', 'ppg_audit_writer']),
  (4, 'ppg_auth.current_unit_roles()', 'ppg_security', true, 's', ARRAY['ppg_app']),
  (4, 'ppg_auth.my_units()', 'ppg_security', true, 's', ARRAY['ppg_app']),
  (4, 'ppg_auth.is_org_admin(uuid,uuid)', 'ppg_security', true, 's', ARRAY['ppg_provisioner']),
  (4, 'ppg_auth.lock_member(uuid,uuid)', 'ppg_security', true, 'v', ARRAY['ppg_provisioner']),
  (4, 'ppg_auth.may_approve_unit(uuid)', 'ppg_security', true, 's', ARRAY['ppg_provisioner']),
  (4, 'ppg_identity.freeze_unit_approval()', 'ppg_security', true, 'v', ARRAY['ppg_owner']),
  (4, 'ppg_identity.block_admin_membership()', 'ppg_security', true, 'v', ARRAY['ppg_owner']),
  (4, 'ppg_audit.write_event(text,uuid,uuid,text,text,jsonb)', 'ppg_audit_writer', true, 'v', ARRAY['ppg_provisioner', 'ppg_security']),
  (4, 'ppg_audit.on_unit_insert()', 'ppg_audit_writer', true, 'v', ARRAY['ppg_owner']),
  (5, 'ppg_api.create_organization(text,text,text,text,text)', 'ppg_provisioner', true, 'v', ARRAY['ppg_app']),
  (5, 'ppg_api.list_organizations_for_admin()', 'ppg_provisioner', true, 's', ARRAY['ppg_app']),
  (5, 'ppg_api.set_organization_country_and_format(uuid,text,text,text,text)', 'ppg_provisioner', true, 'v', ARRAY['ppg_app']),
  (5, 'ppg_api.correct_unit_name(uuid,text,text)', 'ppg_provisioner', true, 'v', ARRAY['ppg_app']),
  (5, 'ppg_api.request_unit_assignment(uuid,uuid,text)', 'ppg_provisioner', true, 'v', ARRAY['ppg_app']),
  (5, 'ppg_api.approve_unit_assignment(uuid,uuid,text)', 'ppg_provisioner', true, 'v', ARRAY['ppg_app']),
  (5, 'ppg_api.remove_unit_assignment(uuid,uuid,text)', 'ppg_provisioner', true, 'v', ARRAY['ppg_app']),
  -- 0005 (D-102) replaces it with a third, optional value.
  (5, (SELECT CASE WHEN applied THEN 'ppg_api.record_denial(text,text,uuid)' ELSE 'ppg_api.record_denial(text,text)' END FROM b6),
   'ppg_audit_writer', true, 'v', ARRAY['ppg_app']),
  -- 0006: ppg_login has exactly these six (PO-R4-08). create_user belongs to nobody between change windows (§8.5.3).
  (6, 'ppg_api.login_lookup(text)', 'ppg_security', true, 's', ARRAY['ppg_login']),
  (6, 'ppg_api.login_succeed(uuid,integer)', 'ppg_security', true, 'v', ARRAY['ppg_login']),
  (6, 'ppg_api.login_fail(uuid)', 'ppg_security', true, 'v', ARRAY['ppg_login']),
  (6, 'ppg_api.purge_expired_sessions()', 'ppg_security', true, 'v', ARRAY['ppg_login']),
  (6, 'ppg_api.end_session()', 'ppg_security', true, 'v', ARRAY['ppg_login']),
  (6, 'ppg_api.sessions_exist()', 'ppg_security', true, 's', ARRAY['ppg_login']),
  (6, 'ppg_api.current_user_profile()', 'ppg_security', true, 's', ARRAY['ppg_app']),
  (6, 'ppg_api.logout()', 'ppg_security', true, 'v', ARRAY['ppg_app']),
  (6, 'ppg_api.revoke_session()', 'ppg_security', true, 'v', ARRAY['ppg_app']),
  (6, 'ppg_api.remove_unit_assignment_fallback(uuid,uuid,text)', 'ppg_provisioner', true, 'v', ARRAY['ppg_app']),
  (6, 'ppg_audit.write_failure(text,uuid,uuid,uuid,text)', 'ppg_audit_writer', true, 'v', ARRAY['ppg_provisioner', 'ppg_security']),
  (6, 'ppg_admin.create_user(text,text,text,boolean)', 'ppg_security', true, 'v', '{}')),
-- The triggers. tgtype: row 1, before 2, insert 4, delete 8, update 16.
trg_spec(stage, tbl, name, fn, tgtype) AS (VALUES
  (3, 'ppg.organizations', 'organizations_fixed', 'ppg.organizations_fixed()', 23),
  (3, 'ppg.units', 'units_fixed', 'ppg.units_fixed()', 19),
  (3, 'ppg_audit.audit_events', 'audit_events_append_only', 'ppg_audit.audit_events_append_only()', 27),
  (4, 'ppg_identity.unit_memberships', 'freeze_unit_approval', 'ppg_identity.freeze_unit_approval()', 19),
  (4, 'ppg_identity.memberships', 'block_admin_membership', 'ppg_identity.block_admin_membership()', 23),
  (4, 'ppg.units', 'on_unit_insert', 'ppg_audit.on_unit_insert()', 5),
  (6, 'ppg_audit.audit_failures', 'audit_failures_append_only', 'ppg_audit.audit_events_append_only()', 27)),
-- §4.2, all from migration 0003. kind: P permissive, R restrictive. cmd: r select, a insert, w update, d delete, * all.
pol_spec(line) AS (SELECT format('%s %s %s %s %s', v.tbl, v.name, v.kind, v.cmd, v.roles) FROM (VALUES
  ('ppg_identity.users', 'users_sec_read', 'P', 'r', 'ppg_security'),
  ('ppg_identity.users', 'users_sec_insert', 'P', 'a', 'ppg_security'),
  ('ppg_identity.users', 'users_prov_read', 'P', 'r', 'ppg_provisioner'),
  ('ppg_identity.sessions', 'sessions_sec_select', 'P', 'r', 'ppg_security'),
  ('ppg_identity.sessions', 'sessions_sec_insert', 'P', 'a', 'ppg_security'),
  ('ppg_identity.sessions', 'sessions_sec_delete', 'P', 'd', 'ppg_security'),
  ('ppg_identity.memberships', 'memb_sec_read', 'P', 'r', 'ppg_security'),
  ('ppg_identity.memberships', 'memb_prov_insert', 'P', 'a', 'ppg_provisioner'),
  ('ppg_identity.unit_memberships', 'um_sec_read', 'P', 'r', 'ppg_security'),
  ('ppg_identity.unit_memberships', 'um_prov_read', 'P', 'r', 'ppg_provisioner'),
  ('ppg_identity.unit_memberships', 'um_prov_request', 'P', 'a', 'ppg_provisioner'),
  ('ppg_identity.unit_memberships', 'um_prov_approve', 'P', 'w', 'ppg_provisioner'),
  ('ppg_identity.unit_memberships', 'um_prov_remove', 'P', 'd', 'ppg_provisioner'),
  ('ppg.organizations', 'org_member_read', 'P', 'r', 'ppg_app'),
  ('ppg.organizations', 'org_prov_read', 'P', 'r', 'ppg_provisioner'),
  ('ppg.organizations', 'org_prov_insert', 'P', 'a', 'ppg_provisioner'),
  ('ppg.organizations', 'org_prov_set_country', 'P', 'w', 'ppg_provisioner'),
  ('ppg.organizations', 'org_audit_ids', 'P', 'r', 'ppg_audit_writer'),
  ('ppg.units', 'tenant_guard', 'R', '*', 'ppg_app'),
  ('ppg.units', 'units_read', 'P', 'r', 'ppg_app'),
  ('ppg.units', 'units_insert', 'P', 'a', 'ppg_app'),
  ('ppg.units', 'units_prov_read', 'P', 'r', 'ppg_provisioner'),
  ('ppg.units', 'units_prov_correct', 'P', 'w', 'ppg_provisioner'),
  ('ppg.units', 'units_prov_admin_count', 'P', 'r', 'ppg_provisioner'),
  ('ppg_audit.audit_events', 'audit_insert', 'P', 'a', 'ppg_audit_writer')) AS v(tbl, name, kind, cmd, roles)
  WHERE (SELECT applied FROM b4)
  UNION ALL
  SELECT 'ppg.units units_audit_ids P r ppg_audit_writer' WHERE (SELECT applied FROM b6)
  UNION ALL
  SELECT 'ppg_audit.audit_failures audit_failures_insert P a ppg_audit_writer' WHERE (SELECT applied FROM b7)),
pol AS (
  SELECT p.oid, p.polrelid, p.polroles, format('%s %s %s %s %s', r.relation, p.polname, CASE WHEN p.polpermissive THEN 'P' ELSE 'R' END,
         p.polcmd, (SELECT string_agg(x::regrole::text, ',' ORDER BY x::regrole::text) FROM unnest(p.polroles) x)) AS line
  FROM pg_policy p JOIN rel r ON r.oid = p.polrelid),
-- §3.4, all from migration 0003: role, table, privilege, and the columns of a column grant (NULL: the whole table).
grant_spec(line) AS (SELECT format('%s %s %s %s', v.role, v.tbl, v.priv, c.col) FROM (VALUES
  ('ppg_app', 'ppg.organizations', 'SELECT', ARRAY['id', 'name', 'created_at', 'country', 'fcp_code_format']),
  ('ppg_app', 'ppg.units', 'SELECT', ARRAY['id', 'organization_id', 'name', 'code']),
  ('ppg_app', 'ppg.units', 'INSERT', ARRAY['organization_id', 'name', 'code']),
  ('ppg_app', 'ppg_meta.table_classification', 'SELECT', NULL),
  ('ppg_security', 'ppg_identity.users', 'SELECT', NULL),
  ('ppg_security', 'ppg_identity.users', 'INSERT', ARRAY['email', 'display_name', 'password_hash', 'is_platform_admin']),
  ('ppg_security', 'ppg_identity.sessions', 'SELECT', NULL),
  ('ppg_security', 'ppg_identity.sessions', 'INSERT', NULL),
  ('ppg_security', 'ppg_identity.sessions', 'DELETE', NULL),
  ('ppg_security', 'ppg_identity.memberships', 'SELECT', NULL),
  ('ppg_security', 'ppg_identity.unit_memberships', 'SELECT', NULL),
  ('ppg_provisioner', 'ppg_identity.users', 'SELECT', ARRAY['id', 'email', 'is_platform_admin']),
  ('ppg_provisioner', 'ppg_identity.memberships', 'INSERT', ARRAY['user_id', 'organization_id', 'role', 'created_by']),
  ('ppg_provisioner', 'ppg_identity.unit_memberships', 'SELECT', NULL),
  ('ppg_provisioner', 'ppg_identity.unit_memberships', 'DELETE', NULL),
  ('ppg_provisioner', 'ppg_identity.unit_memberships', 'INSERT',
   ARRAY['user_id', 'organization_id', 'unit_id', 'role', 'requested_at', 'requested_by']),
  ('ppg_provisioner', 'ppg_identity.unit_memberships', 'UPDATE', ARRAY['approved_at', 'approved_by']),
  ('ppg_provisioner', 'ppg.organizations', 'SELECT', NULL),
  ('ppg_provisioner', 'ppg.organizations', 'INSERT', ARRAY['name', 'name_key', 'country', 'fcp_code_format', 'created_by']),
  ('ppg_provisioner', 'ppg.organizations', 'UPDATE', ARRAY['country', 'fcp_code_format']),
  ('ppg_provisioner', 'ppg.units', 'SELECT', ARRAY['id', 'organization_id', 'name', 'code']),
  ('ppg_provisioner', 'ppg.units', 'UPDATE', ARRAY['name']),
  ('ppg_audit_writer', 'ppg.organizations', 'SELECT', ARRAY['id']),
  ('ppg_audit_writer', 'ppg_audit.audit_events', 'INSERT',
   ARRAY['actor_user_id', 'actor_role', 'organization_id', 'unit_id', 'action', 'target_type', 'target_id', 'details']))
  AS v(role, tbl, priv, cols), unnest(coalesce(v.cols, ARRAY['*'])) AS c(col)
  WHERE (SELECT applied FROM b4)
  UNION ALL
  -- 0005 (D-102): the keys of an FCP, for record_denial's case 1.
  SELECT format('ppg_audit_writer ppg.units SELECT %s', c.col) FROM unnest(ARRAY['id', 'organization_id']) AS c(col)
  WHERE (SELECT applied FROM b6)
  UNION ALL
  -- 0006: the failure rows, and their backup (D-083).
  SELECT format('ppg_audit_writer ppg_audit.audit_failures INSERT %s', c.col)
  FROM unnest(ARRAY['id', 'action', 'actor_user_id', 'organization_id', 'unit_id', 'target_user_id', 'target_role']) AS c(col)
  WHERE (SELECT applied FROM b7)
  UNION ALL
  SELECT 'ppg_backup ppg_audit.audit_failures SELECT *' WHERE (SELECT applied FROM b7)),
-- Every grant on a PPG table to a role other than its owner. ppg_privileged is checked by checks.sql.
grant_actual(line) AS (
  SELECT format('%s %s %s *', a.grantee::regrole, r.relation, a.privilege_type)
  FROM rel r JOIN pg_class c ON c.oid = r.oid, aclexplode(c.relacl) a
  WHERE r.nspname <> 'ppg_privileged' AND a.grantee <> c.relowner
  UNION ALL
  SELECT format('%s %s %s %s', a.grantee::regrole, r.relation, a.privilege_type, t.attname)
  FROM rel r JOIN pg_attribute t ON t.attrelid = r.oid AND t.attnum > 0 AND NOT t.attisdropped, aclexplode(t.attacl) a
  WHERE r.nspname <> 'ppg_privileged'),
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
         EXISTS (SELECT FROM pg_trigger t WHERE t.tgrelid = to_regclass(s.tbl) AND t.tgname = s.name AND t.tgtype = s.tgtype
                   AND t.tgenabled IN ('O', 'A') AND t.tgfoid = to_regprocedure(s.fn) AND cardinality(t.tgattr::int2[]) = 0),
         format('on %s, function %s', s.tbl, s.fn)
  FROM trg_spec s WHERE s.stage = 3 OR (s.stage = 4 AND (SELECT applied FROM b4)) OR (s.stage = 6 AND (SELECT applied FROM b7))
  ---------------------------------------------------------------- T2: the guards (§4.1, §4.6.5)
  UNION ALL
  SELECT 'T2.' || e.name,
         NOT EXISTS (SELECT FROM reg g WHERE g.class IN (CASE e.name WHEN 'tenant_guard' THEN 'tenant' END, 'fcp') AND NOT EXISTS (
           SELECT FROM pg_policy p WHERE p.polrelid = g.oid AND p.polname = e.name AND NOT p.polpermissive AND p.polcmd = '*'
             AND p.polroles = ARRAY['ppg_app'::regrole]::oid[] AND pg_get_expr(p.polqual, p.polrelid) = e.expr
             AND pg_get_expr(p.polwithcheck, p.polrelid) = e.expr))
         OR (e.name = 'tenant_guard' AND NOT (SELECT applied FROM b4)),
         CASE WHEN e.name = 'tenant_guard' AND NOT (SELECT applied FROM b4) THEN 'from migration 0003'
              ELSE coalesce('missing or changed on: ' || (SELECT string_agg(g.relation, ', ') FROM reg g
                     WHERE g.class IN (CASE e.name WHEN 'tenant_guard' THEN 'tenant' END, 'fcp') AND NOT EXISTS (
                       SELECT FROM pg_policy p WHERE p.polrelid = g.oid AND p.polname = e.name AND NOT p.polpermissive
                         AND p.polcmd = '*' AND p.polroles = ARRAY['ppg_app'::regrole]::oid[]
                         AND pg_get_expr(p.polqual, p.polrelid) = e.expr AND pg_get_expr(p.polwithcheck, p.polrelid) = e.expr)),
                     'restrictive, for all commands, to ppg_app: ' || e.expr) END
  FROM guard_expr e
  UNION ALL
  -- R11-01: any other role with a policy on an FCP table needs both guards written to it.
  SELECT 'T2.fcp_guards_per_role',
         NOT EXISTS (SELECT FROM reg g JOIN pg_policy p ON p.polrelid = g.oid, unnest(p.polroles) x
                     WHERE g.class = 'fcp' AND (SELECT count(DISTINCT e.name) FROM guard_expr e JOIN pg_policy q
                       ON q.polrelid = g.oid AND NOT q.polpermissive AND q.polcmd = '*' AND x = ANY (q.polroles)
                       AND pg_get_expr(q.polqual, q.polrelid) = e.expr AND pg_get_expr(q.polwithcheck, q.polrelid) = e.expr) < 2),
         coalesce('a role without both guards on: ' || (SELECT string_agg(DISTINCT g.relation || ' (' || x::regrole || ')', ', ')
                     FROM reg g JOIN pg_policy p ON p.polrelid = g.oid, unnest(p.polroles) x
                     WHERE g.class = 'fcp' AND (SELECT count(DISTINCT e.name) FROM guard_expr e JOIN pg_policy q
                       ON q.polrelid = g.oid AND NOT q.polpermissive AND q.polcmd = '*' AND x = ANY (q.polroles)
                       AND pg_get_expr(q.polqual, q.polrelid) = e.expr AND pg_get_expr(q.polwithcheck, q.polrelid) = e.expr) < 2),
                  'every role with a policy on an FCP table has both guards')
  UNION ALL
  -- §4.6.3: keys to the FCP, unique rules inside it, and the two keys never updated.
  SELECT 'T2.fcp_keys',
         NOT EXISTS (SELECT FROM reg g WHERE g.class = 'fcp' AND (
           NOT EXISTS (SELECT FROM fk WHERE fk.conrelid = g.oid AND fk.confrelid = 'ppg.units'::regclass
                         AND (SELECT array_agg(a.attname::text ORDER BY a.attname) FROM pg_attribute a
                              WHERE a.attrelid = fk.conrelid AND a.attnum = ANY (fk.conkey)) = ARRAY['organization_id', 'unit_id'])
           OR EXISTS (SELECT FROM fk JOIN reg t ON t.oid = fk.confrelid WHERE fk.conrelid = g.oid AND t.class IN ('tenant', 'fcp')
                        AND (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = fk.conrelid AND a.attnum = ANY (fk.conkey)
                               AND a.attname IN ('organization_id', 'unit_id')) < 2)
           OR EXISTS (SELECT FROM pg_index i WHERE i.indrelid = g.oid AND i.indisunique
                        AND (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = g.oid AND a.attnum = ANY (i.indkey::int2[])
                               AND a.attname IN ('organization_id', 'unit_id')) < 2)
           OR EXISTS (SELECT FROM pg_roles x, pg_attribute a WHERE x.oid <> (SELECT relowner FROM rel WHERE rel.oid = g.oid)
                        AND NOT x.rolsuper AND x.rolname !~ '^pg_' AND a.attrelid = g.oid AND a.attname IN ('organization_id', 'unit_id')
                        AND has_column_privilege(x.oid, a.attrelid, a.attnum, 'UPDATE')))),
         coalesce('not as §4.6.3: ' || (SELECT string_agg(g.relation, ', ') FROM reg g WHERE g.class = 'fcp' AND (
           NOT EXISTS (SELECT FROM fk WHERE fk.conrelid = g.oid AND fk.confrelid = 'ppg.units'::regclass
                         AND (SELECT array_agg(a.attname::text ORDER BY a.attname) FROM pg_attribute a
                              WHERE a.attrelid = fk.conrelid AND a.attnum = ANY (fk.conkey)) = ARRAY['organization_id', 'unit_id'])
           OR EXISTS (SELECT FROM fk JOIN reg t ON t.oid = fk.confrelid WHERE fk.conrelid = g.oid AND t.class IN ('tenant', 'fcp')
                        AND (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = fk.conrelid AND a.attnum = ANY (fk.conkey)
                               AND a.attname IN ('organization_id', 'unit_id')) < 2)
           OR EXISTS (SELECT FROM pg_index i WHERE i.indrelid = g.oid AND i.indisunique
                        AND (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = g.oid AND a.attnum = ANY (i.indkey::int2[])
                               AND a.attname IN ('organization_id', 'unit_id')) < 2)
           OR EXISTS (SELECT FROM pg_roles x, pg_attribute a WHERE x.oid <> (SELECT relowner FROM rel WHERE rel.oid = g.oid)
                        AND NOT x.rolsuper AND x.rolname !~ '^pg_' AND a.attrelid = g.oid AND a.attname IN ('organization_id', 'unit_id')
                        AND has_column_privilege(x.oid, a.attrelid, a.attnum, 'UPDATE')))),
           'FCP tables: key to units(organization_id, id), links and unique rules include both keys, keys never updated')
  ---------------------------------------------------------------- T4: the policy manifest (§4.2, §7.4)
  UNION ALL
  SELECT 'T4.policies',
         (SELECT array_agg(line ORDER BY line) FROM pol) IS NOT DISTINCT FROM (SELECT array_agg(line ORDER BY line) FROM pol_spec),
         coalesce('missing: ' || (SELECT string_agg(line, '; ') FROM pol_spec WHERE line NOT IN (SELECT line FROM pol)) || ' ', '')
         || coalesce('extra: ' || (SELECT string_agg(line, '; ') FROM pol WHERE line NOT IN (SELECT line FROM pol_spec)), '')
         || CASE WHEN (SELECT array_agg(line ORDER BY line) FROM pol) IS NOT DISTINCT FROM (SELECT array_agg(line ORDER BY line) FROM pol_spec)
                 THEN (SELECT count(*) FROM pol) || ' policies, as §4.2' ELSE '' END
  UNION ALL
  SELECT 'T4.policy_functions_executable',
         NOT EXISTS (SELECT FROM pol p JOIN pg_depend d ON d.classid = 'pg_policy'::regclass AND d.objid = p.oid
                       AND d.refclassid = 'pg_proc'::regclass, unnest(p.polroles) x
                     WHERE x = 0 OR NOT has_function_privilege(x, d.refobjid, 'EXECUTE')),
         coalesce('not executable: ' || (SELECT string_agg(DISTINCT format('%s for %s', d.refobjid::regprocedure, x::regrole), ', ')
                     FROM pol p JOIN pg_depend d ON d.classid = 'pg_policy'::regclass AND d.objid = p.oid
                       AND d.refclassid = 'pg_proc'::regclass, unnest(p.polroles) x
                     WHERE x = 0 OR NOT has_function_privilege(x, d.refobjid, 'EXECUTE')),
                  'every function in a policy is executable by the role the policy is for')
  UNION ALL
  -- No cycle: policies read no other table directly, and call only ppg_security's definer functions, whose own
  -- tables have ppg_security policies that call nothing.
  SELECT 'T4.no_cycles',
         NOT EXISTS (SELECT FROM pol p JOIN pg_depend d ON d.classid = 'pg_policy'::regclass AND d.objid = p.oid
                     WHERE (d.refclassid = 'pg_class'::regclass AND d.refobjid <> p.polrelid)
                        OR (d.refclassid = 'pg_proc'::regclass AND (NOT EXISTS (SELECT FROM pg_proc f WHERE f.oid = d.refobjid
                              AND f.prosecdef AND f.proowner = 'ppg_security'::regrole)
                              OR 'ppg_security'::regrole = ANY (p.polroles)))),
         coalesce('reads another table or an unexpected function: ' || (SELECT string_agg(DISTINCT p.line, '; ')
                     FROM pol p JOIN pg_depend d ON d.classid = 'pg_policy'::regclass AND d.objid = p.oid
                     WHERE (d.refclassid = 'pg_class'::regclass AND d.refobjid <> p.polrelid)
                        OR (d.refclassid = 'pg_proc'::regclass AND (NOT EXISTS (SELECT FROM pg_proc f WHERE f.oid = d.refobjid
                              AND f.prosecdef AND f.proowner = 'ppg_security'::regrole)
                              OR 'ppg_security'::regrole = ANY (p.polroles)))),
                  'no policy reads another table; policy functions are ppg_security''s definer functions only')
  UNION ALL
  -- D-102: the audit writer sees the keys of its own Organization's FCPs only. T4.policies doesn't compare expressions.
  SELECT 'T4.units_audit_ids_scope',
         EXISTS (SELECT FROM pg_policy p WHERE p.polrelid = 'ppg.units'::regclass AND p.polname = 'units_audit_ids'
                   AND pg_get_expr(p.polqual, p.polrelid) = (SELECT expr FROM guard_expr WHERE name = 'tenant_guard')),
         coalesce((SELECT pg_get_expr(p.polqual, p.polrelid) FROM pg_policy p
                   WHERE p.polrelid = 'ppg.units'::regclass AND p.polname = 'units_audit_ids'), 'missing')
  WHERE (SELECT applied FROM b6)
  ---------------------------------------------------------------- T3a: grants (§3.4)
  UNION ALL
  SELECT 'T3a.grants',
         (SELECT array_agg(line ORDER BY line) FROM grant_actual) IS NOT DISTINCT FROM (SELECT array_agg(line ORDER BY line) FROM grant_spec),
         coalesce('missing: ' || (SELECT string_agg(line, '; ') FROM grant_spec WHERE line NOT IN (SELECT line FROM grant_actual)) || ' ', '')
         || coalesce('extra: ' || (SELECT string_agg(line, '; ') FROM grant_actual WHERE line NOT IN (SELECT line FROM grant_spec)), '')
         || CASE WHEN (SELECT array_agg(line ORDER BY line) FROM grant_actual) IS NOT DISTINCT FROM (SELECT array_agg(line ORDER BY line) FROM grant_spec)
                 THEN (SELECT count(*) FROM grant_actual) || ' table and column grants, as §3.4' ELSE '' END
  UNION ALL
  SELECT 'T3a.matches_registry',
         (SELECT applied FROM b4) = (to_regclass('ppg_identity.unit_memberships') IS NOT NULL)
         AND (SELECT applied FROM b4) = EXISTS (SELECT FROM pg_proc WHERE pronamespace = 'ppg_auth'::regnamespace)
         AND (SELECT applied FROM b5) = EXISTS (SELECT FROM pg_proc WHERE pronamespace = 'ppg_api'::regnamespace)
         AND ((SELECT applied FROM b4) OR NOT (SELECT applied FROM b5))
         AND (SELECT applied FROM b6) = (to_regprocedure('ppg_api.record_denial(text,text,uuid)') IS NOT NULL)
         AND ((SELECT applied FROM b5) OR NOT (SELECT applied FROM b6))
         AND (SELECT applied FROM b7) = (to_regprocedure('ppg_api.logout()') IS NOT NULL)
         AND ((SELECT applied FROM b6) OR NOT (SELECT applied FROM b7)),
         format('0003 in the registry %s, unit_memberships %s, functions in ppg_auth %s; 0004 in the registry %s, functions in ppg_api %s; '
                || '0005 in the registry %s, record_denial with an FCP ID %s; 0006 in the registry %s, logout %s',
                (SELECT applied FROM b4), to_regclass('ppg_identity.unit_memberships') IS NOT NULL,
                EXISTS (SELECT FROM pg_proc WHERE pronamespace = 'ppg_auth'::regnamespace), (SELECT applied FROM b5),
                EXISTS (SELECT FROM pg_proc WHERE pronamespace = 'ppg_api'::regnamespace), (SELECT applied FROM b6),
                to_regprocedure('ppg_api.record_denial(text,text,uuid)') IS NOT NULL,
                (SELECT applied FROM b7), to_regprocedure('ppg_api.logout()') IS NOT NULL)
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
  ---------------------------------------------------------------- T3a: the functions of migrations 0002 to 0006 (§3.5, §7.3)
  UNION ALL
  SELECT 'T3a.function.' || s.sig,
         p.oid IS NOT NULL AND p.proowner::regrole::text = s.owner AND p.prosecdef = s.definer AND p.provolatile = s.vol
         AND p.proconfig = ARRAY['search_path=pg_catalog, pg_temp'] AND p.proacl IS NOT NULL
         AND coalesce((SELECT array_agg(a.grantee::regrole::text ORDER BY a.grantee::regrole::text)
                       FROM aclexplode(p.proacl) a WHERE a.grantee <> p.proowner), '{}') = s.grantees,
         format('owner %s, definer %s, volatility %s, access %s', p.proowner::regrole, p.prosecdef, p.provolatile, p.proacl)
  FROM fn_spec s LEFT JOIN pg_proc p ON p.oid = to_regprocedure(s.sig)
  WHERE s.stage = 3 OR (s.stage = 4 AND (SELECT applied FROM b4)) OR (s.stage = 5 AND (SELECT applied FROM b5))
    OR (s.stage = 6 AND (SELECT applied FROM b7))
)
SELECT CASE WHEN ok IS TRUE THEN 'PASS' ELSE 'FAIL' END || '|' || id || '|' || coalesce(detail, '') FROM checks ORDER BY id;
