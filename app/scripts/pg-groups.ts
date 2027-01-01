// The PostgreSQL test runner (M1 part A; D-091; sign-in design SD8.7). It runs PPG's own test files on PostgreSQL.
//
//   node scripts/pg-groups.ts                    every group, in the order of the table
//   node scripts/pg-groups.ts --only G108,G107   only these, in this order; the result is then never "passed"
//
// A test run is one group of tests with a database of its own, used once. The runner builds a new disposable
// installation (pg-dev.ts --throwaway, port 55433, under the fixed Tier C root), makes one template in it, and
// then for each group: a new database, the declared starting records, a comparison of name, number, mark and
// records, a second mark ("used"), and only then PPG and the tests. It never drops a database and never deletes a folder.
// Never the development installation: every step checks the Tier C profile first (pg-lifecycle.ts).
//
// Result: exit 0 = every group passed. 3 = nothing failed, but not everything ran, so NOT PASSED. 1 = something failed.
// Synthetic data only.
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, parse } from 'node:path';
import { run } from 'node:test';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import pg from 'pg';
import * as L from './pg-lifecycle.ts';

const PORT = 55433; // pg-dev.ts --throwaway
const GROUP_MS = 120_000;
export const TESTS = join(L.APP, 'test');
export const LOCK = join(L.TIERC_ROOT, 'pg-groups.lock');

// ---------------------------------------------------------------- the table: every test file, its groups and what cannot run
export const REASONS = {
  sqlite: 'SQLite only (SD8.7)',
  none: 'uses no database',

  different: 'has no equivalent on PostgreSQL (SD8.5)',
};
type Reason = keyof typeof REASONS;
type State = 'S1' | 'S2' | 'S3' | 'S4' | 'S6';
type Plan = {
  start: State;
  /** Every case is a group of its own: all of them, or those under the named heading. Otherwise one group per heading. */
  each?: true | string;
  starts?: [State, RegExp][];
  not?: [Reason, RegExp][];
};
export const PLAN: Record<string, Plan> = {
  'admin-email-rules.test.ts': { start: 'S1' },
  'audit-append-only.test.ts': { start: 'S3', each: true, starts: [['S4', /audit trail is still empty$/]], not: [['sqlite', /refuses to (replace|move) |from an earlier build/]] },
  'audit-auth-events.test.ts': { start: 'S1' },
  'audit-schema-upgrade.test.ts': { start: 'S4', not: [['sqlite', /./]] },
  'auth.test.ts': { start: 'S1' },
  'browser-fcp-details.test.ts': { start: 'S1', each: true },
  'browser-logout.test.ts': { start: 'S1' },
  'browser-navigation.test.ts': { start: 'S1', each: true },
  'country-approval.test.ts': {
    start: 'S1', each: true, starts: [['S6', /from any program/]],
    not: [['none', /^country catalogue and approval (holds|approves)/], ['sqlite', /upgrades again and again/]],
  },
  'database-lock.test.ts': { start: 'S1', not: [['sqlite', /opens a database while/]] },
  'failure-record.test.ts': { start: 'S4', not: [['none', /./]] },
  'fcp-code.test.ts': { start: 'S1', not: [['sqlite', /refuses replacing the FCP$|an older database/]] },
  'fcp-name-correction.test.ts': { start: 'S1', each: 'correcting an FCP name' },
  'harness-interlocks.test.ts': { start: 'S4', not: [['none', /./]] },
  'input-encoding.test.ts': { start: 'S1' },
  'logout-failure-record.test.ts': { start: 'S1', each: true, not: [['sqlite', /when SQLite has already undone/]] },
  'malformed-address.test.ts': { start: 'S1' },
  'name-rules.test.ts': { start: 'S1' },
  'organization-country.test.ts': { start: 'S2', each: true, not: [['none', /^approved FCP code formats/]] },
  'organization-name-upgrade.test.ts': { start: 'S4', not: [['sqlite', /./]] },
  'organizations.test.ts': { start: 'S1' },
  'record-replacement.test.ts': { start: 'S1', not: [['sqlite', /^organizations and FCPs are never replaced/]] },
  'seed-dev.test.ts': { start: 'S4', each: true },
  'startup-safeguard.test.ts': { start: 'S4', not: [['different', /failure record is the database itself$/]] },
  'temp-cleanup.test.ts': { start: 'S4', not: [['none', /./]] },
  'tenant-isolation.test.ts': { start: 'S1' },
  'validation-and-safety.test.ts': { start: 'S1' },
};
/** Test files that are deliberately outside this table. They are not opened. */
export const OUTSIDE: Record<string, string> = {
  'pg-one-path.test.ts': 'from commit ee97471; needs no database, and runs in node --run check',
  'pg-watch.test.ts': 'the D-056 prototypes, not part of M1',
  'stop.test.ts': 'how PPG stops, without a database; with one: scripts/pg-stop-test.ts',
  'sign-in-pg.test.ts': 'M2; needs no database, and runs in node --run check',
};
/** The numbers of SD8.7 (its 347 cases are the 324 in groups and the 23 without a database). They change only with an agreed change of the table there. */
export const EXPECTED = { groups: 109, cases: 324, noDatabase: 23, sqliteOnly: 30 };

export type Case = { name: string; key: string; not?: Reason };
export type Group = { id: string; file: string; start: State; cases: Case[] };
type Found = { path: string[]; line: number };

/** The cases of a test file, in order, without running any of them. */
async function casesOf(file: string, scratch: string): Promise<Found[]> {
  const found: Found[] = [];
  const host = globalThis as { __found?: (path: string[], line: number) => void };
  host.__found = (path, line) => found.push({ path, line });
  const listing = `
    const path = [];
    const line = () => Number(/:(\\d+):\\d+\\)?$/.exec(new Error().stack.split('\\n')[3])[1]);
    export const describe = (name, a, b) => { path.push(name); (b ?? a)(); path.pop(); };
    export const it = (name) => globalThis.__found([...path, name], line());
    export const test = it, suite = describe;
    export const before = () => {}, after = before, beforeEach = before, afterEach = before;`;
  const hooks = registerHooks({
    resolve: (name, context, next) =>
      name === 'node:test' && context.parentURL === pathToFileURL(file).href
        ? { url: `data:text/javascript,${encodeURIComponent(listing)}`, shortCircuit: true }
        : next(name, context),
  });
  const temp = [process.env.TEMP, process.env.TMP];
  process.env.TEMP = process.env.TMP = scratch; // some files make a temporary folder as soon as they are read
  try {
    await import(pathToFileURL(file).href);
  } finally {
    [process.env.TEMP, process.env.TMP] = temp;
    hooks.deregister();
  }
  return found;
}

/** All groups, numbered as in SD8.7, and everything that is wrong with the table. */
export async function inventory(scratch: string, tests = TESTS, plan = PLAN, outside = OUTSIDE, expected: typeof EXPECTED | null = EXPECTED) {
  const groups: Group[] = [];
  const left: { file: string; name: string; reason: Reason }[] = [];
  const problems: string[] = [];
  const present = readdirSync(tests).filter((f) => f.endsWith('.test.ts')).sort();
  for (const f of present) if (!plan[f] && !outside[f]) problems.push(`${f} is not in the table`);
  for (const f of [...Object.keys(plan), ...Object.keys(outside)]) if (!present.includes(f)) problems.push(`${f} is in the table, but the file is missing`);

  const read = async (file: string, p: Plan, prefix: string) => {
    const group = new Map<string, Group>();
    const names = new Set<string>();
    const matched = new Set<RegExp>();
    const is = (pattern: RegExp, name: string) => pattern.test(name) && !!matched.add(pattern);
    const cases = await casesOf(join(tests, file), scratch);
    if (!cases.length) problems.push(`${file} holds no test`);
    for (const { path, line } of cases) {
      const name = path.join(' ');
      if (names.has(name)) problems.push(`${file} holds two tests called "${name}"`);
      names.add(name);
      const not = p.not?.find(([, pattern]) => is(pattern, name))?.[0];
      if (not === 'sqlite' || not === 'none') {
        left.push({ file, name, reason: not });
        continue;
      }
      const alone = p.each === true || p.each === path[0];
      const key = alone ? name : path[0];
      if (!group.has(key)) {
        const g: Group = { id: `${prefix}${groups.filter((x) => x.id.startsWith(prefix)).length + 1}`, file, start: p.starts?.find(([, pattern]) => is(pattern, name))?.[0] ?? p.start, cases: [] };
        group.set(key, g);
        groups.push(g);
      }
      group.get(key)!.cases.push({ name, key: `${line}|${path.at(-1)}`, not });
    }
    const patterns = [...(p.not ?? []), ...(p.starts ?? [])].map(([, pattern]) => pattern);
    for (const pattern of patterns) if (!matched.has(pattern)) problems.push(`${file}: ${pattern} in the table matches no test`);
  };
  for (const f of present) if (plan[f]) await read(f, plan[f], 'G');
  const counted = { groups: groups.length, cases: groups.flatMap((g) => g.cases).length, noDatabase: left.filter((x) => x.reason === 'none').length, sqliteOnly: left.filter((x) => x.reason === 'sqlite').length };
  if (expected && !isDeepStrictEqual(counted, expected)) problems.push(`the table gives ${JSON.stringify(counted)}, not ${JSON.stringify(expected)}`);
  const own = join(tests, 'postgres'); // the tests that M1 and M2 added, one group per heading
  if (existsSync(own)) for (const f of readdirSync(own).filter((x) => x.endsWith('.ts') && x !== 'relay.ts').sort()) await read(join('postgres', f), { start: 'S1' }, 'P');
  return { groups, left, problems, counted };
}

// ---------------------------------------------------------------- the declared starting records (SD8.7)
type Records = Partial<Record<keyof typeof TABLES, Record<string, unknown>[]>>;
const TABLES = {
  users: 'ppg_identity.users', sessions: 'ppg_identity.sessions', organizations: 'ppg.organizations', memberships: 'ppg_identity.memberships',
  unit_memberships: 'ppg_identity.unit_memberships', units: 'ppg.units', audit_events: 'ppg_audit.audit_events', audit_failures: 'ppg_audit.audit_failures',
};
async function records(): Promise<Record<State, Records>> {
  const { hashPassword } = await import('../src/auth.ts');
  const { PASSWORD, USERS } = await import('../test/helpers.ts');
  const password_hash = hashPassword(PASSWORD);
  const users = Object.values(USERS).map((u) => ({ email: u.email, display_name: u.displayName, password_hash, is_platform_admin: u.isPlatformAdmin }));
  const person = (id: string) => ({ id, email: 'earlier@example.test', display_name: 'Earlier (synthetic)', password_hash: 'x', is_platform_admin: false });
  // S2: the records of createOlderDatabase in organization-country.test.ts.
  const org = '10000000-0000-4000-8000-000000000001';
  const older = '10000000-0000-4000-8000-000000000002';
  const fcp = (n: number, name: string, code: string) =>
    ({ id: `20000000-0000-4000-8000-00000000000${n}`, organization_id: org, name, code, created_at: '2026-12-13T09:00:00.000Z', created_by: older });
  // S6: the records of withDatabase in country-approval.test.ts.
  const id = (n: number) => `30000000-0000-4000-8000-00000000000${n}`;
  const inCountry = (n: number, name: string, country: string | null) => ({ id: id(n), name, name_key: name.toLowerCase(), country, created_by: id(1) });
  return {
    S1: { users },
    S2: {
      users: [...users, person(older)],
      organizations: [{ id: org, name: 'Older Org', name_key: 'older org', country: null, created_at: '2026-12-13T08:00:00.000Z', created_by: older }],
      units: [fcp(1, 'Older FCP', 'RW0101'), fcp(2, 'Test FCP Alpha', 'TEST-001'), fcp(3, 'Test FCP Beta', 'TEST-002'), fcp(4, 'Test FCP Gamma', 'TEST-003')],
    },
    S3: { audit_events: ['event.one', 'event.two', 'event.three'].map((action) => ({ action })) },
    S4: {},
    S6: {
      users: [person(id(1))],
      organizations: [inCountry(2, 'No Country', null), inCountry(3, 'In Rwanda', 'RW'), inCountry(4, 'In Uganda', 'UG')],
      memberships: [{ user_id: id(1), organization_id: id(4), role: 'org_admin', created_by: id(1) }],
      units: [{ id: id(5), organization_id: id(2), name: 'Older FCP', code: 'TEST-001', created_by: id(1) }, { id: id(6), organization_id: id(4), name: 'Uganda FCP', code: 'TEST-002', created_by: id(1) }],
      audit_events: [{ action: 'synthetic.event' }],
    },
  };
}
async function putRecords(db: pg.Client, wanted: Records) {
  await db.query('BEGIN; SET LOCAL session_replication_role = replica'); // records of an earlier build, which today's rules would refuse
  const foreign = wanted.organizations?.some((o) => o.country === 'UG');
  if (foreign) await db.query('ALTER TABLE ppg.organizations DROP CONSTRAINT organizations_country_approved');
  for (const [table, rows] of Object.entries(wanted)) {
    for (const row of rows) {
      const columns = Object.keys(row);
      await db.query(`INSERT INTO ${TABLES[table as keyof typeof TABLES]} (${columns.join(', ')}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')})`, Object.values(row));
    }
  }
  if (foreign) await db.query("ALTER TABLE ppg.organizations ADD CONSTRAINT organizations_country_approved CHECK (country IN ('RW')) NOT VALID");
  await db.query('COMMIT');
}
/** What differs from the declared records, or null. */
export async function recordsProblem(db: pg.Client, wanted: Records): Promise<string | null> {
  for (const [name, table] of Object.entries(TABLES)) {
    const rows = wanted[name as keyof Records] ?? [];
    const columns = Object.keys(rows[0] ?? { count: 0 });
    const found = rows.length
      ? (await db.query(`SELECT ${columns.join(', ')} FROM ${table}`)).rows
      : (await db.query(`SELECT FROM ${table}`)).rows;
    const text = (row: Record<string, unknown>) => JSON.stringify(columns.map((c) => row[c])); // a Date becomes the same ISO text
    if (found.length !== rows.length) return `${name} holds ${found.length} rows instead of ${rows.length}`;
    if (rows.length && !isDeepStrictEqual(found.map(text).sort(), rows.map(text).sort())) return `${name} does not hold the declared rows`;
  }
  return null;
}

// ---------------------------------------------------------------- one disposable installation
export type Outcome = { id: string; file: string; start: State; database?: string; oid?: number; ms: number; verdict: 'passed' | 'partly' | 'not run' | 'FAILED'; passed: string[]; notRun: string[]; failures: string[] };
const git = (...args: string[]) => spawnSync('git', ['-C', L.REPO, ...args], { encoding: 'utf8', windowsHide: true }).stdout.trimEnd();

/** Only one run at a time. Returns the function that ends it. */
export function takeLock(runId: string): () => void {
  try {
    writeFileSync(LOCK, `${process.pid} ${runId}`, { flag: 'wx' });
  } catch {
    const [pid, other] = readFileSync(LOCK, 'utf8').split(' ');
    let alive = true;
    try {
      process.kill(Number(pid), 0);
    } catch (err) {
      alive = (err as { code?: string }).code === 'EPERM';
    }
    if (alive) throw new L.Refused(`another run is going on (process ${pid}, run ${other})`);
    writeFileSync(LOCK, `${process.pid} ${runId}`); // that run stopped without ending
    const left = join(L.TIERC_ROOT, `ppg_tierc_${other}`);
    if (/^[0-9a-f]{32}$/.test(other) && existsSync(left)) pgDev('stop', left); // its server still holds the port; its files stay
  }
  return () => rmSync(LOCK);
}

function newFolder() {
  // §14.1 safeguards 1 to 4, as in pg-cluster.ts: a fixed root that is no link and protects nothing, and a folder made only for this run.
  const root = L.TIERC_ROOT;
  if ([parse(root).root, homedir(), L.REPO, L.DEV_HOME, join(L.DEV_HOME, 'data')].some((d) => L.sameDir(root, d) || L.isInside(d, root))) throw new L.Refused(`${root} is, or holds, a protected folder`);
  if (!existsSync(root)) mkdirSync(root);
  for (let p = root; dirname(p) !== p; p = dirname(p)) if (lstatSync(p).isSymbolicLink()) throw new L.Refused(`${p} is a link`);
  const runId = randomBytes(16).toString('hex');
  const release = takeLock(runId); // before the folder, so a refused run leaves nothing behind
  const dir = join(root, `ppg_tierc_${runId}`);
  mkdirSync(dir);
  writeFileSync(join(dir, 'run.token'), runId, { flag: 'wx' });
  return { runId, dir, release };
}

const pgDev = (command: string, dir: string) =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'pg-dev.ts'), command, '--throwaway', dir], { encoding: 'utf8', windowsHide: true });

export async function openInstallation() {
  const folder = newFolder();
  try {
    return await build(folder);
  } catch (err) {
    pgDev('stop', folder.dir); // fails when the server never started, which is fine
    folder.release();
    throw err;
  }
}

async function build({ runId, dir, release }: ReturnType<typeof newFolder>) {
  const must = (command: string) => {
    const r = pgDev(command, dir);
    if (r.status !== 0) throw new Error(`pg-dev.ts ${command}: ${L.lastLine(`${r.stdout}${r.stderr}`)}`);
  };
  must('init');
  const startedAfter = new Date();
  must('start');
  must('status');
  must('setup');
  const secrets = join(dir, 'secrets');
  const superuserPassword = L.passwordIn(secrets);
  const c = await L.connect(PORT, superuserPassword, 'postgres');
  const real = (p: string) => (existsSync(p) ? realpathSync.native(p) : p);
  const profile: L.Profile = async () => {
    const f = await L.facts(c);
    return L.tierCProblem({ ...f, dataDirectory: real(f.dataDirectory) }, { dataDir: real(join(dir, 'data')), serverStartedAfter: startedAfter });
  };
  const problem = await profile();
  if (problem) throw new L.Refused(`not the installation of this run: ${problem}`);
  // These databases are used once, so nothing has to survive a power cut. With it on, closing the installation
  // took more than two minutes here (30 Dec 2026). It changes nothing that a test looks at.
  await c.query('ALTER SYSTEM SET fsync = off');
  await c.query('SELECT pg_reload_conf()');

  // The template, built like pg-test-db.ts rebuild-template: 02_ppg.sql, then every approved migration, by its approved SHA-256.
  const env = L.pgEnv(secrets, PORT);
  const migrations = [...L.approvedHashes(true)].map(([name, hash]) => ({ name, hash }));
  await L.createTemplate(c, profile);
  const steps = [['-1', '-f', join(L.INSTALL, '02_ppg.sql')]];
  for (const { name, hash } of migrations) {
    if (L.sha256Of(join(L.MIGRATIONS, name)) !== hash) throw new L.Refused(`${name} is not the approved file`);
    steps.push(['-1', '-v', `name=${name}`, '-v', `sha=${hash}`, '-f', join(L.INSTALL, 'migrate_before.sql'), '-f', join(L.MIGRATIONS, name), '-f', join(L.INSTALL, 'migrate_after.sql')]);
  }
  for (const s of steps) {
    const r = L.psql(env, [...s, '-d', L.TEMPLATE]);
    if (r.status !== 0) throw new Error(`the template failed at ${s.at(-1)}: ${L.lastLine(r.stderr)}`);
  }
  const lines = L.checkLines(env, L.TEMPLATE);
  const failed = lines.filter((l) => !l.startsWith('PASS|'));
  if (!lines.length || failed.length) throw new Error(`${failed.length} of ${lines.length} checks failed in the template: ${failed.join('; ')}`);
  await L.closeTemplate(c, profile);

  must('app-passwords');
  const [appPassword, loginPassword] = ['ppg_app', 'ppg_login'].map((role) => readFileSync(join(secrets, `${role}.env`), 'utf8').trim().split('=')[1]);
  const states = await records();
  const runs = join(dir, 'runs');
  mkdirSync(runs);
  console.log(`Installation ${dir}: ${migrations.length} approved migrations, ${lines.length} checks pass in the template.`);

  /** A new database with the declared records. Nobody has used it yet. */
  async function provision(group: Group): Promise<L.RunRecord> {
    const rec = await L.provisionTestDb(c, profile, runs, L.TEMPLATE);
    const wrong = (await L.databaseChecks(c, rec.database, rec.runId)).filter((l) => !l.startsWith('PASS|'));
    if (wrong.length) throw new L.Refused(`${rec.database}: ${wrong.join('; ')}`);
    const db = await L.connect(PORT, superuserPassword, rec.database);
    try {
      await putRecords(db, states[group.start]);
    } finally {
      await db.end();
    }
    return rec;
  }

  const claimed = new Set<string>();
  /** The last look before the first statement of a group. Then the database counts as used, for good. */
  async function claim(rec: L.RunRecord, group: Group): Promise<void> {
    const name = L.nameProblem(rec.database);
    if (name) throw new L.Refused(name);
    if (claimed.has(group.id)) throw new L.Refused(`${group.id} already had its database`);
    const seen = await L.observe(c, rec.database);
    if (seen.oid === null) throw new L.Refused(`${rec.database} does not exist`);
    if (seen.oid !== rec.oid) throw new L.Refused(`${rec.database} has number ${seen.oid}, not ${rec.oid}`);
    if (seen.marker !== rec.runId) throw new L.Refused(`${rec.database} carries the mark of another run`);
    const used = await L.usedBy(c, rec.database);
    if (used) throw new L.Refused(`${rec.database} was already used by ${used}`);
    const db = await L.connect(PORT, superuserPassword, rec.database);
    try {
      const difference = await recordsProblem(db, states[group.start]);
      if (difference) throw new L.Refused(`${rec.database} is not in state ${group.start}: ${difference}`);
    } finally {
      await db.end();
    }
    await L.disposableChange(c, profile, 'used', rec.database, group.id.toLowerCase());
    claimed.add(group.id);
  }

  /** Runs the cases of a group that can run, in a process of their own. */
  async function runTests(rec: L.RunRecord, group: Group, ms = GROUP_MS, tests = TESTS): Promise<Outcome> {
    const begun = Date.now();
    const wanted = group.cases.filter((x) => !x.not);
    const passes = new Map<string, number>();
    const failures: string[] = [];
    const output: string[] = [];
    const target = { group: group.id.toLowerCase(), port: PORT, database: rec.database, runId: rec.runId, superuserPassword, appPassword, loginPassword };
    const clean = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(PG|PPG_|NODE_)/i.test(name)));
    const exact = (name: string) => new RegExp(`^${RegExp.escape(name)}$`);
    const stream = run({
      files: [join(tests, group.file)],
      testNamePatterns: wanted.map((x) => exact(x.name)),
      env: { ...clean, PPG_TEST_PG: JSON.stringify(target) },
      execArgv: ['--disable-warning=ExperimentalWarning'],
      signal: AbortSignal.timeout(ms),
    } as Parameters<typeof run>[0]);
    for await (const { type, data } of stream as AsyncIterable<{ type: string; data: any }>) {
      if (type === 'test:stderr' || type === 'test:stdout') output.push(data.message);
      if (type !== 'test:pass' && type !== 'test:fail') continue;
      if (type === 'test:fail') {
        const { cause } = data.details.error;
        failures.push(`${data.name}: ${String(cause?.message ?? cause ?? data.details.error.message)}`);
      } else if (data.details.type !== 'suite' && data.file && data.line && data.name !== data.file) {
        if (data.skip !== undefined || data.todo !== undefined) failures.push(`${data.name}: was skipped or is still to do`);
        else passes.set(`${data.line}|${data.name}`, (passes.get(`${data.line}|${data.name}`) ?? 0) + 1);
      }
    }
    for (const x of wanted) {
      const times = passes.get(x.key) ?? 0;
      passes.delete(x.key);
      if (times !== 1) failures.push(`${x.name}: passed ${times} times instead of once`);
    }
    for (const key of passes.keys()) failures.push(`${key}: ran, but is not in the table`);
    writeFileSync(join(runs, `${group.id}.log`), output.join('')); // what PPG and the tests printed
    const missing = group.cases.filter((x) => x.not).map((x) => `${x.name} [${x.not}]`);
    return {
      id: group.id, file: group.file, start: group.start, database: rec.database, oid: rec.oid, ms: Date.now() - begun,
      verdict: failures.length ? 'FAILED' : missing.length ? 'partly' : 'passed',
      passed: failures.length ? [] : wanted.map((x) => x.name), notRun: missing, failures,
    };
  }

  async function close(): Promise<void> {
    await c.query('ALTER ROLE ppg_app PASSWORD NULL; ALTER ROLE ppg_login PASSWORD NULL').catch(() => {});
    await c.end().catch(() => {});
    try {
      must('stop');
    } finally {
      release();
    }
  }
  return { runId, dir, runs, c, profile, migrations, secrets: [superuserPassword, appPassword, loginPassword], superuserPassword, provision, claim, runTests, close };
}
export type Installation = Awaited<ReturnType<typeof openInstallation>>;

// ---------------------------------------------------------------- a whole run
/** The final word. Anything missing, skipped, interrupted or outside the table means "not passed". */
export function verdict(outcomes: Outcome[], groups: Group[], problems: string[], evidence: string | null) {
  const wrong = [...problems];
  for (const g of groups) {
    const o = outcomes.filter((x) => x.id === g.id);
    if (o.length !== 1) wrong.push(`${g.id} has ${o.length} results`);
  }
  for (const o of outcomes) {
    if (!groups.some((g) => g.id === o.id)) wrong.push(`${o.id} is not in the table`);
    if (o.verdict === 'FAILED') wrong.push(`${o.id} failed`);
  }
  if (evidence) wrong.push(`the evidence was not saved: ${evidence}`);
  const open = outcomes.filter((o) => o.verdict === 'partly' || o.verdict === 'not run').length;
  return { exit: wrong.length ? 1 : open ? 3 : 0, wrong, text: wrong.length || open ? `NOT PASSED: ${wrong.length} problems, ${open} groups not run or only partly run` : 'PASSED' };
}

function saveEvidence(installation: Installation, files: Record<string, string>) {
  const folder = join(installation.dir, 'evidence');
  mkdirSync(folder);
  const list: string[] = [];
  for (const [name, text] of Object.entries(files)) {
    const secret = L.secretProblem(text, installation.secrets);
    if (secret) throw new Error(`${name} holds ${secret}`);
    writeFileSync(join(folder, name), text, { flag: 'wx' });
    list.push(`${L.sha256Of(join(folder, name))}  ${name}`);
  }
  writeFileSync(join(folder, 'SHA256SUMS.txt'), `${list.join('\n')}\n`, { flag: 'wx' });
  return folder;
}

async function main() {
  const only = process.argv[2] === '--only' ? process.argv[3]?.split(',') : undefined;
  if (process.argv.length > 2 && !only) throw new Error('usage: node scripts/pg-groups.ts [--only G1,G2]');
  const began = new Date();
  const installation = await openInstallation();
  let exit = 1;
  try {
    const { groups, left, problems, counted } = await inventory(installation.runs);
    const chosen = only ? only.map((id) => groups.find((g) => g.id === id) ?? { id, missing: true }) : groups;
    for (const g of chosen) if ('missing' in g) problems.push(`${g.id} is not in the table`);
    const list = chosen.filter((g): g is Group => !('missing' in g));
    console.log(`${counted.groups} groups with ${counted.cases} cases, ${counted.noDatabase} cases without a database and ${counted.sqliteOnly} for SQLite only. This run: ${list.length} groups.`);
    const runnable = (g?: Group) => g?.cases.some((x) => !x.not);
    // The next database is made while a group runs. The groups themselves run one after another.
    const ahead = (from: number) => {
      const next = list.slice(from).find(runnable);
      const made = next && installation.provision(next);
      made?.catch(() => {}); // reported when its turn comes
      return { next, made };
    };
    const outcomes: Outcome[] = [];
    let { next, made } = ahead(0);
    for (const [i, g] of list.entries()) {
      let o: Outcome = { id: g.id, file: g.file, start: g.start, ms: 0, verdict: 'not run', passed: [], notRun: g.cases.map((x) => `${x.name} [${x.not}]`), failures: [] };
      if (runnable(g)) {
        try {
          if (next !== g) throw new Error('the database was made for another group');
          const rec = await made!;
          await installation.claim(rec, g);
          ({ next, made } = ahead(i + 1));
          o = await installation.runTests(rec, g);
        } catch (err) {
          o = { ...o, verdict: 'FAILED', failures: [(err as Error).message] };
          if (next === g) ({ next, made } = ahead(i + 1));
        }
      }
      outcomes.push(o);

      console.log(`${o.verdict.padEnd(7)} ${o.id.padEnd(5)} ${o.start} ${o.file}: ${o.passed.length} of ${g.cases.length} cases passed, ${o.ms} ms`);
      for (const f of o.failures) console.log(`        ${f.split('\n').slice(0, 12).join('\n        ')}`);
    }
    const files = ['src', 'test', 'scripts', 'db'].flatMap((d) => readdirSync(join(L.APP, d), { recursive: true, encoding: 'utf8' }).map((f) => join(L.APP, d, f)))
      .filter((f) => statSync(f).isFile());
    let evidence: string | null = null;
    const judge = () => verdict(outcomes, only ? list : groups, problems, evidence);
    try {
      const folder = saveEvidence(installation, {
        'result.json': JSON.stringify({
          runId: installation.runId, began, ended: new Date(), result: only ? `only some groups were asked for: ${judge().text}` : judge().text, chosen: only ?? 'all', problems,
          commit: git('rev-parse', 'HEAD'), changes: git('status', '--porcelain', '--', 'app').split('\n'),
          migrations: installation.migrations, outcomes, left, outside: OUTSIDE, reasons: REASONS,
        }, null, 2),
        'files.sha256.txt': files.map((f) => `${L.sha256Of(f)}  ${f.slice(L.APP.length + 1).replaceAll('\\', '/')}`).join('\n'),
      });
      console.log(`Evidence: ${folder} (SHA256SUMS.txt: ${createHash('sha256').update(readFileSync(join(folder, 'SHA256SUMS.txt'))).digest('hex')})`);
    } catch (err) {
      evidence = (err as Error).message;
    }
    const end = judge();
    const count = (v: Outcome['verdict']) => outcomes.filter((o) => o.verdict === v).length;
    console.log(`Groups: ${count('passed')} passed, ${count('partly')} partly run without a failure, ${count('not run')} not run, ${count('FAILED')} failed. `
      + `Cases: ${outcomes.reduce((n, o) => n + o.passed.length, 0)} passed, ${outcomes.reduce((n, o) => n + o.notRun.length, 0)} not run.`);
    for (const w of end.wrong) console.log(`PROBLEM ${w}`);
    console.log(only ? `NOT PASSED as a whole: only ${list.length} of ${groups.length} groups were asked for. These groups alone: ${end.text}` : end.text);
    exit = only && end.exit === 0 ? 3 : end.exit;
  } finally {
    await installation.close();
  }
  return exit;
}

if (import.meta.main) {
  process.exitCode = await main().catch((err: Error) => {
    console.error(`STOPPED: ${err.message}`);
    return 1;
  });
}
