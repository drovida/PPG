import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import * as G from '../scripts/pg-gate.ts';
import * as L from '../scripts/pg-lifecycle.ts';
import * as W from '../scripts/pg-watch.ts';

// The proposed database watcher's decisions, and the proposed stop and recovery, without a database. The live runs are in
// scripts/pg-watch-test.ts, pg-optionb-test.ts and pg-failsafe-test.ts.
const RUN = '0123456789abcdef0123456789abcdef';
const DB = 'ppg_test_0123456789abcdef';
const TEXT = 'owner postgres, access postgres=CTc/postgres ppg_app=c/postgres ppg_backup=c/postgres ppg_login=c/postgres ppg_migrator=c/postgres, '
  + 'template f, connections t, limit -1, tablespace pg_default, login trigger f';
const rec = { runId: RUN, database: DB, oid: 20001, version: '20001:900', createdAt: new Date(0).toISOString() };
const server = (content = TEXT, version = '20001:900', mark = `ppg.test_run=${RUN}`): W.Lines =>
  new Map([[`database|${DB}`, [content, version]], [`database settings|${DB}|every account`, [mark, '901']]]);
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const newKey = () => generateKeyPairSync('ed25519', { publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase: 'secret' } });
const [KEY, OTHER] = [newKey(), newKey()];

describe('database watcher', () => {
  it('reports what is new, gone, changed, or changed and put back', () => {
    const base: W.Lines = new Map([['a', ['1', '10']], ['b', ['2', '20']], ['c', ['3', '30']], ['d', ['4', '40']]]);
    assert.deepEqual(W.compare(base, new Map(base)), []);
    const found = W.compare(base, new Map([['a', ['1', '10']], ['b', ['x', '21']], ['c', ['3', '31']], ['e', ['5', '50']]]));
    assert.deepEqual(found.map((f) => f.split(':')[0]), ['b', 'c', 'd', 'e']);
    assert.match(found[1], /written again/);
  });

  it('a quick look remembers what was written until a complete comparison has judged it', () => {
    const judged: W.Prints = new Map([['accounts', '1'], ['pg_trigger in ppg', '2'], ['databases', '3']]);
    const moved: W.Prints = new Map();
    const look = (accounts: string, trigger = '2', databases = '3') => W.moves(judged, new Map([['accounts', accounts], ['pg_trigger in ppg', trigger], ['databases', databases], ['never compared', '9']]), moved);
    assert.deepEqual([look('1'), moved.size], [[], 0]);
    assert.deepEqual([look('5', '6'), [...moved.keys()]], [[], ['accounts', 'pg_trigger in ppg']]);
    judged.set('pg_trigger in ppg', '6'); // compared: from here on this is what counts
    assert.deepEqual([look('7', '6'), [...moved.keys()]], [[], ['accounts']]);
    assert.deepEqual([look('1', '6'), moved.size], [['accounts'], 0], 'as before again, and nobody could say what it was');
    look('1', '6', '4');
    assert.deepEqual([look('1', '6'), moved.size], [[], 0], 'a registered test database may come and go');
  });

  it('accepts only the registered test database, exactly as the harness made it', () => {
    const ok = W.testDatabases(server(), new Map(), [rec], 0);
    assert.deepEqual([ok.found, [...ok.names]], [[], [DB]]);
    for (const [now, open] of [
      [server(), []], // nobody registered it
      [server(), [{ ...rec, oid: 20002 }]], // another database under the same name
      [server(TEXT.replace('postgres=CTc', '=c/postgres postgres=CTc')), [rec]], // everybody may connect
      [server(TEXT.replace('owner postgres', 'owner ppg_app')), [rec]],
      [server(TEXT, '20001:950'), [rec]], // changed and put back
      [server(TEXT, '20001:900', `ppg.test_run=${'f'.repeat(32)}`), [rec]], // another run's mark
      [new Map([...server(), [`database settings|${DB}|ppg_app`, ['row_security=off', '902']]]), [rec]], // a further setting
      [new Map(), [rec]], // registered, but gone
    ] as [W.Lines, typeof rec[]][]) assert.equal(W.testDatabases(now, new Map(), open, 0).found.length, 1);
    // The one PPG uses stands in the baseline and is compared there, so it is neither judged here nor missed.
    assert.deepEqual(W.testDatabases(server(), new Map([[`database|${DB}`, ['x', '1']], [`database settings|${DB}|every account`, ['x', '1']]]), [rec], 0).found, []);
    // A record can't make another name acceptable.
    const renamed: W.Lines = new Map([['database|ppg_copy', [TEXT, '20001:900']], ['database settings|ppg_copy|every account', [`ppg.test_run=${RUN}`, '901']]]);
    assert.equal(W.testDatabases(renamed, new Map(), [{ ...rec, database: 'ppg_copy' }], 0).found.length, 1);
  });

  it('waits at most a minute for an announced test database', () => {
    const announced = { ...rec, oid: null };
    assert.deepEqual([W.testDatabases(server(), new Map(), [announced], 59_000)].map((r) => [r.found.length, r.pending]), [[0, 1]]);
    assert.equal(W.testDatabases(server(), new Map(), [announced], 61_000).found.length, 1);
    assert.equal(W.testDatabases(new Map(), new Map(), [announced], 61_000).found.length, 1);
    // While it is being dropped, PostgreSQL shows it as invalid; afterwards it is gone.
    const leaving = { ...rec, dropping: new Date(0).toISOString() };
    const half = server(TEXT.replace('limit -1', 'limit -2'));
    assert.equal(W.testDatabases(new Map(half), new Map(), [leaving], 59_000).found.length, 0);
    assert.equal(W.testDatabases(new Map(half), new Map(), [leaving], 61_000).found.length, 1);
    assert.equal(W.testDatabases(server(TEXT, '20009:900'), new Map(), [leaving], 59_000).found.length, 1, 'another database under its name');
  });

  it('knows which connections are authorized', () => {
    const s = (account: string | null, db: string | null, more: Partial<W.Session> = {}, window: W.Window | null = null) =>
      W.sessionProblem({ account, db, address: '127.0.0.1', kind: 'client backend', superuser: account === 'postgres', pid: 7, started: new Date(0), ...more }, (d) => d === DB, window);
    for (const ok of [s('ppg_app', 'ppg'), s('ppg_app', DB, { address: '::1' }), s('ppg_login', 'ppg'), s('ppg_login', DB), s('ppg_backup', 'ppg'), s('ppg_watch', 'postgres', { own: true }), s(null, null, { address: null, kind: 'checkpointer' })]) assert.equal(ok, null);
    for (const bad of [s('ppg_app', 'postgres'), s('ppg_login', 'postgres'), s('ppg_login', 'ppg_test_00000000deadbeef'), s('ppg_login', 'ppg', { address: '192.0.2.7' }), s('ppg_login', 'ppg', { kind: 'walsender' }), s('ppg_app', 'ppg_test_00000000deadbeef'), s('ppg_app', 'ppg', { address: '192.0.2.7' }), s('ppg_app', 'ppg', { address: null }), s('ppg_backup', DB),
      s('ppg_watch', 'postgres'), s('ppg_watch', 'postgres', { own: false }), s('ppg_watch', DB, { own: true }), s('ppg_migrator', 'ppg'), s('stranger', 'ppg'), s('constructor', 'ppg'), s('postgres', 'ppg'), s('postgres', 'ppg', { address: '192.0.2.7' }), s('postgres', 'ppg', { kind: 'walsender' }),
      s('postgres', 'ppg', { address: null, kind: 'some extension' })]) assert.match(bad ?? '', /^session\|/);
    // The one test database PPG uses (--inside): the watcher's own connections may be there, nobody else's of ppg_watch.
    const own = (o: boolean) => W.sessionProblem({ account: 'ppg_watch', db: DB, address: '127.0.0.1', kind: 'client backend', superuser: false, own: o, pid: 7, started: new Date(0) }, (d) => d === DB, null, ['postgres', DB]);
    assert.deepEqual([own(true), /^session\|/.test(own(false) ?? '')], [null, true]);
    // By attribute, not by name. What can't be determined counts as a superuser, even for PPG's own account.
    assert.match(s('ppg_app', 'ppg', { superuser: true }) ?? '', /a superuser connection/);
    for (const superuser of [null, undefined]) assert.match(s('ppg_app', 'ppg', { superuser }) ?? '', /can't be determined/);
    // A maintenance window tells the expected connections from the others. It never makes one harmless.
    const badge = sha('badge');
    const w = { id: 'MW-1', badge };
    for (const expected of [s('postgres', 'ppg', { badge }, w), s('ppg_migrator', 'ppg', { badge }, w)]) assert.match(expected ?? '', /^maintenance\|/);
    for (const bad of [s('postgres', 'ppg', {}, w), s('postgres', 'ppg', { badge: sha('x') }, w), s('postgres', 'ppg', { badge }), s('postgres', 'ppg', { badge, address: '192.0.2.7' }, w),
      s('postgres', 'ppg', { badge, kind: 'walsender' }, w), s('stranger', 'ppg', { badge }, w), s('postgres', 'ppg', { badge, superuser: null }, w)]) assert.match(bad ?? '', /^session\|/);
  });

  it('notices a pause in looking and a changed clock', () => {
    assert.equal(W.gapProblem(400), null);
    assert.match(W.gapProblem(3500) ?? '', /nobody looked/);
    assert.equal(W.clockProblem(60_000, 60_200), null);
    for (const wall of [0, 7_200_000]) assert.match(W.clockProblem(wall, 60_000) ?? '', /clock/);
  });

  it('believes only what the approver signed, and a window only while it is open', () => {
    const body = { use: 'window', id: 'MW-1', badge: sha('badge'), from: new Date(1000).toISOString(), until: new Date(2000).toISOString() };
    const signed = W.sign(body, KEY.privateKey, 'secret');
    assert.deepEqual(W.openWindow(signed, KEY.publicKey, 1000), { id: 'MW-1', badge: body.badge });
    for (const [file, approver, now] of [[signed, KEY.publicKey, 999], [signed, KEY.publicKey, 2000], [signed, OTHER.publicKey, 1500], [signed, undefined, 1500], [null, KEY.publicKey, 1500],
      [signed.replace('MW-1', 'MW-2'), KEY.publicKey, 1500], [W.sign({ ...body, use: 'approval' }, KEY.privateKey, 'secret'), KEY.publicKey, 1500],
      [W.sign({ ...body, until: 'never' }, KEY.privateKey, 'secret'), KEY.publicKey, 1500]] as const) assert.equal(W.openWindow(file, approver, now), null);
    assert.throws(() => W.sign(body, KEY.privateKey, 'guess'));
  });

  it('never treats a hidden setting it could not read as checked', () => {
    const data = 'C:\\x\\data';
    const good: W.Lines = new Map(Object.entries(W.HIDDEN).map(([n, v]) => [`setting|${n}`, [typeof v === 'string' ? v : v(data), '']]));
    assert.equal(good.size, 24);
    assert.deepEqual(W.hiddenProblems(good, data), []);
    assert.equal(W.hiddenProblems(new Map(), data).length, 24);
    assert.equal(W.hiddenProblems(new Map([...good, ['setting|hba_file', ['C:/other/pg_hba.conf', '']]]), data).length, 1);
    assert.deepEqual(W.hiddenProblems(new Map([...good, ['setting|data_directory', [join('c:/X', 'DATA'), '']]]), data), [], 'Windows paths ignore case');
  });

  it('notices a changed or shortened log, but not a line that was added', () => {
    const before = { size: 5, sha: sha('first') };
    assert.equal(W.logProblem(before, Buffer.from('first second')), null);
    assert.match(W.logProblem(before, Buffer.from('fXrst second')) ?? '', /changed/);
    assert.match(W.logProblem(before, Buffer.from('firs')) ?? '', /shorter/);
  });

  it('notices a changed, removed or missing line in its own record', () => {
    const lines: string[] = [];
    for (let n = 1; n <= 4; n++) lines.push(JSON.stringify({ n, prev: lines.length ? sha(lines.at(-1)!) : '', clear: true }));
    const head = sha(lines[3]);
    assert.equal(W.recordProblem(lines.join('\n') + '\n', head), null);
    assert.notEqual(W.recordProblem(lines.with(1, lines[1].replace('true', 'false')).join('\n'), head), null);
    assert.notEqual(W.recordProblem(lines.toSpliced(1, 1).join('\n'), head), null);
    assert.notEqual(W.recordProblem(lines.slice(0, 3).join('\n'), head), null);
    assert.equal(W.recordProblem(lines.slice(0, 3).join('\n')), null, 'a missing end shows only with the last SHA-256, so it belongs outside this PC too');
    assert.notEqual(W.recordProblem('{'), null);
  });

  it('gives clearance only for a current, clean answer', () => {
    const at = (look: number, clear: unknown = true, glance = 1900) => JSON.stringify({ at: new Date(look).toISOString(), glance: new Date(glance).toISOString(), clear });
    assert.equal(W.clearanceProblem(at(1000), 2000, 5000), null);
    assert.equal(W.clearanceProblem(at(1000, true, 2001), 2000, 5000), null, 'the clocks of two programs differ by a millisecond');
    for (const s of [null, '', '{', '{}', 'null', at(1000, false), at(1000, 'true'), at(-9000), at(9000), at(2100), at(1000, true, -9000), at(1000, true, 9000), at(1000, true, 2100), JSON.stringify({ at: new Date(1000), clear: true })]) {
      assert.notEqual(W.clearanceProblem(s, 2000, 5000), null, String(s));
    }
  });

  it('starts PPG again only after an approval signed for this very stop', () => {
    const watch = mkdtempSync(join(tmpdir(), 'ppg-gate-'));
    const p: G.Place = { service: join(watch, 'service.jsonl'), watch, approver: KEY.publicKey };
    const log: string[] = [];
    /** What the watcher would write: a line in its record, and its status. */
    const watcher = (findings: string[] = [], who = 'w1') => {
      log.push(JSON.stringify({ n: log.length + 1, prev: log.length ? sha(log.at(-1)!) : '', findings, maintenance: [] }));
      writeFileSync(join(watch, 'record.jsonl'), `${log.join('\n')}\n`);
      writeFileSync(join(watch, 'status.json'), JSON.stringify({ at: new Date(), glance: new Date(), clear: !findings.length, watcher: who, baseline: 'b', head: sha(log.at(-1)!) }));
    };
    let n = 0;
    const approve = (kind: string, change = {}) => G.approve(p, W.sign({ use: 'approval', kind, answers: G.serviceRecord(p).end, baseline: 'b', head: sha(log.at(-1)!),
      reference: `REC-2026-12-25-${++n}`, decision: 'x', ...change }, KEY.privateKey, 'secret'));
    const close = () => { // what PPG writes at an orderly end
      const r = G.serviceRecord(p);
      appendFileSync(p.service, `${JSON.stringify({ n: r.all.length + 1, prev: r.end, kind: 'closed', watcher: 'w1', baseline: 'b', head: sha(log.at(-1)!) })}\n`);
    };
    watcher();
    assert.match(G.startUp(p) ?? '', /first start needs an approval/);
    assert.match(approve('recovery') ?? '', /doesn't fit/);
    assert.deepEqual([approve('first'), G.startUp(p)], [null, null]);
    const own = G.serviceRecord(p).end;
    const running = () => G.runningProblem(p, own, readFileSync(join(watch, 'status.json'), 'utf8'));
    assert.equal(running(), null);
    assert.match(G.runningProblem(p, own, null) ?? '', /no valid answer/);
    assert.match(G.runningProblem(p, 'x', readFileSync(join(watch, 'status.json'), 'utf8')) ?? '', /isn't PPG's own/);
    watcher(['session|a superuser connection']);
    assert.match(running() ?? '', /open findings/);
    watcher(); // satisfied again, but its record has grown
    assert.match(running() ?? '', /was added/);
    assert.match(G.startUp(p) ?? '', /no orderly end/);
    const lines = readFileSync(p.service, 'utf8');
    for (let i = 0; i < 3; i++) assert.match(G.startUp(p) ?? '', /no approval answers that stop/);
    for (const [kind, change] of [['window'], ['first'], ['recovery', { answers: 'x' }], ['recovery', { baseline: 'x' }], ['recovery', { head: 'x' }], ['recovery', { decision: '' }],
      ['recovery', { reference: 'REC-2026-12-25-2' }]] as const) assert.notEqual(approve(kind, change), null, `${kind} ${JSON.stringify(change)}`); // 2: the reference of the first start
    assert.equal(readFileSync(p.service, 'utf8'), lines, 'a refused start or approval changes nothing');
    assert.deepEqual([approve('recovery'), G.startUp(p)], [null, null]);
    // An orderly end: an ordinary restart needs no approval, planned maintenance one of its own, anything else a recovery.
    close();
    assert.equal(G.startUp(p), null);
    close();
    watcher(['in postgres|pg_shdescription: is x']);
    watcher();
    assert.match(G.startUp(p) ?? '', /was added/);
    assert.deepEqual([G.serviceRecord(p).last?.kind, approve('window'), G.startUp(p)], ['closed', null, null]);
    close();
    watcher(['session|a superuser connection']);
    watcher();
    assert.match(approve('window') ?? '', /more than planned maintenance/);
    assert.notEqual(G.startUp(p), null);
    assert.equal(G.serviceRecord(p).last?.kind, 'stopped');
    assert.deepEqual([approve('recovery'), G.startUp(p)], [null, null]);
    close();
    watcher([], 'w2');
    assert.match(approve('window') ?? '', /started again/);
    // A damaged record is never repaired by going on.
    writeFileSync(p.service, readFileSync(p.service, 'utf8').replace('"kind":"stopped"', '"kind":"closed"'));
    assert.match(G.startUp(p) ?? '', /damaged/);
    assert.match(approve('recovery') ?? '', /damaged/);
  });

  it('believes only an answer to its own question, from the right watcher, within a second', async () => {
    const watch = mkdtempSync(join(tmpdir(), 'ppg-line-'));
    const name = (k: { publicKey: string }) => k.publicKey.split('\n').slice(1, -2).join('');
    let earlier = '';
    let answer: (question: string) => string | null = () => null;
    let cut = 0;
    const server = createServer((s) => s.on('error', () => {}).on('data', (d) => { for (const q of String(d).trim().split('\n')) { const a = answer(q); if (a === 'CUT') s.destroy(); else if (a) s.write(`${a}\n`); } }));
    await new Promise<void>((done) => server.listen(W.pipeOf(watch), done));
    const line = G.lineTo({ service: '', watch, approver: '' }, name(KEY), () => { cut++; });
    const signed = (question: string, key = KEY) => W.sign({ question, clear: true }, key.privateKey, 'secret');
    answer = (q) => (earlier = signed(q));
    assert.equal(JSON.parse(await line.ask() ?? '{}').clear, true);
    const wrong: [string, (q: string) => string | null][] = [['no answer', () => null], ['an earlier answer', () => earlier], ['another key', (q) => signed(q, OTHER)], ['changed', (q) => signed(q).replace('true', 'null')],
      ['not signed', (q) => JSON.stringify({ question: q, clear: true })], ['half', (q) => signed(q).slice(0, 40)]];
    let i = 0;
    answer = (q) => wrong[i++][1](q); // asked together, so that all of them take one second
    assert.deepEqual((await Promise.all(wrong.map(() => line.ask()))).map((a, n) => [wrong[n][0], a]), wrong.map(([what]) => [what, null]));
    answer = () => 'CUT';
    assert.deepEqual([await line.ask(), cut], [null, 1]);
    server.close();
    await new Promise<void>((done) => { G.lineTo({ service: '', watch, approver: '' }, name(KEY), done); }); // nobody there at all
  });

  it("looks at the watcher's account itself and doesn't take the watcher's word for it", () => {
    const watch = mkdtempSync(join(tmpdir(), 'ppg-look-'));
    const p: G.Place = { service: '', watch, approver: '' };
    const file = (lines: object) => { const text = JSON.stringify({ lines }); writeFileSync(join(watch, `baseline-${sha(text)}.json`), text); return sha(text); };
    const lines = { 'role|ppg_watch': ['login t', '700'], 'role settings|ppg_watch': ['search_path=x', '701'], 'database settings|ppg|ppg_watch': ['search_path=x', '702'], 'role|ppg_app': ['login t', '1'], 'role settings|ppg_app': ['a=b', '2'] };
    const good = file(lines);
    const approved = G.approvedAccount(p, good)!;
    assert.deepEqual([...approved], [['role|ppg_watch', '700'], ['role settings|ppg_watch', 'search_path=x 701'], ['database settings|ppg|ppg_watch', 'search_path=x 702']]);
    const seen = (change: Record<string, string | null | undefined> = {}) => Object.entries({ ...Object.fromEntries(approved), connections: '11 12', ...change }).filter(([, v]) => v !== undefined) as [string, string | null][];
    const says = (connections?: unknown) => JSON.stringify({ clear: true, connections });
    assert.equal(G.accountProblem(approved, seen(), says([12, 11])), null);
    assert.match(G.accountProblem(approved, null, says([11, 12])) ?? '', /own look .* failed/);
    for (const change of [{ 'role|ppg_watch': '703' }, { 'role|ppg_watch': null }, { 'role settings|ppg_watch': 'search_path=x 704' }, { 'role settings|ppg_watch': undefined }, { 'database settings|template0|ppg_watch': 'a=b 705' }]) {
      assert.match(G.accountProblem(approved, seen(change), says([11, 12])) ?? '', /isn't as approved/, JSON.stringify(change));
    }
    for (const [connections, named] of [['11 12 13', [11, 12]], ['11', [11, 12]], [null, [11]], [null, []], ['11 12', []], ['11 12', undefined], ['11 12', '11 12']] as const) {
      assert.match(G.accountProblem(approved, seen({ connections }), says(named)) ?? '', /aren't those the watcher named/, String(connections));
    }
    assert.match(G.accountProblem(approved, seen(), null) ?? '', /aren't those/);
    // Without the approved state there is nothing to compare with, so PPG can't serve.
    writeFileSync(join(watch, `baseline-${good}.json`), '{}');
    assert.deepEqual([G.approvedAccount(p, good), G.approvedAccount(p, sha('x')), G.approvedAccount(p, file({ 'role|ppg_app': ['login t', '1'] }))], [null, null, null]);
  });

  it("turns PPG's ticket into the number of a lock as PostgreSQL does in save_guard.sql", () => {
    const rest = 'a'.repeat(48);
    assert.deepEqual(['0000000000000001', '7fffffffffffffff', '8000000000000000', 'ffffffffffffffff'].map((x) => W.ticketLock(x + rest)), ['1', '9223372036854775807', '-9223372036854775808', '-1']);
  });

  it('sees whether the connection rules leave a door for a superuser', () => {
    const rules = ['# a comment', 'host     replication   all   all   reject', 'local    replication   all   reject', 'host     ppg,/^ppg_test_[0-9a-f]+$   ppg_app   127.0.0.1/32   scram-sha-256', 'host     ppg   ppg_backup   ::1/128   scram-sha-256', 'host     ppg   ppg_login   ::1/128   scram-sha-256',
      'host     all   ppg_app,ppg_migrator,ppg_backup   all   reject', 'host     all   postgres   127.0.0.1/32   scram-sha-256', 'host     all   postgres   ::1/128   scram-sha-256', 'host     all   all   all   reject', 'local    all   all   reject'];
    const shut = rules.toSpliced(7, 2);
    assert.deepEqual(G.closedRules(rules.join('\n')).split('\n'), shut);
    assert.equal(W.doorProblem(shut.join('\r\n')), null);
    assert.match(W.doorProblem(rules.join('\n')) ?? '', /^door\|/);
    for (const line of ['host all postgres 127.0.0.1/32 scram-sha-256', 'host all all 127.0.0.1/32 trust', 'host ppg ppg_app,postgres 127.0.0.1/32 trust', 'host ppg +ppg_app 127.0.0.1/32 trust', 'host ppg /^p 127.0.0.1/32 trust', 'hostssl all postgres all cert',
      'local all postgres trust', 'host ppg "postgres" all trust', 'host ppg @names all trust', 'include other.conf', 'include_dir rules', 'include_if_exists x', 'host all all all \\', 'host replication postgres all trust', 'HOST all postgres all trust', 'nonsense', 'host ppg']) {
      assert.match(W.doorProblem([line, ...shut].join('\n')) ?? '', /^door\|/, line);
    }
  });

  it('leaves the development instance alone', async () => {
    // The harness's own lock: a database is changed on purpose only on a disposable instance, even if the caller's profile says yes.
    const statements: string[] = [];
    const client = { query: async (text: string) => { statements.push(text); return { rows: [{ purpose: 'development', disposable: '', port: 55432, serverPort: 55432 }] }; } };
    await assert.rejects(L.disposableChange(client as never, async () => null, 'drop', 'ppg'), L.Refused);
    assert.equal(statements.length, 1, 'it only asked which instance this is');
  });
});
