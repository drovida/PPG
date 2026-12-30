-- B1 checks, read-only: T1, the B1 part of T3a, T25(7), and the logging settings (ADR-001 §3, §8.3b, §11, §14.2).
-- Run as the superuser in the ppg database. Prints one PASS or FAIL line per check.
BEGIN TRANSACTION READ ONLY;

WITH
role_spec(name, login, bypass, inherit) AS (VALUES
  ('ppg_owner', false, false, false), ('ppg_security', false, false, false),
  ('ppg_provisioner', false, false, false), ('ppg_audit_writer', false, false, false),
  ('ppg_ddl_logger', false, false, false), ('ppg_migrator', false, false, false),
  ('ppg_app', true, false, false), ('ppg_login', true, false, false), ('ppg_backup', true, true, true)),
ppg_role AS (SELECT r.oid, r.rolname FROM pg_roles r JOIN role_spec s ON s.name = r.rolname),
-- §3.2b. ppg_backup is left out: it reads everything through pg_read_all_data.
usage_spec(schema, role) AS (VALUES
  ('ppg_identity', 'ppg_owner'), ('ppg_identity', 'ppg_provisioner'), ('ppg_identity', 'ppg_security'),
  ('ppg', 'ppg_app'), ('ppg', 'ppg_audit_writer'), ('ppg', 'ppg_owner'), ('ppg', 'ppg_provisioner'),
  ('ppg_audit', 'ppg_audit_writer'), ('ppg_audit', 'ppg_owner'), ('ppg_audit', 'ppg_provisioner'), ('ppg_audit', 'ppg_security'),
  ('ppg_auth', 'ppg_app'), ('ppg_auth', 'ppg_audit_writer'), ('ppg_auth', 'ppg_owner'), ('ppg_auth', 'ppg_provisioner'),
  ('ppg_auth', 'ppg_security'),
  ('ppg_api', 'ppg_app'), ('ppg_api', 'ppg_login'), ('ppg_api', 'ppg_owner'),
  ('ppg_admin', 'ppg_migrator'), ('ppg_admin', 'ppg_owner'),
  ('ppg_meta', 'ppg_app'), ('ppg_meta', 'ppg_owner'),
  ('ppg_privileged', 'ppg_ddl_logger'), ('ppg_privileged', 'ppg_owner')),
schema_spec(schema, owner) AS (VALUES
  ('public', 'pg_database_owner'), ('ppg_identity', 'ppg_owner'), ('ppg', 'ppg_owner'), ('ppg_audit', 'ppg_owner'),
  ('ppg_auth', 'ppg_owner'), ('ppg_api', 'ppg_owner'), ('ppg_admin', 'ppg_owner'), ('ppg_meta', 'ppg_owner'),
  ('ppg_privileged', 'postgres')),
hba(n, line) AS (VALUES
  (1, 'host replication all all reject'), (2, 'local replication all reject'),
  (3, 'host ppg,/^ppg_test_[0-9a-f]+$ ppg_app 127.0.0.1 scram-sha-256'),
  (4, 'host ppg,/^ppg_test_[0-9a-f]+$ ppg_app ::1 scram-sha-256'),
  (5, 'host ppg,/^ppg_test_[0-9a-f]+$ ppg_login 127.0.0.1 scram-sha-256'),
  (6, 'host ppg,/^ppg_test_[0-9a-f]+$ ppg_login ::1 scram-sha-256'),
  (7, 'host ppg,/^ppg_test_[0-9a-f]+$ ppg_migrator 127.0.0.1 scram-sha-256'),
  (8, 'host ppg,/^ppg_test_[0-9a-f]+$ ppg_migrator ::1 scram-sha-256'),
  (9, 'host ppg ppg_backup 127.0.0.1 scram-sha-256'), (10, 'host ppg ppg_backup ::1 scram-sha-256'),
  (11, 'host all ppg_app,ppg_login,ppg_migrator,ppg_backup all reject'),
  (12, 'local all ppg_app,ppg_login,ppg_migrator,ppg_backup reject'),
  (13, 'host all postgres 127.0.0.1 scram-sha-256'), (14, 'host all postgres ::1 scram-sha-256'),
  (15, 'host all all all reject'), (16, 'local all all reject')),
checks(id, ok, detail) AS (
  ---------------------------------------------------------------- T1: roles (§3.1)
  SELECT 'T1.role.' || s.name,
         r.oid IS NOT NULL AND r.rolcanlogin = s.login AND r.rolbypassrls = s.bypass AND r.rolinherit = s.inherit
         AND NOT (r.rolsuper OR r.rolcreaterole OR r.rolcreatedb OR r.rolreplication)
         AND r.rolconnlimit = -1 AND r.rolvaliduntil IS NULL,
         format('login %s, bypass %s, inherit %s, superuser %s, create role %s, create db %s, replication %s, '
                'connection limit %s, valid until %s', r.rolcanlogin, r.rolbypassrls, r.rolinherit, r.rolsuper,
                r.rolcreaterole, r.rolcreatedb, r.rolreplication, r.rolconnlimit, coalesce(r.rolvaliduntil::text, 'none'))
  FROM role_spec s LEFT JOIN pg_roles r ON r.rolname = s.name
  UNION ALL
  SELECT 'T1.no_other_roles',
         (SELECT array_agg(rolname::text ORDER BY rolname) FROM pg_roles WHERE rolname !~ '^pg_')
           = (SELECT array_agg(n ORDER BY n) FROM (SELECT name FROM role_spec UNION ALL SELECT 'postgres') AS v(n)),
         (SELECT string_agg(rolname, ', ' ORDER BY rolname) FROM pg_roles WHERE rolname !~ '^pg_')
  UNION ALL
  SELECT 'T1.superuser_only_postgres',
         (SELECT array_agg(rolname::text) FROM pg_roles WHERE rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication)
           = ARRAY['postgres'],
         (SELECT string_agg(rolname, ', ') FROM pg_roles WHERE rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication)
  UNION ALL
  SELECT 'T1.bypass_only_postgres_and_backup',
         (SELECT array_agg(rolname::text ORDER BY rolname) FROM pg_roles WHERE rolbypassrls) = ARRAY['postgres', 'ppg_backup'],
         (SELECT string_agg(rolname, ', ' ORDER BY rolname) FROM pg_roles WHERE rolbypassrls)
  UNION ALL
  SELECT 'T1.no_passwords',
         NOT EXISTS (SELECT FROM pg_authid a JOIN role_spec s ON s.name = a.rolname WHERE a.rolpassword IS NOT NULL),
         'no PPG role has a password yet'
  ---------------------------------------------------------------- T1: memberships (§3.3, M2 between windows)
  UNION ALL
  SELECT 'T1.memberships',
         coalesce((SELECT array_agg(format('%s in %s, inherit %s, admin %s', m.member::regrole, m.roleid::regrole,
                                           m.inherit_option, m.admin_option) ORDER BY m.member::regrole::text, m.roleid::regrole::text)
                   FROM pg_auth_members m
                   WHERE m.member IN (SELECT oid FROM ppg_role) OR m.roleid IN (SELECT oid FROM ppg_role)), '{}')
           = ARRAY['ppg_backup in pg_read_all_data, inherit t, admin f'],
         coalesce((SELECT string_agg(format('%s in %s (set %s)', m.member::regrole, m.roleid::regrole, m.set_option), '; ')
                   FROM pg_auth_members m
                   WHERE m.member IN (SELECT oid FROM ppg_role) OR m.roleid IN (SELECT oid FROM ppg_role)), 'none')
  UNION ALL
  SELECT 'T1.migrator_between_windows',
         r.rolcanlogin = false AND NOT EXISTS (SELECT FROM pg_auth_members m WHERE m.member = r.oid),
         'no login, no memberships (M2, D-082)'
  FROM pg_roles r WHERE r.rolname = 'ppg_migrator'
  UNION ALL
  SELECT 'T1.ddl_logger_alone',
         NOT EXISTS (SELECT FROM pg_auth_members m WHERE r.oid IN (m.member, m.roleid)),
         'ppg_ddl_logger has no members and no memberships'
  FROM pg_roles r WHERE r.rolname = 'ppg_ddl_logger'
  ---------------------------------------------------------------- Role settings (§8.3, §10)
  UNION ALL
  SELECT 'T1.role_settings',
         (SELECT array_agg(format('%s: %s', s.setrole::regrole, array_to_string(s.setconfig, ', '))
                           ORDER BY s.setrole::regrole::text)
          FROM pg_db_role_setting s WHERE s.setdatabase = 0) -- setrole 0, shown as -, is ALTER ROLE ALL
           = ARRAY['postgres: log_statement=all',
                   'ppg_app: default_transaction_isolation=read committed, statement_timeout=5s, idle_in_transaction_session_timeout=10s, transaction_timeout=15s',
                   'ppg_backup: log_statement=all',
                   'ppg_login: default_transaction_isolation=read committed, statement_timeout=5s, idle_in_transaction_session_timeout=10s, transaction_timeout=15s',
                   'ppg_migrator: log_statement=all'],
         (SELECT string_agg(format('%s: %s', s.setrole::regrole, array_to_string(s.setconfig, ', ')), '; '
                            ORDER BY s.setrole::regrole::text)
          FROM pg_db_role_setting s)
  ---------------------------------------------------------------- T3a: the database (§3.2a)
  UNION ALL
  SELECT 'T3a.database',
         d.datdba = 'postgres'::regrole AND NOT d.datistemplate AND d.datallowconn AND d.datacl IS NOT NULL
         AND NOT EXISTS (SELECT FROM aclexplode(d.datacl) a WHERE a.grantee = 0)
         AND NOT EXISTS (SELECT FROM pg_db_role_setting s WHERE s.setdatabase = d.oid),
         format('owner %s, template %s, connections allowed %s, access %s', d.datdba::regrole, d.datistemplate,
                d.datallowconn, d.datacl)
  FROM pg_database d WHERE d.datname = 'ppg'
  UNION ALL
  SELECT 'T3a.database.' || r.rolname,
         has_database_privilege(r.rolname, 'ppg', 'CONNECT') = (r.rolname IN ('ppg_app', 'ppg_login', 'ppg_migrator', 'ppg_backup'))
         AND NOT has_database_privilege(r.rolname, 'ppg', 'CREATE')
         AND NOT has_database_privilege(r.rolname, 'ppg', 'TEMPORARY'),
         format('connect %s, create %s, temporary %s', has_database_privilege(r.rolname, 'ppg', 'CONNECT'),
                has_database_privilege(r.rolname, 'ppg', 'CREATE'), has_database_privilege(r.rolname, 'ppg', 'TEMPORARY'))
  FROM ppg_role r
  ---------------------------------------------------------------- T3a: schemas (§3.2b)
  UNION ALL
  SELECT 'T3a.schemas',
         (SELECT array_agg(nspname::text ORDER BY nspname) FROM pg_namespace
          WHERE nspname !~ '^pg_' AND nspname <> 'information_schema')
           = (SELECT array_agg(schema ORDER BY schema) FROM schema_spec),
         (SELECT string_agg(nspname, ', ' ORDER BY nspname) FROM pg_namespace
          WHERE nspname !~ '^pg_' AND nspname <> 'information_schema') || ' (ppg_ext left out: OPEN, §3.2b)'
  UNION ALL
  SELECT 'T3a.schema.' || s.schema,
         n.nspowner::regrole::text = s.owner
         AND coalesce((SELECT array_agg(r.rolname::text ORDER BY r.rolname) FROM ppg_role r
                       WHERE r.rolname <> 'ppg_backup' AND has_schema_privilege(r.rolname, n.nspname, 'USAGE')), '{}')
             = coalesce((SELECT array_agg(u.role ORDER BY u.role) FROM usage_spec u WHERE u.schema = s.schema), '{}')
         AND coalesce((SELECT array_agg(r.rolname::text) FROM ppg_role r
                       WHERE has_schema_privilege(r.rolname, n.nspname, 'CREATE')), '{}')
             = CASE WHEN s.owner = 'ppg_owner' THEN ARRAY['ppg_owner'] ELSE '{}'::text[] END
         AND NOT EXISTS (SELECT FROM aclexplode(n.nspacl) a WHERE a.grantee = 0),
         format('owner %s; usage %s; create %s', n.nspowner::regrole,
                coalesce((SELECT string_agg(r.rolname, ', ' ORDER BY r.rolname) FROM ppg_role r
                          WHERE r.rolname <> 'ppg_backup' AND has_schema_privilege(r.rolname, n.nspname, 'USAGE')), 'none'),
                coalesce((SELECT string_agg(r.rolname, ', ') FROM ppg_role r
                          WHERE has_schema_privilege(r.rolname, n.nspname, 'CREATE')), 'none'))
  FROM schema_spec s LEFT JOIN pg_namespace n ON n.nspname = s.schema
  UNION ALL
  SELECT 'T3a.backup_reads_all_schemas',
         bool_and(has_schema_privilege('ppg_backup', s.schema, 'USAGE') AND NOT has_schema_privilege('ppg_backup', s.schema, 'CREATE')),
         'USAGE through pg_read_all_data, no CREATE'
  FROM schema_spec s
  ---------------------------------------------------------------- T3a: tables (§3.4)
  UNION ALL
  -- The change log (B1); the migration registry after migration 0001 (B2); Feature 01's tables after 0002 (B3);
  -- the FCP assignments after 0003 (B4); the failure rows after 0006 (M2). checks_schema.sql then checks them against the table registry (T2).
  SELECT 'T3a.tables',
         (SELECT array_agg(c.oid::regclass::text ORDER BY c.oid::regclass::text COLLATE "C") FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname ~ '^ppg' AND c.relkind IN ('r', 'p', 'v', 'm', 'f'))
           IN (ARRAY['ppg_privileged.ddl_log'], ARRAY['ppg_meta.schema_migrations', 'ppg_privileged.ddl_log'],
               ARRAY['ppg.organizations', 'ppg.units', 'ppg_audit.audit_events', 'ppg_identity.memberships',
                     'ppg_identity.sessions', 'ppg_identity.users', 'ppg_meta.schema_migrations',
                     'ppg_meta.table_classification', 'ppg_privileged.ddl_log'],
               ARRAY['ppg.organizations', 'ppg.units', 'ppg_audit.audit_events', 'ppg_identity.memberships',
                     'ppg_identity.sessions', 'ppg_identity.unit_memberships', 'ppg_identity.users',
                     'ppg_meta.schema_migrations', 'ppg_meta.table_classification', 'ppg_privileged.ddl_log'],
               ARRAY['ppg.organizations', 'ppg.units', 'ppg_audit.audit_events', 'ppg_audit.audit_failures', 'ppg_identity.memberships',
                     'ppg_identity.sessions', 'ppg_identity.unit_memberships', 'ppg_identity.users',
                     'ppg_meta.schema_migrations', 'ppg_meta.table_classification', 'ppg_privileged.ddl_log']),
         (SELECT string_agg(c.oid::regclass::text, ', ' ORDER BY c.oid::regclass::text) FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname ~ '^ppg' AND c.relkind IN ('r', 'p', 'v', 'm', 'f'))
  UNION ALL
  SELECT 'T3a.migration_registry',
         c.oid IS NULL OR (c.relowner = 'ppg_owner'::regrole
           AND NOT EXISTS (SELECT FROM aclexplode(c.relacl) a WHERE a.grantee <> c.relowner)
           AND NOT EXISTS (SELECT FROM pg_attribute a, aclexplode(a.attacl) x WHERE a.attrelid = c.oid)
           AND EXISTS (SELECT FROM pg_trigger t WHERE t.tgrelid = c.oid AND t.tgenabled = 'O'
                       AND t.tgfoid = 'ppg_privileged.deny_truncate()'::regprocedure)),
         CASE WHEN c.oid IS NULL THEN 'not created yet (migration 0001)'
              ELSE format('owner %s, access %s, truncate guard on', c.relowner::regrole, coalesce(c.relacl::text, 'owner only')) END
  FROM (SELECT to_regclass('ppg_meta.schema_migrations') AS oid) r LEFT JOIN pg_class c ON c.oid = r.oid
  UNION ALL
  SELECT 'T3a.ddl_log',
         c.relowner = 'postgres'::regrole AND NOT c.relrowsecurity
         AND NOT EXISTS (SELECT FROM aclexplode(c.relacl) a WHERE a.grantee <> c.relowner)
         AND (SELECT array_agg(a.attname::text || ' ' || x.privilege_type || ' ' || x.grantee::regrole::text ORDER BY a.attnum)
              FROM pg_attribute a, aclexplode(a.attacl) x WHERE a.attrelid = c.oid)
             = (SELECT array_agg(col || ' INSERT ppg_ddl_logger' ORDER BY ord) FROM unnest(ARRAY['event', 'command_tag',
                  'object_type', 'schema_name', 'object_identity', 'in_extension', 'is_original', 'is_normal',
                  'is_temporary', 'no_objects', 'login_role', 'set_role', 'txid']) WITH ORDINALITY AS t(col, ord)),
         format('owner %s, row security %s; column rights: %s', c.relowner::regrole, c.relrowsecurity,
                (SELECT string_agg(a.attname || ' ' || x.privilege_type || ' ' || x.grantee::regrole::text, ', ' ORDER BY a.attnum)
                 FROM pg_attribute a, aclexplode(a.attacl) x WHERE a.attrelid = c.oid))
  FROM pg_class c WHERE c.oid = 'ppg_privileged.ddl_log'::regclass
  UNION ALL
  SELECT 'T3a.no_truncate_grants',
         NOT EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace, aclexplode(c.relacl) a
                     WHERE n.nspname ~ '^ppg' AND a.privilege_type = 'TRUNCATE' AND a.grantee <> c.relowner),
         'TRUNCATE is granted to no role'
  ---------------------------------------------------------------- T3a, T25(7): functions (§3.5, §8.3b)
  UNION ALL
  SELECT 'T3a.functions',
         (SELECT array_agg(p.oid::regprocedure::text ORDER BY p.oid::regprocedure::text COLLATE "C") FROM pg_proc p
          JOIN pg_namespace n ON n.oid = p.pronamespace
          WHERE n.nspname ~ '^ppg')
           IN (ARRAY['ppg_privileged.deny_truncate()', 'ppg_privileged.log_ddl()'],
               -- after migrations 0002 (B3) and 0003 (B4); their properties are in checks_schema.sql
               ARRAY['ppg.organizations_fixed()', 'ppg.units_fixed()', 'ppg_audit.audit_events_append_only()',
                     'ppg_privileged.deny_truncate()', 'ppg_privileged.log_ddl()'],
               ARRAY['ppg.organizations_fixed()', 'ppg.units_fixed()', 'ppg_audit.audit_events_append_only()',
                     'ppg_audit.on_unit_insert()', 'ppg_audit.write_event(text,uuid,uuid,text,text,jsonb)',
                     'ppg_auth.current_org()', 'ppg_auth.current_org_role()', 'ppg_auth.current_unit()',
                     'ppg_auth.current_unit_roles()', 'ppg_auth.is_org_admin(uuid,uuid)', 'ppg_auth.is_platform_admin_session()',
                     'ppg_auth.lock_member(uuid,uuid)', 'ppg_auth.may_approve_unit(uuid)', 'ppg_auth.my_memberships()',
                     'ppg_auth.my_units()', 'ppg_auth.session_user_id()', 'ppg_identity.block_admin_membership()',
                     'ppg_identity.freeze_unit_approval()', 'ppg_privileged.deny_truncate()', 'ppg_privileged.log_ddl()'],
               -- after migration 0004 (B4 Part 2)
               ARRAY['ppg.organizations_fixed()', 'ppg.units_fixed()',
                     'ppg_api.approve_unit_assignment(uuid,uuid,text)', 'ppg_api.correct_unit_name(uuid,text,text)',
                     'ppg_api.create_organization(text,text,text,text,text)', 'ppg_api.list_organizations_for_admin()',
                     'ppg_api.record_denial(text,text)', 'ppg_api.remove_unit_assignment(uuid,uuid,text)',
                     'ppg_api.request_unit_assignment(uuid,uuid,text)',
                     'ppg_api.set_organization_country_and_format(uuid,text,text,text,text)',
                     'ppg_audit.audit_events_append_only()',
                     'ppg_audit.on_unit_insert()', 'ppg_audit.write_event(text,uuid,uuid,text,text,jsonb)',
                     'ppg_auth.current_org()', 'ppg_auth.current_org_role()', 'ppg_auth.current_unit()',
                     'ppg_auth.current_unit_roles()', 'ppg_auth.is_org_admin(uuid,uuid)', 'ppg_auth.is_platform_admin_session()',
                     'ppg_auth.lock_member(uuid,uuid)', 'ppg_auth.may_approve_unit(uuid)', 'ppg_auth.my_memberships()',
                     'ppg_auth.my_units()', 'ppg_auth.session_user_id()', 'ppg_identity.block_admin_membership()',
                     'ppg_identity.freeze_unit_approval()', 'ppg_privileged.deny_truncate()', 'ppg_privileged.log_ddl()'],
               -- after migration 0005 (D-102): record_denial takes a third, optional value
               ARRAY['ppg.organizations_fixed()', 'ppg.units_fixed()',
                     'ppg_api.approve_unit_assignment(uuid,uuid,text)', 'ppg_api.correct_unit_name(uuid,text,text)',
                     'ppg_api.create_organization(text,text,text,text,text)', 'ppg_api.list_organizations_for_admin()',
                     'ppg_api.record_denial(text,text,uuid)', 'ppg_api.remove_unit_assignment(uuid,uuid,text)',
                     'ppg_api.request_unit_assignment(uuid,uuid,text)',
                     'ppg_api.set_organization_country_and_format(uuid,text,text,text,text)',
                     'ppg_audit.audit_events_append_only()',
                     'ppg_audit.on_unit_insert()', 'ppg_audit.write_event(text,uuid,uuid,text,text,jsonb)',
                     'ppg_auth.current_org()', 'ppg_auth.current_org_role()', 'ppg_auth.current_unit()',
                     'ppg_auth.current_unit_roles()', 'ppg_auth.is_org_admin(uuid,uuid)', 'ppg_auth.is_platform_admin_session()',
                     'ppg_auth.lock_member(uuid,uuid)', 'ppg_auth.may_approve_unit(uuid)', 'ppg_auth.my_memberships()',
                     'ppg_auth.my_units()', 'ppg_auth.session_user_id()', 'ppg_identity.block_admin_membership()',
                     'ppg_identity.freeze_unit_approval()', 'ppg_privileged.deny_truncate()', 'ppg_privileged.log_ddl()'],
               -- after migration 0006 (M2)
               ARRAY['ppg.organizations_fixed()', 'ppg.units_fixed()', 'ppg_admin.create_user(text,text,text,boolean)',
                     'ppg_api.approve_unit_assignment(uuid,uuid,text)', 'ppg_api.correct_unit_name(uuid,text,text)',
                     'ppg_api.create_organization(text,text,text,text,text)', 'ppg_api.current_user_profile()',
                     'ppg_api.end_session()', 'ppg_api.list_organizations_for_admin()', 'ppg_api.login_fail(uuid)',
                     'ppg_api.login_lookup(text)', 'ppg_api.login_succeed(uuid,integer)', 'ppg_api.logout()',
                     'ppg_api.purge_expired_sessions()', 'ppg_api.record_denial(text,text,uuid)',
                     'ppg_api.remove_unit_assignment(uuid,uuid,text)', 'ppg_api.remove_unit_assignment_fallback(uuid,uuid,text)',
                     'ppg_api.request_unit_assignment(uuid,uuid,text)', 'ppg_api.revoke_session()', 'ppg_api.sessions_exist()',
                     'ppg_api.set_organization_country_and_format(uuid,text,text,text,text)',
                     'ppg_audit.audit_events_append_only()',
                     'ppg_audit.on_unit_insert()', 'ppg_audit.write_event(text,uuid,uuid,text,text,jsonb)',
                     'ppg_audit.write_failure(text,uuid,uuid,uuid,text)',
                     'ppg_auth.current_org()', 'ppg_auth.current_org_role()', 'ppg_auth.current_unit()',
                     'ppg_auth.current_unit_roles()', 'ppg_auth.is_org_admin(uuid,uuid)', 'ppg_auth.is_platform_admin_session()',
                     'ppg_auth.lock_member(uuid,uuid)', 'ppg_auth.may_approve_unit(uuid)', 'ppg_auth.my_memberships()',
                     'ppg_auth.my_units()', 'ppg_auth.session_user_id()', 'ppg_identity.block_admin_membership()',
                     'ppg_identity.freeze_unit_approval()', 'ppg_privileged.deny_truncate()', 'ppg_privileged.log_ddl()']),
         (SELECT string_agg(p.oid::regprocedure::text, ', ' ORDER BY p.oid::regprocedure::text) FROM pg_proc p
          JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname ~ '^ppg')
  UNION ALL
  SELECT 'T25.7.log_ddl',
         p.proowner = 'ppg_ddl_logger'::regrole AND p.prosecdef AND p.proconfig = ARRAY['search_path=pg_catalog, pg_temp']
         AND p.prorettype = 'event_trigger'::regtype AND p.proacl IS NOT NULL
         AND NOT EXISTS (SELECT FROM aclexplode(p.proacl) a WHERE a.grantee <> p.proowner),
         format('owner %s, definer %s, %s, access %s', p.proowner::regrole, p.prosecdef, array_to_string(p.proconfig, ';'), p.proacl)
  FROM pg_proc p WHERE p.oid = 'ppg_privileged.log_ddl()'::regprocedure
  UNION ALL
  SELECT 'T3a.deny_truncate',
         p.proowner = 'postgres'::regrole AND NOT p.prosecdef AND p.proconfig = ARRAY['search_path=pg_catalog, pg_temp']
         AND p.proacl IS NOT NULL
         AND (SELECT array_agg(a.grantee::regrole::text ORDER BY a.grantee::regrole::text) FROM aclexplode(p.proacl) a
              WHERE a.grantee <> p.proowner)
             = ARRAY['ppg_owner'],
         format('owner %s, definer %s, access %s', p.proowner::regrole, p.prosecdef, p.proacl)
  FROM pg_proc p WHERE p.oid = 'ppg_privileged.deny_truncate()'::regprocedure
  UNION ALL
  SELECT 'T25.7.event_triggers',
         (SELECT array_agg(format('%s on %s, owner %s, enabled %s, function %s', e.evtname, e.evtevent, e.evtowner::regrole,
                                  e.evtenabled, e.evtfoid::regprocedure) ORDER BY e.evtname) FROM pg_event_trigger e)
           = ARRAY['ppg_ddl_drop on sql_drop, owner postgres, enabled O, function ppg_privileged.log_ddl()',
                   'ppg_ddl_end on ddl_command_end, owner postgres, enabled O, function ppg_privileged.log_ddl()'],
         (SELECT string_agg(format('%s on %s (%s)', e.evtname, e.evtevent, e.evtenabled), '; ') FROM pg_event_trigger e)
  UNION ALL
  SELECT 'T3a.function_defaults',
         (SELECT array_agg(d.defaclrole::regrole::text ORDER BY d.defaclrole::regrole::text) FROM pg_default_acl d
          WHERE d.defaclobjtype = 'f' AND d.defaclnamespace = 0
            AND NOT EXISTS (SELECT FROM aclexplode(d.defaclacl) a WHERE a.grantee = 0))
           = ARRAY['postgres', 'ppg_audit_writer', 'ppg_ddl_logger', 'ppg_owner', 'ppg_provisioner', 'ppg_security'],
         'new functions get no PUBLIC EXECUTE'
  ---------------------------------------------------------------- T3a: pg_hba (§3.2c)
  UNION ALL
  SELECT 'T3a.pg_hba',
         (SELECT count(*) FROM pg_hba_file_rules WHERE error IS NOT NULL) = 0
         AND (SELECT array_agg(concat_ws(' ', r.type, array_to_string(r.database, ','), array_to_string(r.user_name, ','),
                                         r.address, r.auth_method) ORDER BY r.rule_number) FROM pg_hba_file_rules r)
             = (SELECT array_agg(line ORDER BY n) FROM hba),
         (SELECT count(*) FROM pg_hba_file_rules) || ' rules, in the §3.2c order'
  ---------------------------------------------------------------- Logging (§11, §8.3)
  UNION ALL
  -- The server-wide value from the configuration files: this session's own value can come from a role setting
  -- (postgres has log_statement = all).
  SELECT 'T18.setting.' || s.name, f.setting = s.want,
         format('server %s, this session %s', coalesce(f.setting, 'not in the files'), current_setting(s.name))
  FROM (VALUES ('log_statement', 'ddl'), ('log_parameter_max_length', '0'), ('log_parameter_max_length_on_error', '0'),
               ('log_error_verbosity', 'terse'), ('log_connections', 'on'), ('log_disconnections', 'on'),
               ('lc_messages', 'C'), ('listen_addresses', 'localhost'), ('password_encryption', 'scram-sha-256'))
       AS s(name, want)
  LEFT JOIN pg_file_settings f ON f.name = s.name AND f.applied AND f.error IS NULL
  UNION ALL
  SELECT 'T18.no_auto_explain',
         concat_ws(',', current_setting('shared_preload_libraries'), current_setting('session_preload_libraries'),
                   current_setting('local_preload_libraries')) !~ 'auto_explain',
         'auto_explain is not loaded'
  UNION ALL
  SELECT 'T3a.instance_marker',
         (coalesce(current_setting('ppg.instance_purpose', true), '') = 'development') <>
         (coalesce(current_setting('ppg.disposable_instance', true), '') = 'on'),
         format('instance_purpose %s, disposable_instance %s, port %s', coalesce(current_setting('ppg.instance_purpose', true), 'not set'),
                coalesce(current_setting('ppg.disposable_instance', true), 'not set'), current_setting('port'))
)
SELECT CASE WHEN ok IS TRUE THEN 'PASS' ELSE 'FAIL' END || '|' || id || '|' || coalesce(detail, '') FROM checks ORDER BY id;

COMMIT;
