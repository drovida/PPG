import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createSession } from '../../src/auth.ts';
import { appDir } from '../../src/config.ts';
import { checkFailureRecord } from '../../src/failure-record.ts';
import { removeTempDir, RWANDA, startTestServer, testDatabase } from '../helpers.ts';
import type { TestServer } from '../helpers.ts';
import type { Role } from '../pg-test-database.ts';
import { COMMIT, during, startRelay } from './relay.ts';
import type { Relay, Rule } from './relay.ts';

// M2: signing out on PostgreSQL when something fails (T14, T16.2), and the removal of an FCP assignment (T35), against the
// functions of migration 0006.
// The rows are those of the decision table in the sign-in design (SD4.3). test/sign-in-pg.test.ts tries every combination on a stand-in.

const hashOf = (token: string) => createHash('sha256').update(token).digest('hex');
const linesOf = (file: string): any[] => {
  const { events, problems } = checkFailureRecord(file);
  assert.deepEqual(problems, []);
  return events ? readFileSync(file, 'utf8').trimEnd().split('\n').map((l) => JSON.parse(l)) : [];
};
const tableTools = (t: TestServer) => {
  const count = (table: string, where = 'true') => (t.db.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${where}`).get() as { n: number }).n;
  let n = 0;
  return {
    count,
    open: (token: string) => count('sessions', `token_hash = '${hashOf(token)}'`) === 1,
    /** No event may ever lack its person, except a failed sign-in and a new account. */
    nobody: () => count('audit_events', "actor_user_id IS NULL AND action NOT IN ('auth.login.failed', 'user.created')"),
    /** The database refuses this until the returned function is called. Several can be active. */
    refuse(what: string): () => void {
      const name = `test_refuse_${++n}`;
      const [table, event, action] = what.split(' ');
      t.db.exec(`CREATE FUNCTION public.${name}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'typed-by-caller'; END $$;
        CREATE TRIGGER ${name} BEFORE ${event} ON ${table} FOR EACH ROW ${action ? `WHEN (NEW.action = '${action}')` : ''} EXECUTE FUNCTION public.${name}()`);
      return () => t.db.exec(`DROP TRIGGER ${name} ON ${table}; DROP FUNCTION public.${name}()`);
    },
  };
};
/** Calls functions as this account in one transaction. */
function call(role: Role, sql: string, { token = '', org = '', isolation = 'READ COMMITTED' } = {}) {
  const db = testDatabase(role);
  try {
    db.exec(`BEGIN ISOLATION LEVEL ${isolation}`);
    db.exec(`SELECT set_config('ppg.session_token', '${token}', true), set_config('ppg.org_id', '${org}', true)`);
    const row = db.prepare(sql).get();
    db.exec('COMMIT');
    return row;
  } finally {
    db.close();
  }
}

const EVENT = 'audit_events INSERT auth.logout';
const FAILURE = 'audit_failures INSERT';
const SESSION = 'sessions DELETE';
const R = 'refused_by_rule', L = 'connection_lost', T = 'timeout';
/** What goes wrong, the result line (session, event, row, both causes), and what the database really holds afterwards. */
type Row = { name: string; refuse?: string[]; lock?: string; rules?: Rule[]; line: [session: string, event: string, row: string, cause: string, second: string | null]; open: boolean; events: number; rows: number };
const ROWS: Row[] = [
  { name: 'L3 (a) a rule refuses the event', refuse: [EVENT], line: ['ended', 'missing', 'row', R, null], open: false, events: 0, rows: 1 },
  { name: 'L3 (b) the audit trail is locked for too long', lock: 'LOCK TABLE audit_events IN EXCLUSIVE MODE', line: ['ended', 'missing', 'row', T, null], open: false, events: 0, rows: 1 },
  { name: 'L3 (c) the connection is cut before the save', rules: [{ at: 'ppg_api.logout()', how: 'unanswered' }], line: ['ended', 'missing', 'row', L, null], open: false, events: 0, rows: 1 },
  { name: 'L4 the failure table refuses as well, and the session still ends', refuse: [EVENT, FAILURE], line: ['ended', 'missing', 'none', R, R], open: false, events: 0, rows: 0 },
  { name: 'L6 the request to save step 1 never arrives', rules: [{ at: COMMIT, how: 'unsent' }], line: ['ended', 'missing', 'row', L, null], open: false, events: 0, rows: 1 },
  { name: 'L7 (a) step 1 is saved, and its answer is cut', rules: [{ at: COMMIT, how: 'unanswered' }], line: ['ended', 'unknown', 'none', L, 'already_ended'], open: false, events: 1, rows: 0 },
  { name: 'L7 (b) the same, and step 2 fails', rules: [{ at: COMMIT, how: 'unanswered' }, { at: 'ppg_api.revoke_session()', how: 'unsent' }], line: ['ended', 'unknown', 'none', L, L], open: false, events: 1, rows: 0 },
  { name: 'L8 step 1 fails, step 2 is saved, and its answer is cut', refuse: [EVENT], rules: [{ at: COMMIT, how: 'unanswered' }], line: ['ended', 'missing', 'unknown', R, L], open: false, events: 0, rows: 1 },
  { name: 'L8 the same after an unclear step 1', rules: [{ at: COMMIT, how: 'unsent' }, { at: COMMIT, how: 'unanswered' }], line: ['ended', 'missing', 'unknown', L, L], open: false, events: 0, rows: 1 },
  { name: 'L9 the request to save step 2 never arrives', refuse: [EVENT], rules: [{ at: COMMIT, how: 'unsent' }], line: ['ended', 'missing', 'none', R, L], open: false, events: 0, rows: 0 },
  { name: 'L10a (a) PostgreSQL disappears after step 1 failed', refuse: [EVENT], rules: [{ at: 'ppg_api.revoke_session()', how: 'unsent', then: 'down' }], line: ['not_ended', 'missing', 'none', R, L], open: true, events: 0, rows: 0 },
  { name: 'L10a (b) the row of the session is locked, so every step takes too long', lock: 'SELECT FROM sessions FOR UPDATE', line: ['not_ended', 'missing', 'none', T, T], open: true, events: 0, rows: 0 },
  { name: 'L10a (c) a rule refuses to end any session', refuse: [SESSION], line: ['not_ended', 'missing', 'none', R, R], open: true, events: 0, rows: 0 },
  { name: 'L10b (a) the answer to step 3 is cut', refuse: [EVENT, FAILURE], rules: [{ at: COMMIT, how: 'unanswered' }], line: ['unknown', 'missing', 'none', R, R], open: false, events: 0, rows: 0 },
  { name: 'L10b (b) step 1 is saved, its answer is cut, and PostgreSQL disappears', rules: [{ at: COMMIT, how: 'unanswered', then: 'down' }], line: ['unknown', 'unknown', 'none', L, L], open: false, events: 1, rows: 0 },
  { name: 'L10b (c) the request to save step 1 never arrives, and PostgreSQL disappears', rules: [{ at: COMMIT, how: 'unsent', then: 'down' }], line: ['unknown', 'unknown', 'none', L, L], open: true, events: 0, rows: 0 },
];

describe('signing out on PostgreSQL when something fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ppg-sign-out-'));
  const file = join(dir, 'record.jsonl');
  const warnings: string[] = [];
  const original = console.error;
  let relay: Relay;
  let t: TestServer;
  let db: ReturnType<typeof tableTools>;
  const logout = (token: string) => t.api('POST', '/api/logout', { token });
  /** Without a clean-up in the background, which a sign-in starts: it must not meet the rules of the relay. */
  const signedIn = () => createSession(t.db, t.users.bob.id, 60 * 60 * 1000);
  const security = () => warnings.filter((w) => w.startsWith('SECURITY:'));
  const events = () => db.count('audit_events', "action = 'auth.logout'");
  const rows = () => db.count('audit_failures');

  before(async () => {
    relay = await startRelay(JSON.parse(process.env.PPG_TEST_PG!).port);
    t = await startTestServer({ port: relay.port, failureRecord: file });
    db = tableTools(t);
    console.error = (...args) => warnings.push(args.join(' '));
  });
  after(async () => {
    console.error = original;
    await t?.close();
    await relay?.close();
    await removeTempDir(dir);
  });

  it('L1 an ordinary sign-out: one event, no line and no warning', async () => {
    const token = await t.login('bob@example.test');
    assert.equal((await logout(token)).status, 204);
    assert.deepEqual([db.open(token), events(), rows(), linesOf(file), warnings], [false, 1, 0, [], []]);
  });

  it('L2 (a) two sign-outs at once, twenty times: exactly one of them is recorded', async () => {
    for (let i = 0; i < 20; i++) {
      const token = await t.login('bob@example.test');
      const n = events();
      const answers = await Promise.all([logout(token), logout(token)]);
      assert.deepEqual([answers.map((r) => r.status).sort(), events() - n, db.open(token)], [[204, 401], 1, false]);
    }
    await t.postgres!.accounts.cleanUp();
    assert.deepEqual([linesOf(file), warnings], [[], []]);
  });

  it('L2 (b) a session that has expired, also while the clean-up removes it: "sign in", and no event without a person', async () => {
    const n = events();
    assert.equal((await logout(createSession(t.db, t.users.bob.id, -1000))).status, 401);
    assert.equal(events(), n);
    for (let i = 0; i < 20; i++) {
      const token = createSession(t.db, t.users.bob.id, i);
      const [r] = await Promise.all([logout(token), t.postgres!.accounts.cleanUp()]);
      assert.ok([204, 401].includes(r.status), String(r.status));
    }
    assert.deepEqual([db.nobody(), linesOf(file), warnings], [0, [], []]);
  });

  it('L2 (c) a wrong isolation level or a missing token is an error, never "no session"', () => {
    const token = signedIn();
    for (const f of ['* FROM ppg_api.current_user_profile()', 'ppg_api.logout()', 'ppg_api.revoke_session()']) {
      assert.throws(() => call('ppg_app', `SELECT ${f}`, { token, isolation: 'REPEATABLE READ' }), { code: '22023' }, f);
      assert.throws(() => call('ppg_app', `SELECT ${f}`), { code: '22023' }, f);
    }
    assert.throws(() => call('ppg_login', 'SELECT ppg_api.end_session()'), { code: '22023' });
    assert.equal(db.open(token), true);
  });

  for (const row of ROWS) {
    it(row.name, async () => {
      const token = signedIn();
      const [e, r, old] = [events(), rows(), linesOf(file)];
      warnings.length = 0;
      const undo = (row.refuse ?? []).map(db.refuse);
      if (row.lock) t.db.exec(`BEGIN; ${row.lock}`);
      const carriedOut = relay.expect(...(row.rules ?? []));
      const answer = await logout(token);
      await carriedOut;
      relay.up();
      if (row.lock) t.db.exec('ROLLBACK');
      for (const f of undo) f();

      const [session, auditEvent, , cause, failureRowCause] = row.line;
      assert.deepEqual([answer.status, answer.json.error.code], [500, session === 'ended' ? 'logout_audit_failed' : 'internal_error']);
      assert.match(answer.json.error.message, session !== 'ended' ? /^Your session may still be open .* The failed sign-out was recorded\.$/ : auditEvent === 'missing' ? /You are signed out, but .* could not be saved/ : /You are signed out, but .*could not confirm/);
      assert.deepEqual({ open: db.open(token), events: events() - e, rows: rows() - r }, { open: row.open, events: row.events, rows: row.rows });

      const added = linesOf(file).slice(old.length);
      const result = added.at(-1);
      assert.deepEqual(added.slice(0, -1).map((l) => [l.event, l.incident]), added.length > 1 ? [['logout_end_attempt', result.incident]] : []);
      assert.deepEqual([result.event, result.userId], [session === 'ended' ? 'logout_audit_failed' : 'logout_unconfirmed', t.users.bob.id]);
      const failureRow = row.line[2] === 'row' ? t.db.prepare('SELECT id FROM audit_failures ORDER BY occurred_at DESC LIMIT 1').get()!.id : row.line[2];
      assert.deepEqual([result.session, result.auditEvent, result.failureRow, result.cause, result.failureRowCause], [session, auditEvent, failureRow, cause, failureRowCause]);
      assert.equal(security().length, 1);
      assert.match(security()[0], /^SECURITY: .*Separate record saved: yes\.$/);
      for (const secret of [token, hashOf(token), 'typed-by-caller', 'bob@']) assert.equal(JSON.stringify([added, warnings, answer.json]).includes(secret), false);

      // L15, L16: the same token again. What was written before stays as it is.
      assert.equal((await logout(token)).status, row.open ? 204 : 401);
      assert.deepEqual([events() - e, linesOf(file).length], [row.events + (row.open ? 1 : 0), old.length + added.length]);
      assert.equal(db.nobody(), 0);
    });
  }

  it('L5 two sign-outs at once whose event fails: the session ends, with one failure row', async () => {
    const token = signedIn();
    const [r, old] = [rows(), linesOf(file).length];
    const undo = db.refuse(EVENT);
    const answers = await Promise.all([logout(token), logout(token)]);
    undo();
    // The second one may also come when the session has ended already. Then it writes nothing.
    const failed = answers.filter((a) => a.status === 500);
    assert.ok(failed.length >= 1 && answers.every((a) => a.status === 401 || a.json.error.code === 'logout_audit_failed'));
    assert.deepEqual([db.open(token), rows() - r, linesOf(file).filter((l, i) => i >= old && l.event === 'logout_audit_failed').length], [false, 1, failed.length]);
  });

  it('L13 the file cannot be written: the same answers, a warning each time, and the last step runs all the same', async () => {
    renameSync(file, `${file}.kept`);
    mkdirSync(file); // a folder in its place
    try {
      for (const name of ['L3 (a)', 'L4', 'L10a (c)', 'L10b (a)']) {
        const row = ROWS.find((x) => x.name.startsWith(`${name} `))!;
        const token = signedIn();
        const [e, r] = [events(), rows()];
        warnings.length = 0;
        const undo = (row.refuse ?? []).map(db.refuse);
        const carriedOut = relay.expect(...(row.rules ?? []));
        const answer = await logout(token);
        await carriedOut;
        for (const f of undo) f();
        const ended = row.line[0] === 'ended';
        assert.deepEqual([answer.status, answer.json.error.code], [500, ended ? 'logout_audit_failed' : 'internal_error'], name);
        assert.match(answer.json.error.message, ended ? /^You are signed out, but .* could not be saved/ : /^Your session may still be open .* was NOT recorded, so please tell your administrator\.$/, name);
        assert.deepEqual({ open: db.open(token), events: events() - e, rows: rows() - r }, { open: row.open, events: row.events, rows: row.rows }, name);
        assert.deepEqual(security().map((w) => /Separate record saved: NO\.$/.test(w)), [true], name);
      }
      const token = signedIn();
      warnings.length = 0;
      relay.down();
      assert.equal((await logout(token)).json.error.code, 'internal_error');
      relay.up();
      assert.deepEqual([db.open(token), security()], [true, ['SECURITY: a logout was not carried out, because the database did not answer. Separate record saved: NO.']]);
    } finally {
      rmdirSync(file);
      renameSync(`${file}.kept`, file);
    }
  });

  // The last test: it ends PPG in an orderly way. Its first line also shows that PPG tries the file again after L13.
  it('L11 PostgreSQL never answers: one line without a person, the number of the others at the end, and the session stays', async () => {
    const token = signedIn();
    const old = linesOf(file).length;
    relay.down();
    for (let i = 0; i < 4; i++) assert.deepEqual((({ status, json }) => [status, json.error.code])(await logout(token)), [500, 'internal_error']);
    relay.up();
    const made = await Promise.all(Array.from({ length: 100 }, (_, i) => logout(String(i).padEnd(43, 'x'))));
    assert.ok(made.every((r) => r.status === 401), 'made-up tokens never lead to a line');
    const added = () => linesOf(file).slice(old).map(({ at: _at, previous: _previous, from: _from, to: _to, ...l }) => l);
    const first = { event: 'logout_unidentified', session: 'not_ended', cause: L };
    assert.deepEqual(added(), [first]);
    assert.equal(db.open(token), true);
    await t.close();
    t.close = async () => {}; // it is closed already
    assert.deepEqual(added(), [first, { event: 'logout_unidentified_total', causes: { [L]: 3 } }]);
  });
});

describe('PPG is killed in the middle of a sign-out', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ppg-killed-'));
  let relay: Relay;
  let t: TestServer;
  let db: ReturnType<typeof tableTools>;
  before(async () => {
    relay = await startRelay(JSON.parse(process.env.PPG_TEST_PG!).port);
    t = await startTestServer();
    db = tableTools(t);
  });
  after(async () => {
    await t?.close();
    await relay?.close();
    await removeTempDir(dir);
  });

  const cases: { name: string; refuse: string[]; rule: Rule; open: boolean; events: number; rows: number; lines: string[] }[] = [
    { name: 'L14a (a) after step 1 failed, before step 2', refuse: [EVENT], rule: { at: 'ppg_api.revoke_session()', how: 'hold' }, open: true, events: 0, rows: 0, lines: [] },
    { name: 'L14a (b) after the line before step 3', refuse: [EVENT, FAILURE], rule: { at: 'ppg_api.end_session()', how: 'hold' }, open: true, events: 0, rows: 0, lines: ['logout_end_attempt'] },
    { name: 'L14b (a) after step 1 was saved', refuse: [], rule: { at: COMMIT, how: 'hold answer' }, open: false, events: 1, rows: 0, lines: [] },
    { name: 'L14b (b) after step 2 was saved', refuse: [EVENT], rule: { at: COMMIT, how: 'hold answer' }, open: false, events: 0, rows: 1, lines: [] },
    { name: 'L14b (c) after step 3 was saved', refuse: [EVENT, FAILURE], rule: { at: COMMIT, how: 'hold answer' }, open: false, events: 0, rows: 0, lines: ['logout_end_attempt'] },
  ];
  for (const [i, c] of cases.entries()) {
    it(c.name, async () => {
      const token = await t.login('bob@example.test');
      const [e, r] = [db.count('audit_events', "action = 'auth.logout'"), db.count('audit_failures')];
      const file = join(dir, `record-${i}.jsonl`);
      const { PPG_TEST_PG, ...rest } = process.env;
      const target = JSON.parse(PPG_TEST_PG!);
      const env = { ...rest, PORT: '0', PPG_PG_DATABASE: target.database, PPG_PG_PORT: String(relay.port), PPG_PG_PASSWORD: target.appPassword, PPG_PG_LOGIN_PASSWORD: target.loginPassword, PPG_FAILURE_RECORD: file };
      const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', '--input-type=module', '-e', `
        import { Server } from 'node:net';
        const { listen } = Server.prototype; // it takes any free port, and says which
        Server.prototype.listen = function (...a) { this.once('listening', () => console.log('port ' + this.address().port + ';')); return listen.apply(this, a); };
        await import(${JSON.stringify(new URL('../server-all-clear.ts', import.meta.url).href)});`], { env, cwd: appDir });
      const ended = new Promise((done) => server.once('exit', done));
      const undo = c.refuse.map(db.refuse);
      try {
        let out = '';
        const ready = new Promise<void>((resolve) => server.stdout.on('data', (chunk) => { if ((out += chunk).includes('Press Ctrl+C')) resolve(); }));
        await Promise.race([ready, ended]);
        const port = /port (\d+);/.exec(out)?.[1];
        assert.ok(port, 'PPG did not start');
        const reached = relay.expect(c.rule);
        const answer = fetch(`http://127.0.0.1:${port}/api/logout`, { method: 'POST', headers: { authorization: `Bearer ${token}` } }).then((x) => x.status, () => 'no answer');
        await reached;
        server.kill();
        await ended;
        assert.equal(await answer, 'no answer');
      } finally {
        server.kill();
        relay.down(); // PostgreSQL undoes what the dead PPG had not saved
        relay.up();
        for (const f of undo) f();
      }
      const end = Date.now() + 5_000;
      while (t.db.prepare("SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND xact_start IS NOT NULL AND pid <> pg_backend_pid()").get() && Date.now() < end) await new Promise((done) => setTimeout(done, 50));
      assert.deepEqual([db.open(token), db.count('audit_events', "action = 'auth.logout'") - e, db.count('audit_failures') - r], [c.open, c.events, c.rows]);
      assert.deepEqual(linesOf(file).map((l) => l.event), c.lines);
      assert.equal((await t.api('POST', '/api/logout', { token })).status, c.open ? 204 : 401);
    });
  }
});

// The request waits where its change is already allowed, so only the event can still find out that the person or the role is gone.
// test/postgres/meanwhile.ts has the cases that the rest of the database refuses by itself.
describe('a sign-out, or a lost role, just before the event of another request', () => {
  let t: TestServer;
  let db: ReturnType<typeof tableTools>;
  let A: string;
  let N: string;
  let unit: string;
  before(async () => {
    t = await startTestServer();
    db = tableTools(t);
    const admin = await t.login('admin@example.test');
    const org = async (name: string, format: object) => (await t.api('POST', '/api/organizations', { token: admin, body: { name, adminEmail: 'alice@example.test', ...format } })).json.organization.id;
    [A, N] = [await org('Partner A (synthetic)', RWANDA), await org('Partner N (synthetic)', { country: 'RW', codeFormat: null })];
    unit = (await t.api('POST', `/api/organizations/${A}/units`, { token: await t.login('alice@example.test'), body: { name: 'FCP One', code: 'RW9701' } })).json.unit.id;
  });
  after(async () => {
    await t?.close();
  });

  const records = () => JSON.stringify(['organizations', 'units', 'memberships'].map((x) => t.db.prepare(`SELECT * FROM ${x} ORDER BY 1, 2`).all()));
  /** An FCP with this code that another program is just adding, so that the same code has to wait. */
  const adding = (code: string) => `SET LOCAL session_replication_role = replica;
    INSERT INTO ppg.units (organization_id, name, code, created_by) VALUES ('${A}', 'Of another program', '${code}', '${t.users.alice.id}')`;
  const REQUESTS: [name: string, person: string, lock: () => string, method: string, path: () => string, body: object][] = [
    ['setting country and format', 'admin@example.test', () => `SELECT FROM ppg.organizations WHERE id = '${N}' FOR UPDATE`, 'POST', () => `/api/organizations/${N}/country-and-format`, { ...RWANDA, reason: 'Synthetic', confirmName: 'Partner N (synthetic)' }],
    ['adding an FCP', 'alice@example.test', () => adding('RW9702'), 'POST', () => `/api/organizations/${A}/units`, { name: 'Never Added FCP', code: 'RW9702' }],
    ['correcting an FCP name', 'alice@example.test', () => `SELECT FROM ppg.units WHERE id = '${unit}' FOR UPDATE`, 'PATCH', () => `/api/organizations/${A}/units/${unit}`, { name: 'Never Corrected', reason: 'Synthetic' }],
  ];
  for (const [name, person, lock, method, path, body] of REQUESTS) {
    it(`T16.2 ${name}: the change is undone, and no event without a person exists`, async () => {
      const token = await t.login(person);
      const [before, n] = [records(), db.count('audit_events', "action NOT LIKE 'auth.%'")];
      const r = await during(lock(), () => t.api(method, path(), { token, body }), async () => assert.equal((await t.api('POST', '/api/logout', { token })).status, 204));
      assert.deepEqual([r.status, r.json.error.code], [401, 'unauthenticated']);
      assert.deepEqual([records(), db.count('audit_events', "action NOT LIKE 'auth.%'"), db.nobody()], [before, n, 0]);
    });
  }

  it('T16.2 the role disappears while an FCP is added: refused, and nothing is saved', async () => {
    const token = await t.login('alice@example.test');
    const n = db.count('units');
    const r = await during(adding('RW9703'), () => t.api('POST', `/api/organizations/${A}/units`, { token, body: { name: 'Never Added FCP', code: 'RW9703' } }),
      () => t.db.exec(`DELETE FROM memberships WHERE organization_id = '${A}'`));
    assert.equal(r.status, 404);
    assert.deepEqual([db.count('units'), db.count('audit_events', "action = 'unit.created'"), db.nobody()], [n, n, 0]);
  });
});

// PPG has no screen for FCP assignments yet, so these tests call the functions as PPG's account.
describe('removing an FCP assignment', () => {
  let t: TestServer;
  let db: ReturnType<typeof tableTools>;
  let org: string;
  let unit: string;
  let alice: string;
  let carol: string;
  const REMOVED = 'audit_events INSERT unit_assignment.removed';
  before(async () => {
    t = await startTestServer();
    db = tableTools(t);
    org = (await t.api('POST', '/api/organizations', { token: await t.login('admin@example.test'), body: { name: 'Assignments (synthetic)', adminEmail: 'alice@example.test', ...RWANDA } })).json.organization.id;
    [alice, carol] = [await t.login('alice@example.test'), await t.login('carol@example.test')];
    unit = (await t.api('POST', `/api/organizations/${org}/units`, { token: alice, body: { name: 'FCP One', code: 'RW9711' } })).json.unit.id;
    for (const who of ['bob', 'carol'] as const) t.db.prepare("INSERT INTO memberships (user_id, organization_id, role, created_by) VALUES (?, ?, 'member', ?)").run(t.users[who].id, org, t.users.admin.id);
  });
  after(async () => {
    await t?.close();
  });
  const ask = (f: string, token = alice) => (call('ppg_app', `SELECT ppg_api.${f}('${t.users.bob.id}', '${unit}', 'viewer') AS answer`, { token, org }) as { answer: string }).answer;
  const assigned = () => db.count('unit_memberships');
  const assign = () => {
    if (!assigned()) assert.equal(ask('request_unit_assignment'), 'requested');
  };
  const removals = () => [db.count('audit_events', "action = 'unit_assignment.removed'"), db.count('audit_failures')];

  it('T35.1 the event fails: the removal is undone, and the second call saves it with one complete failure row', () => {
    assign();
    const [e, r] = removals();
    const undo = db.refuse(REMOVED);
    try {
      assert.throws(() => ask('remove_unit_assignment'), { code: 'P0001' });
      assert.equal(assigned(), 1);
      assert.equal(ask('remove_unit_assignment_fallback'), 'removed');
    } finally {
      undo();
    }
    assert.deepEqual([assigned(), removals()], [0, [e, r + 1]]);
    const { id: _id, occurred_at: _at, ...row } = t.db.prepare('SELECT * FROM audit_failures ORDER BY occurred_at DESC LIMIT 1').get()!;
    assert.deepEqual(row, { action: 'unit_assignment.removed', actor_user_id: t.users.alice.id, organization_id: org, unit_id: unit, target_user_id: t.users.bob.id, target_role: 'viewer' });
  });

  it('T35.2 both fail: the assignment stays, nothing is written, and the same call works once the fault is gone', () => {
    assign();
    const before = removals();
    const undo = [REMOVED, FAILURE].map(db.refuse);
    try {
      for (const f of ['remove_unit_assignment', 'remove_unit_assignment_fallback']) assert.throws(() => ask(f), { code: 'P0001' });
    } finally {
      for (const f of undo) f();
    }
    assert.deepEqual([assigned(), removals()], [1, before]);
    assert.equal(ask('remove_unit_assignment'), 'removed');
    assert.deepEqual([assigned(), removals()], [0, [before[0] + 1, before[1]]]);
  });

  it('T35.3 a time limit made very short on purpose: never a removal without an event or a failure row', () => {
    for (let i = 0; i < 30; i++) {
      assign();
      const before = removals();
      const own = testDatabase('ppg_app');
      try {
        own.exec('BEGIN');
        own.exec(`SELECT set_config('ppg.session_token', '${alice}', true), set_config('ppg.org_id', '${org}', true)`);
        own.exec(`SET LOCAL statement_timeout = ${1 + (i % 3)}`);
        own.exec(`SELECT ppg_api.${i % 2 ? 'remove_unit_assignment' : 'remove_unit_assignment_fallback'}('${t.users.bob.id}', '${unit}', 'viewer')`);
        own.exec('COMMIT');
      } catch (err) {
        assert.equal((err as { code?: string }).code, '57014');
      } finally {
        own.close();
      }
      const after = removals();
      assert.equal(after[0] + after[1] - before[0] - before[1], assigned() ? 0 : 1);
    }
  });

  it('T35.4 nothing left to remove is "gone" and writes nothing; without the role it is refused; the table only grows', () => {
    if (assigned()) ask('remove_unit_assignment');
    const before = removals();
    assert.equal(ask('remove_unit_assignment_fallback'), 'gone');
    assert.deepEqual(removals(), before);
    assign();
    for (const f of ['remove_unit_assignment', 'remove_unit_assignment_fallback']) assert.equal(ask(f, carol), 'refused');
    assert.deepEqual([assigned(), removals()], [1, before]);
    assert.equal(ask('remove_unit_assignment_fallback', 'x'.repeat(43)), 'unauthenticated');
    for (const sql of ["UPDATE audit_failures SET target_role = 'x'", 'DELETE FROM audit_failures']) assert.throws(() => t.db.exec(sql), /append-only/);
    assert.throws(() => t.db.exec('TRUNCATE ppg_audit.audit_failures'), /not allowed/);
  });
});
