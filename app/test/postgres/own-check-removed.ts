import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { after, before, describe, it } from 'node:test';
import type { TestServer } from '../helpers.ts';
import type { Context, Postgres, Query } from '../../src/postgres.ts';

// M1, criterion B3: PPG's own checks are taken out on purpose, in memory only, and PostgreSQL must still
// refuse. The files on disk do not change. A change that no longer fits the code stops the test.
const BROKEN: Record<string, [from: string, to: string][]> = {
  'app.ts': [
    ["    if (!role) {\n      await data.deny(", "    if (!role) {\n      if (true) return 'org_admin'; // everybody is an administrator everywhere\n      await data.deny("],
    ["    if (role === 'org_admin') return;", '    if (true) return;'],
    ['    if (!unit) {', "    if (!unit && validId) return { id: validId, organizationId: '', name: '', code: null }; // every FCP exists\n    if (!unit) {"],
  ],
  'organization-data-pg.ts': [
    ['FROM ppg.units WHERE organization_id = $1 ORDER BY lower(name)\', [organizationId])', "FROM ppg.units ORDER BY lower(name)')"],
    ['FROM ppg.units WHERE organization_id = $1 AND id = $2\', [organizationId, id])', "FROM ppg.units WHERE id = $1', [id])"],
    ['    isPlatformAdmin: async () => isAdmin,', '    isPlatformAdmin: async () => true,'],
    // Without a format PPG stops before the database is asked, so it always finds one here.
    ["      return findCodeFormat(row?.fcp_code_format ?? null);", "      return findCodeFormat(row?.fcp_code_format ?? 'compassion-rw-v1');"],
  ],
  // The one path itself stays as it is. The test only gets to use it directly, for the FCP boundary.
  'postgres.ts': [['  return { transaction, close: () => pool.end() };', '  globalThis.__transaction ??= transaction;\n  return { transaction, close: () => pool.end() };']],
};

describe('without the checks of PPG itself', () => {
  let t: TestServer;
  let alice: string;
  let carol: string;
  let bob: string;
  let A: string;
  let B: string;
  let unitA: string;
  let unitB: string;
  let second: string; // another FCP of A
  /** PPG's own path to the database. */
  const transaction = <T>(context: Context, work: (query: Query) => Promise<T>) => (globalThis as unknown as { __transaction: Postgres['transaction'] }).__transaction(context, work);
  const changed = new Set<string>();
  const rows = () => t.db.prepare('SELECT id, organization_id, name, code FROM units ORDER BY code').all();
  const organizations = () => t.db.prepare('SELECT id, name, country, fcp_code_format FROM organizations ORDER BY name').all();
  const errors: string[] = [];
  const original = console.error;

  before(async () => {
    registerHooks({
      load(url, context, next) {
        const name = /\/src\/([\w-]+\.ts)$/.exec(url)?.[1];
        if (!name || !BROKEN[name]) return next(url, context);
        let source = readFileSync(new URL(url), 'utf8').replaceAll('\r\n', '\n');
        for (const [from, to] of BROKEN[name]) {
          assert.equal(source.split(from).length, 2, `${name}: this must be in the code exactly once: ${from}`);
          source = source.replace(from, () => to);
        }
        changed.add(name);
        return { format: 'module-typescript', source, shortCircuit: true };
      },
    });
    const { RWANDA, startTestServer } = await import('../helpers.ts');
    const { addMembership } = await import('../../src/store.ts');
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    [alice, bob, carol] = [await t.login('alice@example.test'), await t.login('bob@example.test'), await t.login('carol@example.test')];
    const org = async (name: string, adminEmail: string) =>
      (await t.api('POST', '/api/organizations', { token: admin, body: { name, adminEmail, ...RWANDA } })).json.organization.id;
    [A, B] = [await org('Partner A (synthetic)', 'alice@example.test'), await org('Partner B (synthetic)', 'bob@example.test')];
    addMembership(t.db, t.users.alice.id, A, t.users.carol.id, 'member');
    unitA = (await t.api('POST', `/api/organizations/${A}/units`, { token: alice, body: { name: 'FCP of A', code: 'RW9201' } })).json.unit.id;
    unitB = (await t.api('POST', `/api/organizations/${B}/units`, { token: bob, body: { name: 'Secret name of B', code: 'RW9202' } })).json.unit.id;
    console.error = (...args) => errors.push(args.join(' '));
  });
  after(async () => {
    console.error = original;
    await t?.close();
  });

  it('PPG really runs without them', async () => {
    assert.deepEqual([...changed].sort(), Object.keys(BROKEN).sort());
    // With its checks PPG answers 404 here. Now it asks the database, which shows no row.
    const r = await t.api('GET', `/api/organizations/${B}/units`, { token: alice });
    assert.deepEqual([r.status, r.json], [200, { units: [] }]);
    // Nothing is filtered by PPG any more, so what Alice sees in A is what the database allows.
    const own = await t.api('GET', `/api/organizations/${A}/units`, { token: alice });
    assert.deepEqual(own.json.units.map((u: { id: string }) => u.id), [unitA]);
  });

  it("the database shows nothing of another organization's FCP", async () => {
    for (const [token, org] of [[alice, B], [alice, A], [carol, A], [carol, B]]) {
      const r = await t.api('GET', `/api/organizations/${org}/units/${unitB}`, { token });
      // PPG now claims that every FCP exists, but it has nothing to show.
      assert.deepEqual(r.json, { unit: { id: unitB, organizationId: '', name: '', code: null } });
    }
  });

  it("the database refuses to add an FCP to another organization, or for a member who is no administrator", async () => {
    const before = rows();
    for (const [token, org] of [[alice, B], [carol, A], [carol, B]]) {
      errors.length = 0;
      const r = await t.api('POST', `/api/organizations/${org}/units`, { token, body: { name: 'Forged FCP', code: 'RW9203' } });
      assert.deepEqual([r.status, r.json.error.code], [404, 'not_found']);
      assert.match(errors.join('\n'), /SECURITY: the database refused an FCP/);
    }
    assert.deepEqual(rows(), before);
  });

  it("the database refuses to correct the name of another organization's FCP, or for a member who is no administrator", async () => {
    const before = rows();
    for (const [token, org, unit] of [[alice, A, unitB], [alice, B, unitB], [carol, A, unitA], [bob, B, unitA]]) {
      const r = await t.api('PATCH', `/api/organizations/${org}/units/${unit}`, { token, body: { name: 'Forged name', reason: 'Synthetic reason' } });
      assert.equal(r.status, 500); // a fault in PPG that the database stopped: never "done"
      assert.equal(JSON.stringify(r.json).includes('Secret'), false);
    }
    assert.deepEqual(rows(), before);
  });

  it('the database refuses the actions of a platform administrator to everybody else', async () => {
    const before = organizations();
    const { RWANDA } = await import('../helpers.ts');
    for (const token of [alice, bob, carol]) {
      const made = await t.api('POST', '/api/organizations', { token, body: { name: 'Forged Org', adminEmail: 'alice@example.test', ...RWANDA } });
      const set = await t.api('POST', `/api/organizations/${B}/country-and-format`, { token, body: { ...RWANDA, reason: 'Synthetic', confirmName: 'Partner B (synthetic)' } });
      assert.deepEqual([made.status, set.status], [500, 500]);
      assert.equal(JSON.stringify([made.json, set.json]).includes('Partner'), false);
    }
    assert.deepEqual(organizations(), before);
  });

  it('and this test would notice it, if the database did not refuse either', async () => {
    const seen = async () => JSON.stringify((await t.api('GET', `/api/organizations/${B}/units`, { token: alice })).json);
    t.db.exec('ALTER TABLE ppg.units DISABLE ROW LEVEL SECURITY');
    try {
      assert.ok((await seen()).includes('Secret name of B'));
    } finally {
      t.db.exec('ALTER TABLE ppg.units ENABLE ROW LEVEL SECURITY');
    }
    assert.equal((await seen()).includes('Secret name of B'), false);
  });

  // Feature 01 has no records that belong to one FCP alone, so there is no page or address to test this with.
  // The table is made up, with the rules that ADR-001 §4.6.3 requires; the path to it is PPG's own.
  it('the database keeps the records of two FCPs of one organization apart, on the path of PPG', async () => {
    t.db.exec(`
      SET ROLE ppg_owner;
      CREATE TABLE ppg.m1_record (
        organization_id uuid NOT NULL, unit_id uuid NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(), label text NOT NULL,
        PRIMARY KEY (organization_id, unit_id, id), FOREIGN KEY (organization_id, unit_id) REFERENCES ppg.units (organization_id, id));
      ALTER TABLE ppg.m1_record ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY;
      CREATE POLICY tenant_guard ON ppg.m1_record AS RESTRICTIVE FOR ALL TO ppg_app
        USING (organization_id = (SELECT ppg_auth.current_org())) WITH CHECK (organization_id = (SELECT ppg_auth.current_org()));
      CREATE POLICY unit_guard ON ppg.m1_record AS RESTRICTIVE FOR ALL TO ppg_app
        USING (unit_id = (SELECT ppg_auth.current_unit())) WITH CHECK (unit_id = (SELECT ppg_auth.current_unit()));
      CREATE POLICY anything ON ppg.m1_record FOR ALL TO ppg_app USING (true) WITH CHECK (true);
      GRANT SELECT, INSERT, UPDATE, DELETE ON ppg.m1_record TO ppg_app;
      RESET ROLE;`);
    second = (await t.api('POST', `/api/organizations/${A}/units`, { token: alice, body: { name: 'Second FCP of A', code: 'RW9204' } })).json.unit.id;
    // Carol works for the first FCP of A only. The assignment and its approval are prepared records.
    t.withoutRules([], `
      INSERT INTO unit_memberships (user_id, organization_id, unit_id, role, requested_at, requested_by, approved_at, approved_by)
        VALUES ('${t.users.carol.id}', '${A}', '${unitA}', 'synthetic_role', now(), '${t.users.alice.id}', now(), '${t.users.bob.id}');
      INSERT INTO ppg.m1_record (organization_id, unit_id, label) VALUES ('${A}', '${unitA}', 'first'), ('${A}', '${second}', 'second'), ('${B}', '${unitB}', 'of B')`);

    const seen = (context: Context) => transaction(context, async (query) => (await query('SELECT label FROM ppg.m1_record')).map((r) => r.label));
    assert.deepEqual(await seen({ token: carol, organizationId: A, unitId: unitA }), ['first']);
    assert.deepEqual(await seen({ token: carol, organizationId: A, unitId: second }), []); // another FCP of her own organization
    assert.deepEqual(await seen({ token: carol, organizationId: B, unitId: unitB }), []);
    assert.deepEqual(await seen({ token: carol, organizationId: A }), []); // no FCP named
    assert.deepEqual(await seen({ token: bob, organizationId: A, unitId: unitA }), []);
    assert.deepEqual(await seen({ token: alice, organizationId: A, unitId: unitA }), []); // an administrator without an assignment

    const inFirst = { token: carol, organizationId: A, unitId: unitA };
    const insert = 'INSERT INTO ppg.m1_record (organization_id, unit_id, label) VALUES ($1, $2, $3)';
    await assert.rejects(transaction(inFirst, (query) => query(insert, [A, second, 'forged'])), { code: '42501' });
    await assert.rejects(transaction(inFirst, (query) => query('UPDATE ppg.m1_record SET unit_id = $1', [second])), { code: '42501' });
    const deleted = await transaction(inFirst, (query) => query("DELETE FROM ppg.m1_record WHERE label = 'second' RETURNING id"));
    assert.deepEqual(deleted, []);
    assert.deepEqual(t.db.prepare('SELECT label FROM ppg.m1_record ORDER BY label').all().map((r) => r.label), ['first', 'of B', 'second']);
  });

  // What Feature 01 itself saves about an FCP: its record, its audit events and its staff. Every member of the
  // organization may see the names and codes (D-094 (4)). Everything else is closed, whichever FCP is named.
  it('the staff of one FCP see only the name and code of another FCP that PPG saved, and can change nothing of it', async () => {
    t.withoutRules([], `INSERT INTO unit_memberships (user_id, organization_id, unit_id, role, requested_at, requested_by, approved_at, approved_by)
      VALUES ('${t.users.bob.id}', '${A}', '${second}', 'synthetic_role', now(), '${t.users.alice.id}', now(), '${t.users.admin.id}')`);
    const saved = () => ['units ORDER BY code', 'unit_memberships ORDER BY user_id'].map((from) => t.db.prepare(`SELECT * FROM ${from}`).all());
    const before = saved();
    // There is something to hide: the event that PPG saved about the second FCP, and its staff.
    assert.equal(t.db.prepare("SELECT id FROM audit_events WHERE action = 'unit.created' AND target_id = ?").all(second).length, 1);
    assert.equal(t.db.prepare('SELECT role FROM unit_memberships WHERE unit_id = ?').all(second).length, 1);

    for (const unitId of [unitA, second]) { // Carol names her own FCP, and then the other one
      const ask = (sql: string, values?: unknown[]) => transaction({ token: carol, organizationId: A, unitId }, (query) => query(sql, values));
      assert.deepEqual(await ask('SELECT name, code FROM ppg.units ORDER BY code'), [{ name: 'FCP of A', code: 'RW9201' }, { name: 'Second FCP of A', code: 'RW9204' }]);
      assert.deepEqual(await ask('SELECT unit_id FROM ppg_auth.my_units()'), [{ unit_id: unitA }]);
      assert.deepEqual(await ask('SELECT ppg_auth.current_unit() AS unit'), [{ unit: unitId === unitA ? unitA : null }]);
      for (const sql of [
        'SELECT created_at FROM ppg.units', 'SELECT created_by FROM ppg.units', 'SELECT id FROM ppg_audit.audit_events', 'SELECT user_id FROM ppg_identity.unit_memberships',
        `UPDATE ppg.units SET name = 'Forged' WHERE id = '${second}'`, `DELETE FROM ppg.units WHERE id = '${second}'`,
        `INSERT INTO ppg.units (organization_id, name, code) VALUES ('${A}', 'Forged FCP', 'RW9205')`,
        `SELECT ppg_api.correct_unit_name('${second}', 'Forged', 'Synthetic reason')`,
        `UPDATE ppg_identity.unit_memberships SET unit_id = '${second}'`, 'DELETE FROM ppg_identity.unit_memberships', 'DELETE FROM ppg_audit.audit_events',
      ]) await assert.rejects(ask(sql), { code: '42501' }, sql);
      const { carol: self, bob: other } = t.users;
      for (const [what, user] of [['request', self], ['approve', self], ['remove', other]] as const) {
        assert.deepEqual(await ask(`SELECT ppg_api.${what}_unit_assignment($1, $2, 'synthetic_role') AS answer`, [user.id, second]), [{ answer: 'refused' }], what);
      }
    }
    assert.deepEqual(saved(), before);
  });

  // The day this fails, Feature 01 is no longer all there is: test the new table here, with its own records.
  it('no table of PPG holds records that belong to one FCP alone yet', async () => {
    const classes = await transaction({ token: carol }, (query) => query('SELECT relation, class FROM ppg_meta.table_classification'));
    assert.ok(classes.some((c) => c.relation === 'ppg.units' && c.class === 'tenant'));
    assert.deepEqual(classes.filter((c) => c.class === 'fcp'), []);
  });
});
