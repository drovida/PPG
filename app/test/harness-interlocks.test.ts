import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import * as L from '../scripts/pg-lifecycle.ts';

// B5 (ADR-001 §14.1): the harness's interlocks refuse every wrong target. These are the decisions themselves, with the
// facts an instance or a run record could show; the live runs are in pg-test-db.ts and pg-cluster.ts. No database here.
const dev: L.Facts = { purpose: 'development', disposable: '', port: 55432, serverPort: 55432, dataDirectory: 'C:\\x\\data', startedAt: new Date(2000) };
const dataDir = join(L.TIERC_ROOT, `ppg_tierc_${'a'.repeat(32)}`, 'data');
const tierC: L.Facts = { purpose: '', disposable: 'on', port: 55433, serverPort: 55433, dataDirectory: dataDir, startedAt: new Date(2000) };
const run = { dataDir, serverStartedAfter: new Date(1000) };
const RUN = '0123456789abcdef0123456789abcdef';
const DB = 'ppg_test_0123456789abcdef';

describe('B5 harness interlocks', () => {
  it('Tier P accepts only the development instance', () => {
    assert.equal(L.tierPProblem(dev), null);
    for (const f of [
      { ...dev, disposable: 'on' }, // both markers
      { ...dev, purpose: '' }, // neither
      { ...dev, purpose: '', disposable: 'on' }, // a disposable instance
      { ...dev, purpose: 'pilot' },
      { ...dev, disposable: 'off' },
      { ...dev, port: 55433, serverPort: 55433 },
      { ...dev, serverPort: 5432 },
    ]) assert.notEqual(L.tierPProblem(f), null, JSON.stringify(f));
  });

  it('Tier C accepts only the disposable instance this run created and started', () => {
    assert.equal(L.tierCProblem(tierC, run), null);
    for (const f of [
      { ...tierC, purpose: 'development' }, // both markers
      { ...tierC, disposable: '' }, // neither
      { ...tierC, purpose: 'development', disposable: '' }, // the development instance
      { ...tierC, purpose: 'x' },
      { ...tierC, port: 55432 },
      { ...tierC, serverPort: 55432 },
      { ...tierC, dataDirectory: join(L.TIERC_ROOT, `ppg_tierc_${'b'.repeat(32)}`, 'data') }, // another run's instance
      { ...tierC, dataDirectory: join(L.DEV_HOME, 'data') },
      { ...tierC, startedAt: new Date(500) }, // running before this run started it
    ]) assert.notEqual(L.tierCProblem(f, run), null, JSON.stringify(f));
    const outside = join('C:\\elsewhere', 'data');
    assert.notEqual(L.tierCProblem({ ...tierC, dataDirectory: outside }, { ...run, dataDir: outside }), null);
    assert.equal(L.tierCProblem({ ...tierC, dataDirectory: dataDir.toUpperCase() }, run), null, 'Windows paths ignore case');
  });

  it('only ppg_test_ and 16 hex digits is a test database name', () => {
    assert.equal(L.nameProblem(DB), null);
    for (const n of ['ppg', 'postgres', 'template0', 'template1', 'ppg_test_template', 'ppg_test_0123456789ABCDEF',
      'ppg_test_0123456789abcde', 'ppg_test_0123456789abcdef0', 'ppg_test_0123456789abcdeg', `${DB}\n`, ` ${DB}`,
      `${DB}";--`, 'PPG_TEST_0123456789abcdef', '']) assert.notEqual(L.nameProblem(n), null, JSON.stringify(n));
  });

  it('Tier P teardown drops only the run’s own, unchanged database with verified evidence', () => {
    const rec = { runId: RUN, database: DB, oid: 16500 };
    const seen = { oid: 16500, marker: RUN, evidence: null };
    assert.equal(L.dropProblem(rec, seen), null);
    for (const [r, s] of [
      [{ ...rec, database: 'ppg' }, seen],
      [{ ...rec, database: 'ppg_test_template' }, seen],
      [{ ...rec, database: 'postgres' }, seen],
      [{ ...rec, runId: 'not-a-run' }, seen],
      [rec, { ...seen, oid: null }], // gone
      [rec, { ...seen, oid: 16501 }], // dropped and recreated under the same name
      [rec, { ...seen, marker: null }],
      [rec, { ...seen, marker: 'f'.repeat(32) }], // another run's database
      [rec, { ...seen, evidence: 'no evidence export for this run' }],
    ] as const) assert.notEqual(L.dropProblem(r, s), null, JSON.stringify([r, s]));
  });

  it('Tier L runs only in this run’s provisioned database', () => {
    assert.equal(L.tierLProblem({ database: DB, marker: RUN }, RUN), null);
    for (const s of [{ database: 'ppg', marker: RUN }, { database: 'postgres', marker: RUN }, { database: DB, marker: null },
      { database: DB, marker: 'f'.repeat(32) }, { database: 'ppg_test_template', marker: RUN }]) {
      assert.notEqual(L.tierLProblem(s, RUN), null, JSON.stringify(s));
    }
  });

  it('paths are compared by component, not by string prefix', () => {
    assert.equal(L.isInside('C:\\x\\scratch2\\a', 'C:\\x\\scratch'), false);
    assert.equal(L.isInside('C:\\x\\scratch\\a', 'C:\\x\\scratch'), true);
    assert.equal(L.isInside('C:\\x\\scratch', 'C:\\x\\scratch'), false);
    assert.equal(L.isInside('C:\\X\\Scratch\\a', 'c:\\x\\scratch\\'), true);
    assert.equal(L.isInside('C:\\x\\scratch\\..\\other', 'C:\\x\\scratch'), false);
  });

  it('evidence with a secret is rejected, not trimmed', () => {
    assert.equal(L.secretProblem('LOG: connection authorized: user=ppg_app', ['s3cret-value-1234']), null);
    assert.notEqual(L.secretProblem('x SCRAM-SHA-256$4096:abc$def:ghi', []), null);
    assert.notEqual(L.secretProblem("ALTER ROLE ppg_app PASSWORD 'p'", []), null);
    assert.notEqual(L.secretProblem('... s3cret-value-1234 ...', ['s3cret-value-1234']), null);
    assert.equal(L.secretProblem('ALTER ROLE ppg_app PASSWORD NULL', []), null);
  });

  it('only the harness lifecycle modules create, drop or alter a database', () => {
    const app = L.APP;
    const allowed = new Set(['scripts/pg-lifecycle.ts', 'scripts/pg-test-db.ts', 'scripts/pg-cluster.ts']);
    // B2's window test runs this statement as the migrator only to show that it is refused (42501).
    const probe = (file: string, line: string) => file === 'scripts/pg-window-test.ts' && line.includes("['alter_database', ");
    const statement = /\b(CREATE|DROP|ALTER)\s+DATABASE\b/i;
    const files = [
      ...['scripts', 'src', 'test'].flatMap((d) => readdirSync(join(app, d), { recursive: true, encoding: 'utf8' })
        .filter((f) => f.endsWith('.ts')).map((f) => `${d}/${f.replaceAll('\\', '/')}`)),
      // db/install/01_cluster.sql is the installation itself (§12 step 1), not test code.
      ...readdirSync(join(app, 'db', 'install')).filter((f) => f.endsWith('.sql') && f !== '01_cluster.sql').map((f) => `db/install/${f}`),
    ];
    assert.ok(files.length > 40, `${files.length} files scanned`);
    assert.ok(readFileSync(join(app, 'scripts', 'pg-lifecycle.ts'), 'utf8').split(/\r?\n/).some((l) => statement.test(l)), 'the pattern finds the real statements');
    const found = files.filter((f) => !allowed.has(f)).flatMap((f) => readFileSync(join(app, f), 'utf8').split(/\r?\n/)
      .map((line, i) => [f, i + 1, line] as const).filter(([, , line]) => statement.test(line) && !probe(f, line)));
    assert.deepEqual(found, []);
  });
});
