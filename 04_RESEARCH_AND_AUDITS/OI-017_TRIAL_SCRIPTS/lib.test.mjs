// Tests of lib.mjs with made-up results. PostgreSQL is not needed, and the trial itself is not run.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { compareWithList, EXPECTED, judge, listLines, readLines, remedyRequired, reviewedHash, runProgram, saveEvidence, sha256, startWatch, Stop, watchProblem } from './lib.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oi017-lib-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const GB = 1024 ** 3;
const env = { SystemRoot: process.env.SystemRoot, PATH: process.env.PATH };
const node = (code, options = {}) => runProgram(process.execPath, ['-e', code], { env, ...options });

const OBSERVED = /T25\.2\.end_rows|wrong_function_at_drop|T25\.6\.S_|pg_stats|leakproof|old_statistics|T19\.v|T19\.(before|zero|cleared)\.(item|unit)/;
/** A perfect run, in which "before" and "cleared" name the pairs with a difference. Required tests only. */
function good({ before = [], cleared = [] } = {}) {
  const results = new Map();
  for (const id of Object.values(EXPECTED).flat()) {
    const [, phase, pair] = id.split('.');
    const pairs = { before, zero: before, cleared }[phase];
    results.set(id, OBSERVED.test(id)
      ? { kind: 'RECORD', outcome: pairs ? `differs=${pairs.includes(pair) ? 'yes' : 'no'}` : 'x', detail: '' }
      : { kind: 'RESULT', outcome: 'pass', detail: '' });
  }
  if (!before.some((x) => !x.endsWith('_org'))) for (const id of EXPECTED['T19(iii)']) results.delete(id);
  return results;
}
const outcome = (results) => Object.fromEntries(judge(results).map((t) => [t.test, t.result]));
const fail = (results, id) => results.set(id, { kind: 'RESULT', outcome: 'fail', detail: '' });

describe('one result for each test', () => {
  it('a perfect run passes, and T19(iii) is not required', () => {
    assert.deepEqual(outcome(good()), {
      SETUP: 'PASS', 'T25(1)': 'PASS', 'T25(2)': 'PASS', 'T25(3)': 'PASS', 'T25(4)': 'PASS', 'T25(6)': 'PASS',
      'T19(i)': 'PASS', 'T19(ii)': 'RECORDED', 'T19(iii)': 'NOT REQUIRED', 'T19(v)': 'RECORDED',
    });
  });
  it('every single missing line is noticed, and every failed line too', () => {
    const full = good({ before: ['item_label', 'item_amount'] });
    for (const [test, ids] of Object.entries(EXPECTED)) {
      for (const id of ids.filter((x) => x !== 'T19.cleanup')) {
        const results = new Map(full);
        results.delete(id);
        assert.equal(outcome(results)[test], 'NOT RUN', `${id} missing`);
        fail(results, id);
        assert.match(outcome(results)[test], /^(FAIL|INCONCLUSIVE)$/, `${id} failed or of the wrong kind`);
      }
    }
  });
  it('T25(6) is INCONCLUSIVE when T25(1), (2), (3) or (4) is not PASS', () => {
    for (const id of ['T25.1.grant', 'T25.2.order', 'T25.3.source', 'T25.4.no_force']) {
      const results = good();
      fail(results, id);
      assert.equal(outcome(results)['T25(6)'], 'INCONCLUSIVE');
      results.delete(id);
      assert.equal(outcome(results)['T25(6)'], 'INCONCLUSIVE');
    }
  });
  it('T19(iii) is required only for a valid difference in text or an amount', () => {
    assert.equal(remedyRequired(good({ before: ['item_org', 'unit_org'] })), false);
    for (const pair of ['item_label', 'item_amount', 'item_amount_over', 'unit_name', 'unit_name_range']) assert.equal(remedyRequired(good({ before: [pair] })), true, pair);
    const invalid = good({ before: ['item_label'] });
    fail(invalid, 'T19.before.control');
    assert.equal(remedyRequired(invalid), false);
    assert.equal(outcome(invalid)['T19(ii)'], 'INCONCLUSIVE');
  });
  it('tells whether the fix works, and does not judge it when the control or the clearing failed', () => {
    const reason = (results) => judge(results).find((t) => t.test === 'T19(iii)').reason;
    assert.match(reason(good({ before: ['item_label'] })), /The fix works/);
    assert.match(reason(good({ before: ['item_label'], cleared: ['item_label'] })), /does not work: item_label/);
    for (const id of ['T19.cleared.control', 'T19.zero.control', 'T19.iii.cleared']) {
      const results = good({ before: ['item_label'] });
      fail(results, id);
      assert.equal(outcome(results)['T19(iii)'], 'INCONCLUSIVE', id);
    }
  });
  it('the matched comparison decides, not the comparison with an absent value', () => {
    const recorded = (results, id, answer) => results.set(id, { kind: 'RECORD', outcome: `differs=${answer}`, detail: '' });
    const absentOnly = good();
    recorded(absentOnly, 'T19.before.item_label', 'yes');
    assert.equal(remedyRequired(absentOnly), false);
    const matchedOnly = good({ before: ['item_label'] });
    recorded(matchedOnly, 'T19.before.item_label', 'no');
    assert.equal(remedyRequired(matchedOnly), true);
    assert.equal(EXPECTED['T19(iii)'].some((id) => id.startsWith('T19.zero.') && id.endsWith('.hidden')), false);
  });
  it('refuses a line that appears twice and marks an unknown line', () => {
    const results = new Map();
    readLines('psql:x.sql:1: NOTICE:  RESULT|SETUP.own_rows|pass|rows 3\nRECORD|new|x|y\n', results);
    assert.equal(results.get('SETUP.own_rows').outcome, 'pass');
    assert.equal(listLines(results).find((l) => l.id === 'new').state, 'UNEXPECTED');
    assert.throws(() => readLines('RESULT|SETUP.own_rows|pass|again', results), Stop);
  });
  it('the SQL files print no name that the runner does not expect', () => {
    const sql = new URL('./sql/', import.meta.url);
    const text = fs.readdirSync(sql).map((f) => fs.readFileSync(new URL(f, sql), 'utf8')).join('\n');
    const names = [...text.matchAll(/(?:RESULT\||RECORD\||')((?:SETUP|T25|T19)\.[\w.]+)(?=[|'])/g)].map((m) => m[1]).filter((x) => !x.endsWith('.') && !x.endsWith('_'));
    assert.ok(names.length > 30, String(names.length));
    const expected = Object.values(EXPECTED).flat();
    assert.deepEqual(names.filter((x) => !expected.includes(x)), []);
  });
});

describe('watching memory and disk', () => {
  const at = (list) => list.map(([seconds, memory, disk = 100]) => ({ at: seconds * 1000, memory: memory * GB, disk: disk * GB }));
  it('follows the limits of the plan', () => {
    assert.equal(watchProblem(at([[0, 2], [5, 0.9], [10, 0.9]]), 10_000), null);
    assert.match(watchProblem(at([[0, 0.9], [5, 0.9], [10, 0.9]]), 10_000), /three readings/);
    assert.equal(watchProblem(at([[0, 0.9], [5, 1], [10, 0.9]]), 10_000), null);
    assert.match(watchProblem(at([[0, 0.49]]), 0), /0\.5 GB/);
    assert.match(watchProblem(at([[0, 2, 4.9]]), 0), /disk/);
    assert.match(watchProblem(at([[0, 2], [16, 2]]), 16_000), /15 seconds/);
    assert.match(watchProblem(at([[0, 2]]), 15_001), /15 seconds/);
    for (const memory of [NaN, 0, -1, undefined]) assert.match(watchProblem([{ at: 0, memory, disk: GB * 9 }], 0), /reading failed/);
  });
  it('ends the running program, refuses the next one, and still allows the server to be stopped', async () => {
    let memory = 3 * GB;
    const watch = startWatch(() => ({ memory, disk: 100 * GB }), 20);
    const running = node('setTimeout(() => {}, 60000)', { watch });
    memory = 0.1 * GB;
    await assert.rejects(running, /0\.5 GB/);
    await assert.rejects(async () => node('', { watch }), /0\.5 GB/);
    assert.equal((await node('console.log("stopped")', { watch, always: true })).stdout.trim(), 'stopped');
    watch.end();
  });
  it('treats a reading that throws as a problem', () => {
    const watch = startWatch(() => { throw new Error('x'); }, 1000);
    watch.end();
    assert.match(watch.problem, /reading failed/);
  });
});

describe('running a program', () => {
  it('reports a failure, a time limit and a missing program, and writes output to a file', async () => {
    await assert.rejects(node('process.exit(3)'), /ended with code 3/);
    assert.equal((await node('process.exit(3)', { allowFail: true })).status, 3);
    await assert.rejects(node('setTimeout(() => {}, 60000)', { timeout: 200, allowFail: true }), /took longer/);
    await assert.rejects(runProgram(path.join(dir, 'missing.exe'), [], { env }), /could not run/);
    const outFile = path.join(dir, 'out.txt');
    await node('console.log("a"); console.error("b")', { outFile });
    assert.match(fs.readFileSync(outFile, 'utf8'), /a\r?\nb/);
  });
});

describe('fingerprints and evidence', () => {
  it('ignores line endings only', () => {
    const [a, b] = ['a.sql', 'b.sql'].map((f) => path.join(dir, f));
    fs.writeFileSync(a, 'x\r\ny\r\n');
    fs.writeFileSync(b, 'z\n');
    const list = `${sha256('x\ny\n')}  a\n${reviewedHash(b)}  b\n`;
    compareWithList(list, new Map([['a', a], ['b', b]]));
    assert.throws(() => compareWithList(list, new Map([['a', a]])), /missing/);
    assert.throws(() => compareWithList(list, new Map([['a', a], ['b', b], ['c', a]])), /not in the list/);
    fs.writeFileSync(b, 'changed\n');
    assert.throws(() => compareWithList(list, new Map([['a', a], ['b', b]])), /has changed/);
  });

  const token = 'f'.repeat(64);
  let n = 0;
  function save(change = () => {}) {
    const out = path.join(dir, `run-${++n}`);
    fs.mkdirSync(out);
    const serverLog = path.join(dir, `server-${n}.log`);
    fs.writeFileSync(serverLog, 'started\n');
    const input = {
      out, token, serverLog, results: good(), scripts: [{ name: '00', status: 0 }],
      readings: [{ at: 0, memory: 2 * GB, disk: 9 * GB }, { at: 5000, memory: 2 * GB, disk: 9 * GB }],
      meta: { runId: 'test', commit: 'c', version: 'v', zipSha256: 'z', started: 's', finished: 'f', problems: [] },
    };
    change(input);
    return { ...saveEvidence(input), out, report: fs.readFileSync(path.join(out, 'REPORT.md'), 'utf8') };
  }
  it('is complete only when nothing is wrong, and names the fingerprint of its own list', () => {
    const { problems, out, report } = save();
    assert.deepEqual(problems, []);
    assert.match(report, /\*\*COMPLETE\*\*/);
    assert.ok(report.includes(sha256(fs.readFileSync(path.join(out, 'SHA256SUMS.txt')))));
    assert.throws(() => fs.writeFileSync(path.join(out, 'results.json'), 'x'), /EPERM|EACCES/);
  });
  it('says INCOMPLETE for each kind of problem, and still saves the evidence', () => {
    const changes = {
      'stopped early': (i) => i.meta.problems.push('stopped early'),
      'Unexpected line': (i) => i.results.set('new', { kind: 'RECORD', outcome: 'x', detail: '' }),
      '1 expected lines are missing': (i) => i.results.delete('T25.1.grant'),
      'did not end normally': (i) => i.scripts.push({ name: '10', status: 3 }),
      'have a gap': (i) => i.readings.push({ at: 60_000, memory: GB, disk: 9 * GB }),
      'no server log': (i) => fs.rmSync(i.serverLog),
      'SERVER LOG HOLDS': (i) => fs.writeFileSync(i.serverLog, token),
      'TOKEN APPEARED in x.txt': (i) => fs.writeFileSync(path.join(i.out, 'x.txt'), `psql printed ${sha256(token)}`),
      'TOKEN APPEARED in results.json': (i) => { i.results.get('T25.1.grant').detail = `printed ${token}`; },
    };
    for (const [text, change] of Object.entries(changes)) {
      const { problems, report, out } = save(change);
      assert.equal(problems.length, 1, text);
      assert.match(problems[0], new RegExp(text));
      assert.match(report, /INCOMPLETE/);
      assert.equal(fs.existsSync(path.join(out, 'SHA256SUMS.txt')), true);
      assert.equal(fs.existsSync(path.join(out, 'server.log')), !/server log/i.test(text));
    }
    const printed = save((i) => fs.writeFileSync(path.join(i.out, 'psql.txt'), `NOTICE ${token}`));
    assert.equal(fs.readFileSync(path.join(printed.out, 'psql.txt'), 'utf8'), 'NOTICE (removed)');
    const leaked = save((i) => i.meta.problems.push(`psql said ${token}`));
    assert.equal(leaked.report.includes(token), false);
    assert.equal(fs.readFileSync(path.join(leaked.out, 'results.json'), 'utf8').includes(token), false);
    assert.equal(leaked.problems.some((p) => p.includes('TOKEN WAS FOUND')), false);
  });
});
