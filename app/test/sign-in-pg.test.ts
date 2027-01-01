// How PPG signs people in and out on PostgreSQL: its own steps, and what it says and writes after each kind of failure
// (D-054, PO-R4-01 to -03). A stand-in plays the database here, so these tests show nothing about PostgreSQL itself:
// test/postgres/sign-in.ts and sign-out.ts do that. Synthetic data only.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import type { TestContext } from 'node:test';
import { hashPassword, verifyPassword, verifyPasswordAsync } from '../src/auth.ts';
import { causeGroup, DatabaseBusy, HttpError, SaveUnclear } from '../src/errors.ts';
import { checkFailureRecord } from '../src/failure-record.ts';
import type { Postgres } from '../src/postgres.ts';
import { postgresAccounts } from '../src/sign-in-pg.ts';
import { removeTempDir } from './helpers.ts';

const USER = '00000000-0000-4000-8000-000000000001';
const ROW = '00000000-0000-4000-8000-0000000000aa';
const TOKEN = 'made-up-token'.padEnd(43, 'x');
const TEXT = 'typed-by-caller';

/**
 * What goes wrong when PPG calls a function. "unsent": the connection breaks before the request to save arrives.
 * "unanswered": it is saved, and only the answer is lost. "overtaken": it fails, and meanwhile another sign-out ends the session.
 */
type Fault = 'fails' | 'lost' | 'busy' | 'unsent' | 'unanswered' | 'overtaken';
function standIn(faults: Record<string, (Fault | null)[]> = {}, hash = '') {
  const db = { session: true, event: false, row: false, asked: [] as unknown[][], tokens: [] as string[] };
  const refusal = (code: string) => Object.assign(new Error(TEXT), { code, severity: 'ERROR' });
  const lost = () => new Error('Connection terminated unexpectedly');
  const person = { id: USER, email: 'bob@example.test', display_name: 'Bob (synthetic)', is_platform_admin: false };
  const transaction = async <T>({ token }: { token: string }, work: (query: (sql: string, values?: unknown[]) => Promise<any[]>) => Promise<T>) => {
    let save = () => {};
    let atSave: Fault | undefined;
    db.tokens.push(token);
    const value = await work(async (sql, values = []) => {
      const name = /ppg_api\.(\w+)/.exec(sql)![1];
      db.asked.push([name, ...values]);
      const fault = faults[name]?.shift();
      if (fault === 'overtaken') db.session = false;
      if (fault === 'fails' || fault === 'overtaken') throw refusal('P0001');
      if (fault === 'lost') throw lost();
      if (fault === 'busy') throw new DatabaseBusy();
      if (fault) atSave = fault;
      if (name === 'login_lookup') return values[0] === person.email ? [{ user_id: USER, password_hash: hash }] : [];
      if (name === 'login_succeed') return [person];
      if (name === 'login_fail') return [];
      if (name === 'current_user_profile') return db.session ? [person] : [];
      const found = db.session;
      if (name !== 'end_session' && !found) throw refusal('PPG01');
      save = () => {
        db.session = false;
        if (name === 'logout') db.event = true;
        if (name === 'revoke_session') db.row = true;
      };
      return [{ id: ROW, found }];
    });
    if (atSave !== 'unsent') save();
    if (atSave) throw new SaveUnclear(lost());
    return value;
  };
  return Object.assign(db, { postgres: { transaction, close: async () => {} } as Postgres });
}

const dir = mkdtempSync(join(tmpdir(), 'ppg-sign-in-'));
after(() => removeTempDir(dir));
let n = 0;
const newFile = () => join(dir, `record-${++n}.jsonl`);
const linesIn = (file: string): any[] => {
  const { problems } = checkFailureRecord(file);
  assert.deepEqual(problems, []);
  return checkFailureRecord(file).events ? readFileSync(file, 'utf8').trimEnd().split('\n').map((l) => JSON.parse(l)) : [];
};
const fields = ({ at: _at, incident: _incident, previous: _previous, ...line }: any) => line;
const quiet = (c: TestContext) => c.mock.method(console, 'error', () => {});

/** One sign-out: the answer (204, or the code), what the database then holds, and the lines in the file. */
async function signOut(faults: Record<string, (Fault | null)[]>, file = newFile()) {
  const db = standIn(faults);
  const answer = await postgresAccounts(db.postgres, db.postgres, file).signOut(TOKEN).then(() => ({ code: '204', message: '' }), (err: HttpError) => err);
  return { db, code: answer.code, message: answer.message, file };
}

describe('signing out on PostgreSQL: what PPG says and writes', () => {
  const cannotSave = /^You are signed out, but the security record of this sign-out could not be saved\./;
  const cannotConfirm = /^You are signed out, but PPG could not confirm that the security record/;
  const mayBeOpen = /^Your session may still be open on the server until it expires\. The failed sign-out was recorded\.$/;
  const line = (event: string, session: string, auditEvent: string, failureRow: string, cause: string, failureRowCause: string | null) =>
    ({ event, userId: USER, session, auditEvent, failureRow, cause, failureRowCause });
  const missing = (failureRow: string, cause: string, second: string | null) => line('logout_audit_failed', 'ended', 'missing', failureRow, cause, second);
  const open = (session: string, auditEvent: string, failureRow: string, cause: string, second: string) => line('logout_unconfirmed', session, auditEvent, failureRow, cause, second);
  const R = 'refused_by_rule', L = 'connection_lost';

  // The rows of the decision table. Each names what goes wrong, and then the answer and the one line about the result.
  const ROWS: [name: string, faults: Record<string, (Fault | null)[]>, code: string, message: RegExp, result: object | null][] = [
    ['L1 nothing fails', {}, '204', /^$/, null],
    ['L2 the session had already ended', { logout: ['overtaken'], revoke_session: [] }, 'logout_audit_failed', cannotSave, missing('none', R, 'already_ended')],
    ['L3 the event fails, the failure row is saved', { logout: ['fails'] }, 'logout_audit_failed', cannotSave, missing(ROW, R, null)],
    ['L3 the same after a lost connection', { logout: ['lost'] }, 'logout_audit_failed', cannotSave, missing(ROW, L, null)],
    ['L3 the same after a wait that was too long', { logout: ['busy'] }, 'logout_audit_failed', cannotSave, missing(ROW, 'timeout', null)],
    ['L4 event and failure row fail, the session still ends', { logout: ['fails'], revoke_session: ['busy'] }, 'logout_audit_failed', cannotSave, missing('none', R, 'timeout')],
    ['L5 another sign-out ends the session after step 2 failed', { logout: ['fails'], revoke_session: ['overtaken'] }, 'logout_audit_failed', cannotSave, missing('none', R, R)],
    ['L6 the request to save step 1 never arrived', { logout: ['unsent'] }, 'logout_audit_failed', cannotSave, missing(ROW, L, null)],
    ['L6 the same, and step 3 ends the session', { logout: ['unsent'], revoke_session: ['fails'] }, 'logout_audit_failed', cannotSave, missing('none', L, R)],
    ['L7 step 1 was saved, but its answer was lost', { logout: ['unanswered'] }, 'logout_audit_failed', cannotConfirm, line('logout_audit_failed', 'ended', 'unknown', 'none', L, 'already_ended')],
    ['L7 the same, and step 2 fails', { logout: ['unanswered'], revoke_session: ['fails'] }, 'logout_audit_failed', cannotConfirm, line('logout_audit_failed', 'ended', 'unknown', 'none', L, R)],
    ['L8 step 2 was saved, but its answer was lost', { logout: ['fails'], revoke_session: ['unanswered'] }, 'logout_audit_failed', cannotSave, missing('unknown', R, L)],
    ['L8 the same after an unclear step 1', { logout: ['unsent'], revoke_session: ['unanswered'] }, 'logout_audit_failed', cannotSave, missing('unknown', L, L)],
    ['L9 the request to save step 2 never arrived', { logout: ['fails'], revoke_session: ['unsent'] }, 'logout_audit_failed', cannotSave, missing('none', R, L)],
    ['L10a every step fails', { logout: ['fails'], revoke_session: ['fails'], end_session: ['busy'] }, 'internal_error', mayBeOpen, open('not_ended', 'missing', 'none', R, R)],
    ['L10b the answer to step 3 was lost', { logout: ['fails'], revoke_session: ['fails'], end_session: ['unanswered'] }, 'internal_error', mayBeOpen, open('unknown', 'missing', 'none', R, R)],
    ['L10b the answer to step 1 was lost, and then everything', { logout: ['unanswered'], revoke_session: ['lost'], end_session: ['lost'] }, 'internal_error', mayBeOpen, open('unknown', 'unknown', 'none', L, L)],
    ['L10b step 2 is unclear, and step 3 fails', { logout: ['fails'], revoke_session: ['unsent'], end_session: ['lost'] }, 'internal_error', mayBeOpen, open('unknown', 'missing', 'unknown', R, L)],
  ];
  for (const [name, faults, code, message, result] of ROWS) {
    it(name, async (c) => {
      const warning = quiet(c);
      const s = await signOut(structuredClone(faults));
      assert.equal(s.code, code);
      assert.match(s.message, message);
      const lines = linesIn(s.file);
      const third = 'revoke_session' in faults && faults.revoke_session.length > 0;
      assert.deepEqual(lines.map(fields), [...(third ? [{ event: 'logout_end_attempt', userId: USER, session: 'unknown' }] : []), ...(result ? [result] : [])]);
      assert.equal(new Set(lines.map((l) => l.incident)).size, result ? 1 : 0, 'both lines carry the same number');
      assert.equal(warning.mock.callCount(), result ? 1 : 0);
      // When the file cannot be written, the last step is tried all the same, and only a session that may be open gets another message (L13).
      const noFile = await signOut(structuredClone(faults), dir);
      const told = s.message.replace('was recorded.', 'was NOT recorded, so please tell your administrator.');
      assert.deepEqual([noFile.code, noFile.message, noFile.db.session], [s.code, told, s.db.session]);
      if (result) assert.match(String(warning.mock.calls.at(-1)!.arguments[0]), /^SECURITY: .*Separate record saved: NO\.$/);
      assert.equal(JSON.stringify([lines, warning.mock.calls.map((call) => call.arguments)]).includes(TEXT), false);
      assert.equal(JSON.stringify([lines, warning.mock.calls.map((call) => call.arguments)]).includes(TOKEN), false);
    });
  }

  it('answers "sign in" and writes nothing for a token without a session', async () => {
    const db = standIn();
    db.session = false;
    const file = newFile();
    const accounts = postgresAccounts(db.postgres, db.postgres, file);
    await assert.rejects(accounts.signOut(TOKEN), { status: 401 });
    await assert.rejects(accounts.whoIs(TOKEN), { status: 401 });
    assert.deepEqual([linesIn(file), db.event, db.row], [[], false, false]);
  });

  it('never says more than is true, whatever fails in any of the three steps', async (c) => {
    quiet(c);
    const kinds: (Fault | null)[] = [null, 'fails', 'lost', 'busy', 'unsent', 'unanswered', 'overtaken'];
    let ended = 0;
    for (const a of kinds) for (const b of kinds) for (const e of kinds) {
      const s = await signOut({ logout: [a], revoke_session: [b], end_session: [e] });
      const what = `${a}, ${b}, ${e}: ${s.code}`;
      const result = linesIn(s.file).filter((l) => l.event !== 'logout_end_attempt');
      assert.equal(result.length, s.code === '204' ? 0 : 1, what);
      if (s.code === '204') assert.deepEqual([s.db.session, s.db.event], [false, true], what);
      if (s.code === '204') continue;
      const [l] = result;
      if (s.code === 'logout_audit_failed') assert.deepEqual([s.db.session, l.session, ++ended > 0], [false, 'ended', true], what);
      else assert.deepEqual([s.code, l.event], ['internal_error', 'logout_unconfirmed'], what);
      // Known limit: "overtaken" means that another sign-out ended the session while this one only saw failures. PPG cannot see
      // that, so it still says "not ended". That errs on the safe side.
      if (l.session === 'not_ended' && ![a, b, e].includes('overtaken')) assert.equal(s.db.session, true, what);
      if (l.auditEvent === 'missing') assert.equal(s.db.event, false, what);
      else assert.match(s.message, /could not confirm|may still be open/, what);
      if (l.failureRow === ROW) assert.equal(s.db.row, true, what);
      if (l.failureRow === 'none') assert.equal(s.db.row, false, what);
    }
    assert.ok(ended > 100);
  });
});

describe('a sign-out that the database never answers', () => {
  it('names nobody, writes the first at once and the number of the others after ten minutes or at an orderly end', async (c) => {
    c.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date('2026-01-01T00:00:00.000Z') });
    quiet(c);
    const db = standIn({ current_user_profile: Array(100).fill('lost') });
    const file = newFile();
    const accounts = postgresAccounts(db.postgres, db.postgres, file);
    const fail = async () => assert.rejects(accounts.signOut(TOKEN), /Connection terminated/);
    await fail();
    assert.equal(db.asked.length, 2, 'the question is asked once more on a new connection, and nothing else is tried');
    const first = { event: 'logout_unidentified', session: 'not_ended', cause: 'connection_lost' };
    assert.deepEqual(linesIn(file).map(fields), [first]);
    c.mock.timers.tick(60_000);
    await fail();
    c.mock.timers.tick(60_000);
    await fail();
    assert.equal(linesIn(file).length, 1);
    c.mock.timers.tick(8 * 60_000);
    const total = { event: 'logout_unidentified_total', from: '2026-01-01T00:01:00.000Z', to: '2026-01-01T00:02:00.000Z', causes: { connection_lost: 2 } };
    assert.deepEqual(linesIn(file).map(fields), [first, total]);
    // Afterwards it starts anew, and an orderly end writes the number too.
    await fail();
    await fail();
    await accounts.close();
    assert.deepEqual(linesIn(file).slice(2).map((l) => [l.event, l.causes?.connection_lost]), [['logout_unidentified', undefined], ['logout_unidentified_total', 1]]);
    // Nothing is left to write.
    c.mock.timers.tick(60 * 60_000);
    assert.equal(linesIn(file).length, 4);
    assert.equal(db.session, true);
  });

  it('is asked only once when no connection became free, and the file is tried again next time', async (c) => {
    const warning = quiet(c);
    const db = standIn({ current_user_profile: ['busy', 'busy'] });
    const accounts = postgresAccounts(db.postgres, db.postgres, dir); // a folder cannot be written as a file
    for (let i = 0; i < 2; i++) await assert.rejects(accounts.signOut(TOKEN), DatabaseBusy);
    assert.equal(db.asked.length, 2);
    assert.deepEqual(warning.mock.calls.map((call) => /saved: NO\.$/.test(String(call.arguments[0]))), [true, true]);
    await accounts.close();
  });
});

describe('signing in on PostgreSQL: the steps', () => {
  const password = 'synthetic-password-1';
  const hash = hashPassword(password);
  const steps = (db: ReturnType<typeof standIn>) => db.asked.map(([name]) => name);

  it('opens the session only after the password was checked, with the token it then returns', async () => {
    const db = standIn({}, hash);
    const { token, user } = (await postgresAccounts(db.postgres, db.postgres, dir).signIn('bob@example.test', password, 60_000))!;
    assert.match(token, /^[A-Za-z0-9_-]{43}$/);
    assert.deepEqual(user, { id: USER, email: 'bob@example.test', displayName: 'Bob (synthetic)', isPlatformAdmin: false });
    assert.deepEqual(db.asked, [['login_lookup', 'bob@example.test'], ['login_succeed', USER, 60_000]]);
    assert.deepEqual(db.tokens, ['', token]);
  });

  it('leaves one failed event for a wrong password and for an unknown email, and says the same', async () => {
    for (const [email, id] of [['bob@example.test', USER], ['nobody@example.test', null]]) {
      const db = standIn({}, hash);
      assert.equal(await postgresAccounts(db.postgres, db.postgres, dir).signIn(email!, 'wrong', 60_000), null);
      assert.deepEqual(db.asked, [['login_lookup', email], ['login_fail', id]]);
    }
  });

  it('gives no token when saving fails or is unclear', async () => {
    for (const fault of ['fails', 'unsent', 'unanswered'] as const) {
      const db = standIn({ login_succeed: [fault] }, hash);
      await assert.rejects(postgresAccounts(db.postgres, db.postgres, dir).signIn('bob@example.test', password, 60_000));
      assert.deepEqual(steps(db), ['login_lookup', 'login_succeed']);
    }
  });

  it('checks a password without stopping other work, with the same result', async () => {
    let turns = 0;
    const timer = setInterval(() => turns++, 1);
    const answers = await Promise.all([password, 'wrong', password].map((p) => verifyPasswordAsync(p, hash)));
    clearInterval(timer);
    assert.deepEqual(answers, [true, false, true]);
    assert.deepEqual([verifyPassword(password, hash), verifyPassword('wrong', hash)], [true, false]);
    assert.ok(turns > 0, 'other work went on');
    for (const bad of ['', 'x', 'md5$1$2$3$4$5']) assert.deepEqual([await verifyPasswordAsync('x', bad), verifyPassword('x', bad)], [false, false]);
  });
});

it('the cause of a failure is a word from a fixed list, never the message', () => {
  const database = (code: string) => Object.assign(new Error(TEXT), { code, severity: 'ERROR' });
  const driver = (message: string, code?: string) => Object.assign(new Error(message), { code });
  for (const [err, group] of [
    [database('53100'), 'disk_full'], [database('25006'), 'read_only'], [database('58030'), 'io_error'], [database('P0001'), 'refused_by_rule'],
    [database('23514'), 'refused_by_rule'], [database('42501'), 'not_permitted'], [database('57014'), 'timeout'], [database('55P03'), 'timeout'],
    [database('57P01'), 'connection_lost'], [database('XX000'), 'other'], [new DatabaseBusy(), 'timeout'], [new SaveUnclear(database('57P01')), 'connection_lost'],
    [driver('read ECONNRESET', 'ECONNRESET'), 'connection_lost'], [driver('connect', 'ECONNREFUSED'), 'connection_lost'],
    [driver('Connection terminated unexpectedly'), 'connection_lost'], [new Error(TEXT), 'other'], [null, 'other'], [undefined, 'other'],
    [Object.assign(database('42501'), { message: 'watcher_not_clear' }), 'timeout'], // the guard at the end of a save: too late, and nothing was saved
  ] as const) assert.equal(causeGroup(err), group);
});
