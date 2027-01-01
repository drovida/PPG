// How PPG stops (src/stop.ts): the service record, the questions and the answers, without PostgreSQL. A made-up watcher answers here and
// PPG's own look is made up too, so these tests show nothing about the real ones: scripts/pg-stop-test.ts does that. Synthetic data only.
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer, type Socket } from 'node:net';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { after, beforeEach, describe, it } from 'node:test';
import type { TestContext } from 'node:test';
import { approve } from '../scripts/pg-gate.ts';
import { sign } from '../scripts/pg-watch.ts';
import { createApp, createStoppedApp } from '../src/app.ts';
import { publicDir } from '../src/config.ts';
import { SaveUnclear, ServiceStopped } from '../src/errors.ts';
import { unidentifiedLogouts } from '../src/failure-record.ts';
import type { PostgresData } from '../src/organization-data-pg.ts';
import type { Postgres } from '../src/postgres.ts';
import { notSignedOut, postgresAccounts } from '../src/sign-in-pg.ts';
import { type Check, openStop, pipeOf, type Place, type Seen, serviceRecord } from '../src/stop.ts';
import { removeTempDir } from './helpers.ts';

const sha = (x: string) => createHash('sha256').update(x).digest('hex');
const dir = mkdtempSync(join(tmpdir(), 'ppg-stop-'));
const open: (() => unknown)[] = [];
after(async () => { for (const f of open) await f(); await removeTempDir(dir); });
const quiet = (c: TestContext) => c.mock.method(console, 'error', () => {});
const OWNER = generateKeyPairSync('ed25519');
const APPROVED = { 'role|ppg_watch': ['login t', '71'], 'role settings|ppg_watch': ['search_path=x', '72'], 'rights|ppg_watch': ['1:2:3', '73'] };
const LOG = '20 201';

/** A folder with a watcher that is clear, a baseline and an approved first start. */
let n = 0;
async function place() {
  const root = join(dir, String(++n));
  const watch = join(root, 'watch');
  mkdirSync(watch, { recursive: true });
  const text = JSON.stringify({ lines: APPROVED });
  writeFileSync(join(watch, `baseline-${sha(text)}.json`), text);
  const line = JSON.stringify({ n: 1, prev: '', findings: [], maintenance: [] });
  writeFileSync(join(watch, 'record.jsonl'), `${line}\n`);
  const key = generateKeyPairSync('ed25519');
  const watcher = { clear: true, silent: false, connections: [11, 12], asked: 0 };
  const state = () => { const at = new Date().toISOString(); return { at, glance: at, watcher: key.publicKey.export({ type: 'spki', format: 'der' }).toString('base64'), baseline: sha(text), head: sha(line), clear: watcher.clear, connections: watcher.connections }; };
  const sockets = new Set<Socket>();
  const server = createServer((s) => {
    sockets.add(s);
    s.on('error', () => {}).on('data', (d) => { for (const question of String(d).split('\n').filter(Boolean)) { watcher.asked++; if (!watcher.silent) s.write(`${sign({ question, ...state() }, key.privateKey)}\n`); } });
  });
  await new Promise<void>((done) => server.listen(pipeOf(watch), done));
  const cut = () => { for (const s of sockets) s.destroy(); };
  open.push(() => { cut(); server.close(); });
  const p: Place = { service: join(root, 'service.jsonl'), watch, approver: OWNER.publicKey.export({ type: 'spki', format: 'pem' }) as string };
  const seen = { log: LOG, connections: '11 12', 'role|ppg_watch': '71', 'role settings|ppg_watch': 'search_path=x 72', 'rights|ppg_watch': '1:2:3 73' } as Record<string, string | null>;
  const eye = { fails: '' as string, looks: 0, ends: 0, lost: () => {} };
  const status = () => writeFileSync(join(watch, 'status.json'), JSON.stringify(state()));
  const start = async (): Promise<Check> => {
    status();
    const check = await openStop(p, async (lost) => { eye.lost = lost; return { look: async (): Promise<Seen> => { eye.looks++; return eye.fails || Object.entries(seen); }, end: () => { eye.ends++; } }; });
    open.push(() => check.close());
    return check;
  };
  const first = (change = {}) => { status(); return approve(p, sign({ use: 'approval', kind: 'first', answers: serviceRecord(p).end, baseline: sha(text), head: sha(line), log: LOG, reference: 'REC-2026-12-31-1', decision: 'made up', ...change }, OWNER.privateKey)); };
  return { p, watcher, seen, eye, start, first, cut, kinds: () => serviceRecord(p).all.map((l) => l.kind), text: () => readFileSync(p.service, 'utf8') };
}
type Test = Awaited<ReturnType<typeof place>>;
const refuses = async (t: Test) => { const c = await t.start(); assert.equal(c.stopped(), true); await assert.rejects(c.ask(), ServiceStopped); return c; };

describe('whether PPG may start', () => {
  let t: Test;
  beforeEach(async () => { t = await place(); });

  it('serves with an approved first start, and again after an orderly end, but not after a crash', async (c) => {
    quiet(c);
    assert.equal(t.first(), null);
    for (let i = 0; i < 2; i++) {
      const check = await t.start();
      assert.equal(check.stopped(), false);
      await check.ask();
      await check.close();
    }
    assert.deepEqual(t.kinds(), ['approved', 'started', 'closed', 'started', 'closed']);
    const crashed = await t.start(); // and now nothing ends it in an orderly way
    const text = t.text();
    for (let i = 0; i < 10; i++) await refuses(t);
    assert.deepEqual([t.kinds().at(-1), serviceRecord(t.p).last?.reasons], ['stopped', ['no orderly end']]);
    assert.equal(t.text().slice(0, text.length), text);
    assert.equal(t.kinds().length, 7, 'ten starts add one line');
    await assert.rejects(crashed.ask(), ServiceStopped); // here it still runs, and sees that the last line isn't its own any more
  });

  it('T22.11: refuses without a record and with an empty, cut, changed, foreign or unreadable one, and adds nothing', async (c) => {
    quiet(c);
    await refuses(t);
    assert.equal(existsSync(t.p.service), false);
    t.first();
    await (await t.start()).close();
    const good = t.text();
    const lines = good.split('\n');
    for (const bad of ['', good.slice(0, -5), good.trimEnd(), good.replace('"kind":"started"', '"kind":"closed"'), lines.slice(1).join('\n'), `${good}{}\n`, 'null\n', good.replace(/"at":"2/, '"at":"1')]) {
      writeFileSync(t.p.service, bad);
      await refuses(t);
      assert.equal(t.text(), bad);
    }
    rmSync(t.p.service);
    mkdirSync(t.p.service); // it can't be read
    await refuses(t);
    assert.equal(t.eye.looks > 0, true);
  });

  it('T22.19: refuses when the last line comes from the future', async (c) => {
    quiet(c);
    t.first();
    await (await t.start()).close();
    const { all, end } = serviceRecord(t.p);
    const text = `${JSON.stringify({ ...all.at(-1), n: 4, prev: end, at: new Date(Date.now() + 60_000).toISOString() })}\n`;
    appendFileSync(t.p.service, text);
    const before = t.text();
    await refuses(t);
    assert.equal(t.text(), before);
  });

  it('T22.10: never serves when "started" cannot be written', async (c) => {
    quiet(c);
    t.first();
    chmodSync(t.p.service, 0o444);
    await refuses(t);
    chmodSync(t.p.service, 0o666);
    assert.deepEqual([t.kinds(), t.eye.looks, t.watcher.asked], [['approved'], 0, 0]);
  });

  it('accepts no other approval: for something else, without the number of the last structure change, or written by hand', async (c) => {
    quiet(c);
    t.first({ log: undefined });
    await refuses(t);
    assert.deepEqual(t.kinds(), ['approved']);
    // A genuine approval in a line that names another state.
    rmSync(t.p.service);
    t.first();
    const line = JSON.parse(t.text());
    for (const change of [{ log: '20 202' }, { approval: '{}' }, { kind: 'closed' }]) {
      writeFileSync(t.p.service, `${JSON.stringify({ ...line, ...change })}\n`);
      await refuses(t);
      assert.equal(serviceRecord(t.p).all.length, 1);
    }
    // After a stop, not even a signed recovery approval: the way back is M3 part 2.
    rmSync(t.p.service);
    t.first();
    (await t.start()).stop('a test');
    assert.equal(t.first({ kind: 'recovery', reference: 'REC-2026-12-31-2' }), null);
    await refuses(t);
    assert.equal(t.kinds().at(-1), 'approved');
  });
});

describe('when PPG stops', () => {
  const CASES: [name: string, change: (t: Test) => void, reason: RegExp, written?: boolean][] = [
    ['the watcher is not clear', (t) => { t.watcher.clear = false; }, /open findings/],
    ['the watcher says nothing', (t) => { t.watcher.silent = true; }, /no valid answer/],
    ['the line to the watcher is cut', (t) => t.cut(), /line to the watcher is cut/],
    ['the account ppg_watch was written again, and the watcher is clear', (t) => { t.seen['role|ppg_watch'] = '74'; }, /seen by PPG itself: role\|ppg_watch/],
    ['ppg_watch lost or got a right, and the watcher is clear', (t) => { t.seen['rights|ppg_watch'] = '1:2:3 1:2:4 73 74'; }, /seen by PPG itself: rights\|ppg_watch/],
    ['there is a new number in the log of structure changes, and the watcher is clear', (t) => { t.seen.log = '21 202'; }, /structure of the database was changed/],
    ['somebody else is connected as ppg_watch, and the watcher is clear', (t) => { t.seen.connections = '11 12 13'; }, /connections of ppg_watch/],
    ['the same, and from now on the watcher names that connection as its own', (t) => { t.watcher.connections = [11, 12, 13]; t.seen.connections = '11 12 13'; }, /connections of ppg_watch/],
    ["PPG's own look fails", (t) => { t.eye.fails = 'not_permitted'; }, /own look .* failed \(not_permitted\)/],
    ["the database can't be reached: the record doesn't call that a difference", (t) => { t.eye.fails = 'connection_lost'; }, /no difference was seen/],
    ["the connection of PPG's own look ends", (t) => t.eye.lost(), /no difference was seen/],
    ['its record is changed', (t) => writeFileSync(t.p.service, t.text().replace('"kind":"started"', '"kind":"closed"')), /isn't PPG's own/, false],
    ['its record is gone: none is made', (t) => rmSync(t.p.service), /isn't PPG's own/, false],
  ];
  for (const [name, change, reason, written = true] of CASES) {
    it(name, async (c) => {
      const said = quiet(c);
      const t = await place();
      t.first();
      const check = await t.start();
      let ended = 0;
      check.onStop(() => ended++);
      await check.ask();
      change(t);
      await assert.rejects(check.ask(), ServiceStopped);
      assert.deepEqual([check.stopped(), ended, t.eye.ends], [true, 1, 1]);
      assert.match(String(said.mock.calls[0].arguments[0]), reason);
      if (written) {
        assert.equal(t.kinds().at(-1), 'stopped');
        assert.match(serviceRecord(t.p).last!.reasons!.join(), reason);
        assert.equal('saves' in serviceRecord(t.p).last!, false, 'no save was on its way');
      } else assert.match(String(said.mock.calls[1].arguments[0]), /couldn't be written/);
      const text = existsSync(t.p.service) ? t.text() : null;
      // Everything is as approved again. PPG stays stopped, an orderly end changes nothing, and no start is possible.
      Object.assign(t.watcher, { clear: true, silent: false });
      Object.assign(t.seen, { log: LOG, connections: '11 12', 'role|ppg_watch': '71', 'rights|ppg_watch': '1:2:3 73' });
      t.eye.fails = '';
      await assert.rejects(check.ask(), ServiceStopped);
      await check.close();
      for (let i = 0; i < 3; i++) await refuses(t);
      assert.equal(existsSync(t.p.service) ? t.text() : null, text);
    });
  }

  it('also when nobody uses it, within a second', async (c) => {
    quiet(c);
    const t = await place();
    t.first();
    const check = await t.start();
    t.seen.log = '21 202';
    for (let i = 0; i < 20 && !check.stopped(); i++) await sleep(50);
    assert.equal(check.stopped(), true);
  });

  it('T22.2: a stop that cannot be written stays a stop, is reported, and is no orderly end', async (c) => {
    const said = quiet(c);
    const t = await place();
    t.first();
    const check = await t.start();
    chmodSync(t.p.service, 0o444);
    check.stop('a test');
    await check.close();
    assert.match(String(said.mock.calls[1].arguments[0]), /SECURITY: the stop couldn't be written .* tries again/);
    chmodSync(t.p.service, 0o666);
    assert.deepEqual(t.kinds(), ['approved', 'started']);
    await refuses(t); // the next start finds no orderly end
    assert.equal(t.kinds().at(-1), 'stopped');
  });

  it('T22.29: PPG stops by itself when the exception for this PC ends, and does not start after that (PO-R4-19)', async (c) => {
    const said = quiet(c);
    const end = Date.UTC(2027, 2, 31);
    c.mock.timers.enable({ apis: ['Date'], now: end - 1000 });
    const t = await place();
    t.first();
    const check = await t.start();
    await check.ask();
    c.mock.timers.setTime(end);
    await assert.rejects(check.ask(), ServiceStopped);
    assert.deepEqual([t.kinds().at(-1), serviceRecord(t.p).last!.reasons!.length], ['stopped', 1]);
    assert.match(serviceRecord(t.p).last!.reasons![0], /exception .* has ended/);
    // After an orderly end too, and then nothing is written.
    const other = await place();
    c.mock.timers.setTime(end - 1000);
    other.first();
    await (await other.start()).close();
    const text = other.text();
    c.mock.timers.setTime(end);
    await refuses(other);
    assert.match(String(said.mock.calls.at(-1)!.arguments[0]), /^PPG did not start: the exception/);
    assert.equal(other.text(), text);
  });

  it('a stop names the saves whose user may have got no answer; the record holds the ticket only as a fingerprint', async (c) => {
    quiet(c);
    const now = performance.now.bind(performance);
    let later = 0;
    c.mock.method(performance, 'now', () => now() + later);
    const t = await place();
    t.first();
    const check = await t.start();
    check.saving('100')(); // over, and answered long ago
    later = 2_500;
    check.saving('101')(); // over just now: perhaps not answered yet
    const over = check.saving('102'); // still on its way
    check.stop('a test');
    over();
    const { all, last } = serviceRecord(t.p);
    assert.deepEqual(last!.saves, ['101', '102']);
    assert.equal(all.at(-2)!.line, sha(check.ticket));
    assert.equal(t.text().includes(check.ticket), false);
  });

  it('a question is answered by a look that began after it', async () => {
    const t = await place();
    t.first();
    const check = await t.start();
    const looks = t.eye.looks;
    await Promise.all([check.ask(), check.ask(), check.ask()]);
    assert.ok(t.eye.looks > looks);
    await check.close();
  });
});

describe('what a stopped PPG answers', () => {
  const TOKEN = 'made-up-token'.padEnd(43, 'x');
  const USER = '00000000-0000-4000-8000-000000000001';
  const lines = (file: string) => readFileSync(file, 'utf8').trimEnd().split('\n').map((l) => { const { at: _a, previous: _p, incident: _i, from: _f, to: _t, ...rest } = JSON.parse(l); return rest; });
  let files = 0;
  const newFile = () => join(dir, `record-${++files}.jsonl`);
  async function serve(handler: ReturnType<typeof createApp>) {
    const server = createHttpServer(handler).listen(0, '127.0.0.1');
    await new Promise((done) => server.once('listening', done));
    open.push(() => { server.closeAllConnections(); server.close(); });
    return async (method: string, path: string, token = TOKEN) => {
      const r = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`, { method, headers: { authorization: `Bearer ${token}` } });
      return { status: r.status, error: ((await r.json().catch(() => null)) as { error?: { code: string; message: string } } | null)?.error };
    };
  }
  const EVERY = [['GET', '/'], ['GET', '/app.js'], ['GET', '/none'], ['GET', '//x:y/'], ['GET', '/api/me'], ['POST', '/api/login'], ['GET', '/api/organizations'], ['PATCH', '/api/x']];
  const counted = [{ event: 'logout_unidentified', session: 'not_ended', cause: 'service_stopped' }, { event: 'logout_unidentified_total', causes: { service_stopped: 1 } }];

  it('T14.L12a: "service stopped" to every request; a sign-out is counted, names nobody and was not carried out', async (c) => {
    quiet(c);
    const file = newFile();
    let stopped = false;
    const check = { ask: async () => { if (stopped) throw new ServiceStopped(); }, stopped: () => stopped } as Check;
    const nothing = () => { throw new Error('the database was asked'); };
    const { close, ...accounts } = postgresAccounts({ transaction: nothing } as unknown as Postgres, { transaction: nothing } as unknown as Postgres, file);
    const early = unidentifiedLogouts(newFile());
    const running = await serve(createApp({ check, accounts, request: nothing } as unknown as PostgresData, { publicDir, failureRecord: file }));
    const refused = await serve(createStoppedApp(() => { early.add('service_stopped'); return notSignedOut(); }));
    assert.equal((await running('GET', '/')).status, 200);
    stopped = true;
    for (const ask of [running, refused]) for (const [method, path] of EVERY) {
      const { status, error } = await ask(method, path);
      assert.deepEqual([status, error], [503, { code: 'service_stopped', message: 'PPG has stopped. Nothing was read or saved.' }], path);
    }
    for (let i = 0; i < 2; i++) {
      const { status, error } = await running('POST', '/api/logout');
      assert.deepEqual([status, error?.code], [503, 'service_stopped']);
      assert.match(error!.message, /^You were not signed out on the server, because PPG has stopped\./);
    }
    assert.equal((await running('POST', '/api/logout', 'not a token')).error?.message, 'PPG has stopped. Nothing was read or saved.');
    await close();
    assert.deepEqual(lines(file), counted);
  });

  it('gives out nothing that was read before the stop, and no error that could tell', async (c) => {
    quiet(c);
    let left = 1; // clean answers: only the question at the beginning gets one
    const check = { ask: async () => { if (left-- <= 0) throw new ServiceStopped(); }, stopped: () => false } as Check;
    for (const work of [async () => [200, { secret: 'secret' }], async () => { throw new Error('secret'); }]) {
      left = 1;
      const ask = await serve(createApp({ check, accounts: { refuseSignOut: notSignedOut }, request: work } as unknown as PostgresData, { publicDir, failureRecord: '' }));
      assert.deepEqual(await ask('GET', '/api/organizations'), { status: 503, error: { code: 'service_stopped', message: 'PPG stopped before it answered. It is not known whether this was saved.' } });
    }
  });

  const person = { id: USER, email: 'bob@example.test', display_name: 'Bob (synthetic)', is_platform_admin: false };
  const refusal = () => Object.assign(new Error('x'), { code: 'P0001', severity: 'ERROR' });
  const L12b: [name: string, asks: boolean, first: () => Error, message: RegExp, line: object][] = [
    ['(a) while PPG asks who it is', false, () => new ServiceStopped(), /^You were not signed out on the server/, counted[0]],
    ['(b) after the first step failed', true, refusal, /^PPG has stopped\. Your session may still be open .* was recorded\.$/, { event: 'logout_unconfirmed', userId: USER, session: 'not_ended', auditEvent: 'missing', failureRow: 'none', cause: 'refused_by_rule', failureRowCause: 'service_stopped' }],
    ['(c) after PPG asked to save the first step', true, () => new SaveUnclear(new ServiceStopped()), /^PPG has stopped\. Your session may still be open/, { event: 'logout_unconfirmed', userId: USER, session: 'unknown', auditEvent: 'unknown', failureRow: 'none', cause: 'service_stopped', failureRowCause: 'service_stopped' }],
  ];
  for (const [name, asks, first, message, line] of L12b) {
    it(`T14.L12b: the stop comes ${name}`, async (c) => {
      quiet(c);
      const file = newFile();
      let calls = 0;
      const app = { transaction: async (_: unknown, work: (q: (sql: string) => Promise<unknown[]>) => Promise<unknown>) => {
        if (calls++) throw new ServiceStopped();
        if (asks) await work(async (sql) => (sql.includes('profile') ? [person] : []));
        throw first();
      } } as unknown as Postgres;
      const login = { transaction: () => { throw new Error('ppg_login was asked'); } } as unknown as Postgres;
      await assert.rejects(postgresAccounts(app, login, file).signOut(TOKEN), (err: Error) => err instanceof ServiceStopped && message.test(err.message));
      assert.deepEqual(lines(file), [line]);
    });
  }
});
