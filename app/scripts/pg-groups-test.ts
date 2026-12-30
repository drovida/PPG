// T23.1 to T23.3 of the sign-in design: does the test runner (pg-groups.ts) keep its promises?
//
//   node scripts/pg-groups-test.ts
//
// It builds a disposable installation of its own and gives the runner small made-up test files: good ones,
// and ones that skip, stop, hang or lie. Exit 0 only when every line is PASS. Synthetic data only.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { approvedList } from './approved-list.ts';
import * as L from './pg-lifecycle.ts';
import { inventory, LOCK, openInstallation, takeLock, verdict } from './pg-groups.ts';
import type { Group, Outcome, PLAN } from './pg-groups.ts';

const REAL_LIST = readFileSync(join(L.MIGRATIONS, 'approved.sha256'), 'utf8');
const lines: string[] = [];
const result = (id: string, ok: boolean, detail: string) => {
  lines.push(`${ok ? 'PASS' : 'FAIL'}|${id}|${detail}`);
  console.log(lines.at(-1));
};
const refusal = (work: Promise<unknown>) => work.then(() => 'nothing was refused', (err: Error) => `${err instanceof L.Refused ? '' : 'NOT A REFUSAL: '}${err.message}`);
const refused = (id: string, text: string, expected: RegExp) => result(id, expected.test(text) && !text.startsWith('NOT A'), text);

// ---------------------------------------------------------------- the made-up test files
const HELPERS = JSON.stringify(pathToFileURL(join(L.APP, 'test', 'helpers.ts')).href);
const HEAD = `import assert from 'node:assert/strict'; import { after, before, describe, it } from 'node:test'; import { RWANDA, startTestServer } from ${HELPERS};\n`;
/** The same emails, Organization name and FCP code in every group, and the group must find only the four declared users. */
const SAME = (name: string) => `describe('${name}', () => {
  let t; before(async () => { t = await startTestServer(); }); after(() => t.close());
  it('adds the same organization and FCP', async () => {
    const count = (table) => t.db.prepare('SELECT count(*) AS n FROM ' + table).get().n;
    assert.deepEqual(['users', 'sessions', 'organizations', 'memberships', 'units', 'audit_events'].map(count), [4, 0, 0, 0, 0, 0]);
    const admin = await t.login('admin@example.test'), alice = await t.login('alice@example.test');
    const org = await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Same Org', adminEmail: 'alice@example.test', ...RWANDA } });
    assert.equal(org.status, 201);
    const unit = await t.api('POST', '/api/organizations/' + org.json.organization.id + '/units', { token: alice, body: { name: 'Same FCP', code: 'RW9501' } });
    assert.equal(unit.status, 201);
  });
});\n`;
const ONE = (body: string) => `${HEAD}describe('group', () => {\n${body}\n});`;
const GOOD = "it('good', () => {});";
const FILES: Record<string, string> = {
  'a.test.ts': HEAD + SAME('first') + SAME('second'),
  'b.test.ts': HEAD + SAME('first') + SAME('second'),
  'exits.test.ts': ONE(`${GOOD} it('stops', () => { process.exit(0); }); it('never reached', () => {});`),
  'extra.test.ts': ONE(GOOD),
  'fails.test.ts': ONE(`${GOOD} it('bad', () => { assert.equal(1, 2); });`),
  'hangs.test.ts': ONE(`${GOOD} it('hangs', () => new Promise((resolve) => setTimeout(resolve, 60_000)));`),
  'other.test.ts': ONE("it('uses the database', async () => { const t = await startTestServer(); await t.close(); });"),
  'skips.test.ts': ONE(`${GOOD} it('skipped', { skip: true }, () => {});`),
  'todo.test.ts': ONE(`${GOOD} it('to do', { todo: true }, () => {});`),
  'twice.test.ts': ONE("it('asks for two databases', async () => { const t = await startTestServer(); await t.close(); await startTestServer(); });"),
};

{
  const names = (disposable: boolean, text = REAL_LIST) => [...approvedList(text, disposable).keys()].map((n) => n.slice(0, 4)).join();
  const other = REAL_LIST.replaceAll('disposable-only', 'some-other-word');
  result('M2.0006_in_disposable_installations_only', names(true) === '0001,0002,0003,0004,0005,0006' && names(false) === '0001,0002,0003,0004,0005' && names(true, other) === names(false),
    `disposable: ${names(true)}; any other installation: ${names(false)}; with an unknown word instead of "disposable-only": ${names(true, other)}`);
}

const run = await openInstallation();
try {
  const tests = join(run.dir, 'made-up');
  mkdirSync(tests);
  for (const [name, text] of Object.entries(FILES)) writeFileSync(join(tests, name), text);
  const plan: typeof PLAN = Object.fromEntries(Object.keys(FILES).map((f) => [f, { start: 'S1' as const }]));
  const table = await inventory(run.runs, tests, plan, {}, null);
  const group = (file: string, n = 0) => table.groups.filter((g) => g.file === file)[n];
  result('T23.the_made_up_table', table.problems.length === 0 && table.groups.length === 12, `${table.groups.length} groups, problems: ${table.problems.join('; ') || 'none'}`);

  // ------------------------------------------------------------ T17.4: the two passwords of PPG lie apart, for this Windows user only
  const files = ['ppg_app', 'ppg_login'].map((role) => join(run.dir, 'secrets', `${role}.env`));
  const [one1, two1] = files.map((f) => readFileSync(f, 'utf8').trim().split('=')[1]);
  result('T17.4.two_password_files', one1.length >= 32 && two1.length >= 32 && one1 !== two1 && files.every((f) => L.aclProblem(f) === null),
    'one file for each account, with different passwords, and no other Windows account has a right to read them');

  // ------------------------------------------------------------ T23.1: a database for every group, in its declared state
  const databases: number[] = [];
  const play = async (g: Group, ms?: number): Promise<Outcome> => {
    const rec = await run.provision(g);
    await run.claim(rec, g);
    databases.push(rec.oid);
    return run.runTests(rec, g, ms, tests);
  };
  for (const [file, order] of [['a.test.ts', [0, 1]], ['b.test.ts', [1, 0]]] as const) {
    const played = [await play(group(file, order[0])), await play(group(file, order[1]))];
    result(`T23.1.same_data.${order.join('_then_')}`, played.every((o) => o.verdict === 'passed' && o.passed.length === 1),
      played.map((o) => `${o.passed.join() || o.failures.join()}: ${o.verdict}`).join('; '));
  }
  const g = group('fails.test.ts');
  const direct = async (rec: L.RunRecord, sql: string) => {
    const db = await L.connect(55433, run.superuserPassword, rec.database);
    await db.query(sql).finally(() => db.end());
  };
  const more = await run.provision(g);
  await direct(more, "INSERT INTO ppg_audit.audit_events (action) VALUES ('synthetic.extra')");
  refused('T23.1.one_row_too_many', await refusal(run.claim(more, g)), /is not in state S1: audit_events holds 1 rows instead of 0/);
  const other = await run.provision(g);
  await direct(other, "UPDATE ppg_identity.users SET display_name = 'Somebody else' WHERE email = 'bob@example.test'");
  refused('T23.1.another_value', await refusal(run.claim(other, g)), /is not in state S1: users does not hold the declared rows/);

  // ------------------------------------------------------------ T23.2: what the runner refuses, before the first statement of a test
  const used = await run.provision(g);
  await run.claim(used, g);
  refused('T23.2.used', await refusal(run.claim(used, group('skips.test.ts'))), /was already used by g\d+/);
  const again = await run.provision(g);
  refused('T23.2.second_database_for_a_group', await refusal(run.claim(again, g)), /already had its database/);
  const s = group('skips.test.ts');
  const spare = await run.provision(s);
  const oid = async (database: string) => (await L.observe(run.c, database)).oid!;
  refused('T23.2.mark_of_another_run', await refusal(run.claim({ ...spare, runId: 'f'.repeat(32) }, s)), /carries the mark of another run/);
  refused('T23.2.another_number', await refusal(run.claim({ ...spare, oid: spare.oid + 1 }, s)), /has number/);
  refused('T23.2.missing_database', await refusal(run.claim({ ...spare, database: `ppg_test_${'0'.repeat(16)}` }, s)), /does not exist/);
  for (const name of ['ppg', 'postgres', L.TEMPLATE]) refused(`T23.2.${name}`, await refusal(run.claim({ ...spare, database: name, oid: await oid(name) }, s)), /./);
  const before = readdirSync(L.TIERC_ROOT).length;
  const second = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(import.meta.dirname, 'pg-groups.ts')], { encoding: 'utf8', windowsHide: true });
  result('T23.2.second_run', second.status === 1 && /another run is going on/.test(second.stderr) && readdirSync(L.TIERC_ROOT).length === before,
    `exit ${second.status}: ${L.lastLine(second.stderr)}; new folders: ${readdirSync(L.TIERC_ROOT).length - before}`);
  // The test's own side looks too: with the database of another group it stops before the first statement.
  const o = group('other.test.ts');
  const wrong = await run.runTests(used, o, undefined, tests);
  result('T23.2.the_test_looks_too', wrong.verdict === 'FAILED' && /not the test database of this group/.test(wrong.failures.join()), wrong.failures[0]);

  // ------------------------------------------------------------ T23.3: nothing that did not run counts as passed
  const bad = async (id: string, file: string, expected: RegExp, rec?: L.RunRecord, ms?: number) => {
    const outcome = rec ? await run.runTests(rec, group(file), ms, tests) : await play(group(file), ms);
    const end = verdict([outcome], [group(file)], [], null);
    result(`T23.3.${id}`, outcome.verdict === 'FAILED' && outcome.passed.length === 0 && end.exit === 1 && expected.test(outcome.failures.join('\n')),
      `${end.text}; ${outcome.failures.join(' / ').replace(/\s+/g, ' ').slice(0, 220)}`);
  };
  await bad('failed_case', 'fails.test.ts', /bad: passed 0 times/, used);
  await bad('skipped_case', 'skips.test.ts', /skipped: was skipped or is still to do/);
  await bad('to_do_case', 'todo.test.ts', /to do: was skipped or is still to do/);
  await bad('stopped_halfway', 'exits.test.ts', /never reached: passed 0 times/);
  await bad('interrupted', 'hangs.test.ts', /hangs: passed 0 times/, undefined, 6_000);
  await bad('two_databases', 'twice.test.ts', /asked for a second database/);
  // After the count, the file gets a second test that hides behind the name of the first.
  writeFileSync(join(tests, 'extra.test.ts'), ONE(`${GOOD}\nit('good', () => {});`));
  await bad('case_not_in_the_table', 'extra.test.ts', /ran, but is not in the table/);

  const passed = (x: Group): Outcome => ({ id: x.id, file: x.file, start: x.start, ms: 1, verdict: 'passed', passed: ['x'], notRun: [], failures: [] });
  const [one, two] = table.groups;
  const judged = (id: string, end: ReturnType<typeof verdict>, exit: number, expected: RegExp) => result(`T23.3.${id}`, end.exit === exit && expected.test(`${end.text} ${end.wrong.join()}`), `exit ${end.exit}: ${end.text} ${end.wrong.join('; ')}`);
  judged('everything_ran', verdict([passed(one), passed(two)], [one, two], [], null), 0, /^PASSED/);
  judged('missing_group', verdict([passed(one)], [one, two], [], null), 1, /NOT PASSED.*has 0 results/);
  judged('group_twice', verdict([passed(one), passed(one)], [one], [], null), 1, /NOT PASSED.*has 2 results/);
  judged('group_not_in_the_table', verdict([passed(one), passed(two)], [one], [], null), 1, /NOT PASSED.*is not in the table/);
  judged('group_not_run', verdict([passed(one), { ...passed(two), verdict: 'not run', passed: [] }], [one, two], [], null), 3, /NOT PASSED: 0 problems, 1 groups/);
  judged('group_partly_run', verdict([{ ...passed(one), verdict: 'partly' }], [one], [], null), 3, /NOT PASSED: 0 problems, 1 groups/);
  judged('evidence_not_saved', verdict([passed(one)], [one], [], 'disk full'), 1, /NOT PASSED.*evidence was not saved/);

  const { 'todo.test.ts': _gone, ...shorter } = plan;
  const a = await inventory(run.runs, tests, shorter, {}, null);
  result('T23.3.file_not_in_the_table', a.problems.some((p) => p === 'todo.test.ts is not in the table'), a.problems.join('; '));
  const b = await inventory(run.runs, tests, { ...plan, 'gone.test.ts': { start: 'S1' } }, {}, null);
  result('T23.3.missing_file', b.problems.some((p) => /gone\.test\.ts is in the table, but the file is missing/.test(p)), b.problems.join('; '));
  const n = await inventory(run.runs, tests, plan, {}, { groups: 13, cases: 1, noDatabase: 0, sqliteOnly: 0 });
  result('T23.3.other_numbers', n.problems.some((p) => /the table gives .* not /.test(p)), n.problems.join('; ').slice(0, 220));

  // One group, one database: no number appears twice.
  result('T23.1.no_database_twice', new Set(databases).size === databases.length && databases.length >= 9, `${databases.length} groups ran in ${new Set(databases).size} databases`);
} finally {
  await run.close();
}
// A lock left behind by a run that stopped without ending does not block the next one; the lock of a living run does.
result('T23.2.lock_removed', !existsSync(LOCK), 'after the run');
writeFileSync(LOCK, `${spawnSync(process.execPath, ['-e', '']).pid} ${'0'.repeat(32)}`);
const release = takeLock('1'.repeat(32));
result('T23.2.old_lock', readFileSync(LOCK, 'utf8').startsWith(`${process.pid} `), 'the lock of a process that is gone is taken over');
refused('T23.2.living_lock', await refusal((async () => takeLock('2'.repeat(32)))()), /another run is going on/);
release();
if (existsSync(LOCK)) rmSync(LOCK);

// The whole runner is killed after its first group, as when the PC stops. That must never look like a result.
const killed = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(import.meta.dirname, 'pg-groups.ts'), '--only', 'G107,G108,G109'], { windowsHide: true });
let printed = '';
for await (const chunk of killed.stdout) {
  printed += chunk;
  if (/^passed /m.test(printed)) killed.kill();
}
const folder = /^Installation (.+?): /m.exec(printed)?.[1] ?? '';
result('T23.3.whole_run_killed', killed.exitCode !== 0 && existsSync(join(folder, 'runs')) && !existsSync(join(folder, 'evidence')) && !/PASSED|Evidence/.test(printed),
  `exit ${killed.exitCode ?? killed.signalCode}, no evidence and no verdict after: ${L.lastLine(printed)}`);
const next = await openInstallation().then(async (x) => (await x.close(), 'the next run started and ended normally'), (err: Error) => err.message);
result('T23.3.run_after_a_killed_run', next.startsWith('the next run') && !existsSync(LOCK), next);

const failed = lines.filter((l) => !l.startsWith('PASS|')).length;
console.log(`${lines.length - failed} of ${lines.length} lines pass.`);
process.exitCode = failed ? 1 : 0;
