-- B2: runs after every migration, in the same transaction: the migration records itself.
SET LOCAL ROLE ppg_owner;
INSERT INTO ppg_meta.schema_migrations (name, sha256, applied_by) VALUES (:'name', :'sha', session_user);
RESET ROLE;
