// Tier P (ADR-001 §14.1, D-091): one test database per run on the development instance, copied from ppg_test_template.
//
//   node scripts/pg-test-db.ts rebuild-template          (node --run test:rebuild-template)
//   node scripts/pg-test-db.ts provision                 (node --run test:provision) prints the run ID
//   node scripts/pg-test-db.ts tier-l-check --run <id> [--database <name>]
//   node scripts/pg-test-db.ts export --run <id> [--results <file>]
//   node scripts/pg-test-db.ts teardown --run <id>       (node --run test:teardown -- --run <id>)
//   node scripts/pg-test-db.ts list
//
// The profile is fixed here: the development instance (ppg.instance_purpose = development, no ppg.disposable_instance,
// port 55432), as the superuser, in the maintenance database postgres. No argument, setting or environment variable
// changes it. Teardown drops only the run's own database (name, OID and marker match) after its evidence export has
// verified, and never with FORCE. Leftovers are listed, never removed. The ppg database is never changed.
import { spawnSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as L from './pg-lifecycle.ts';

const args = process.argv.slice(2);
const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const SECRETS = join(L.DEV_HOME, 'secrets');
const RUNS = join(L.DEV_HOME, 'test-runs');
const TEMPLATE_RECORD = join(RUNS, 'template.json');
const env = L.pgEnv(SECRETS, L.DEV_PORT);

function stop(message: string): never {
  console.error(`STOPPED: ${message}`);
  process.exit(1);
}
function record(runId: string | undefined): L.RunRecord {
  if (!runId || !L.RUN_ID.test(runId)) stop('Give the run ID with --run <32 hex digits>.');
  const file = join(RUNS, `${runId}.json`);
  if (!existsSync(file)) stop(`No open run ${runId} on this instance.`);
  return JSON.parse(readFileSync(file, 'utf8'));
}
const registryOf = async (db: string) => {
  const t = await L.connect(L.DEV_PORT, password, db);
  try {
    return (await t.query('SELECT name, sha256 FROM ppg_meta.schema_migrations ORDER BY name')).rows.map((r) => `${r.sha256}  ${r.name}`);
  } finally {
    await t.end();
  }
};
/** SHA-256 of the schema as pg_dump writes it (fixed restrict key, as pg-dev.ts fingerprint): equal means the same schema. */
function schemaHash(db: string) {
  const r = spawnSync(join(L.BIN, 'pg_dump.exe'), ['--schema-only', '--restrict-key', 'ppgfingerprint', '-d', db],
    { env, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) stop(`pg_dump ${db} failed: ${L.lastLine(r.stderr ?? '')}`);
  return createHash('sha256').update(r.stdout).digest('hex');
}

const password = L.passwordIn(SECRETS);
const c = await L.connect(L.DEV_PORT, password, 'postgres');
// The Tier P profile (§14.1), checked again by every lifecycle step.
const profile: L.Profile = async () => L.tierPProblem(await L.facts(c));

try {
  const p = await profile();
  if (p) stop(`Tier P refused this instance: ${p}.`);
  switch (args[0]) {
    case 'rebuild-template': {
      // The template is built as ppg was: B1's 02_ppg.sql, then exactly the migrations ppg has, by the superuser,
      // each switching to its owning roles itself (§7.3). Its schema must then dump exactly as ppg's does.
      const registry = await registryOf('ppg');
      const approved = L.approvedHashes();
      for (const line of registry) {
        const [hash, name] = line.split('  ');
        if (L.sha256Of(join(L.MIGRATIONS, name)) !== hash || approved.get(name) !== hash) stop(`${name}: the file or approved.sha256 differs from ppg's registry.`);
      }
      const old = await L.observe(c, L.TEMPLATE);
      if (old.oid !== null) {
        await L.dropTemplate(c, profile);
        console.log(`Dropped the old ${L.TEMPLATE} (OID ${old.oid}).`);
      }
      const oid = await L.createTemplate(c, profile);
      const steps: string[][] = [['-1', '-f', join(L.INSTALL, '02_ppg.sql')]];
      for (const line of registry) {
        const [hash, name] = line.split('  ');
        steps.push(['-1', '-v', `name=${name}`, '-v', `sha=${hash}`, '-f', join(L.INSTALL, 'migrate_before.sql'),
          '-f', join(L.MIGRATIONS, name), '-f', join(L.INSTALL, 'migrate_after.sql')]);
      }
      for (const s of steps) {
        const r = L.psql(env, [...s, '-d', L.TEMPLATE]);
        if (r.status !== 0) stop(`Building ${L.TEMPLATE} failed (${s.at(-1)}): ${L.lastLine(r.stderr)}. It is left open for the operator.`);
      }
      const lines = L.checkLines(env, L.TEMPLATE);
      const failed = lines.filter((l) => !l.startsWith('PASS|'));
      if (failed.length) stop(`${failed.length} of ${lines.length} checks failed in ${L.TEMPLATE}: ${failed.join('; ')}`);
      const a = schemaHash('ppg');
      const b = schemaHash(L.TEMPLATE);
      if (a !== b) stop(`${L.TEMPLATE}'s schema dump differs from ppg's (${b} against ${a}).`);
      await L.closeTemplate(c, profile);
      mkdirSync(RUNS, { recursive: true });
      writeFileSync(TEMPLATE_RECORD, JSON.stringify({ oid, registry, schemaSha256: a, builtAt: new Date().toISOString() }, null, 2));
      console.log(`Built ${L.TEMPLATE} (OID ${oid}): ${registry.length} migrations, all ${lines.length} checks pass, `
        + `schema dump identical to ppg's (${a}). Connections to it are now disallowed.`);
      break;
    }
    case 'provision': {
      for (const l of await L.leftovers(c)) console.log(`Left from an earlier run, for the operator: ${l.name} (OID ${l.oid}; ${l.settings ?? 'no marker'})`);
      if (!existsSync(TEMPLATE_RECORD)) stop('Build the template first: rebuild-template.');
      const t = JSON.parse(readFileSync(TEMPLATE_RECORD, 'utf8'));
      const now = await L.observe(c, L.TEMPLATE);
      if (now.oid !== t.oid || now.allowConn !== false) stop(`${L.TEMPLATE} is not the one rebuild-template built and closed: rebuild it.`);
      if ((await registryOf('ppg')).join('\n') !== t.registry.join('\n')) stop(`ppg's migrations have changed since ${L.TEMPLATE} was built: rebuild it.`);
      const runId = randomBytes(16).toString('hex');
      const name = `ppg_test_${randomBytes(8).toString('hex')}`;
      const oid = await L.createTestDb(c, profile, name, L.TEMPLATE, runId);
      writeFileSync(join(RUNS, `${runId}.json`), JSON.stringify({ runId, database: name, oid, createdAt: new Date().toISOString() }, null, 2), { flag: 'wx' });
      const lines = await L.databaseChecks(c, name, runId);
      lines.forEach((l) => console.log(l));
      if (lines.some((l) => !l.startsWith('PASS|'))) stop(`T3a failed for ${name}; Tier L must not start. It is left for the operator.`);
      console.log(`Run ${runId}: ${name} (OID ${oid}), a copy of ${L.TEMPLATE}. All ${lines.length} database checks pass.`);
      break;
    }
    case 'tier-l-check': {
      const rec = record(flag('--run'));
      const db = flag('--database') ?? rec.database;
      const t = await L.connect(L.DEV_PORT, password, db);
      const seen = (await t.query("SELECT current_database() AS database, current_setting('ppg.test_run', true) AS marker")).rows[0];
      await t.end();
      const problem = L.tierLProblem(seen, rec.runId);
      if (problem) stop(`Tier L refused ${db}: ${problem}.`);
      console.log(`Tier L may run in ${db} for run ${rec.runId}.`);
      break;
    }
    case 'export': {
      const rec = record(flag('--run'));
      const seen = await L.observe(c, rec.database);
      const problem = L.dropProblem(rec, { ...seen, evidence: null });
      if (problem) stop(`Not this run's database: ${problem}.`);
      const results = flag('--results') ? readFileSync(flag('--results')!, 'utf8').split(/\r?\n/).filter(Boolean) : [];
      const t = await L.connect(L.DEV_PORT, password, rec.database);
      try {
        const dir = await L.exportEvidence(t, {
          runId: rec.runId, tier: 'P', label: 'tierp', database: rec.database, oid: rec.oid, started: rec.createdAt ?? '',
          results, catalog: L.checkLines(env, rec.database), logs: [], secrets: [password], extra: {},
        });
        console.log(`Evidence exported and verified, read-only: ${dir}`);
      } finally {
        await t.end();
      }
      break;
    }
    case 'teardown': {
      const rec = record(flag('--run'));
      try {
        await L.dropTestDb(c, profile, rec);
      } catch (e) {
        if (e instanceof L.Refused) throw e;
        stop(`${rec.database} was not dropped: ${(e as Error).message}. It is left for the operator.`);
      }
      renameSync(join(RUNS, `${rec.runId}.json`), join(RUNS, `${rec.runId}.dropped.json`));
      console.log(`Dropped ${rec.database} (OID ${rec.oid}) of run ${rec.runId}.`);
      break;
    }
    case 'list': {
      const dbs = await L.leftovers(c);
      dbs.forEach((l) => console.log(`${l.name} (OID ${l.oid}; ${l.settings ?? 'no marker'})`));
      console.log(`${dbs.length} test database(s) on the development instance.`);
      break;
    }
    default:
      stop('Use one of: rebuild-template, provision, tier-l-check --run <id> [--database <name>], export --run <id> [--results <file>], teardown --run <id>, list.');
  }
} catch (e) {
  if (e instanceof L.Refused) stop(`Refused: ${e.message}.`);
  throw e;
} finally {
  await c.end();
}
