// The guard at the end of every save (db/install/save_guard.sql) with PPG itself, the real watcher and a real PostgreSQL. Synthetic data only.
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --ppg --only G     these tests; without --only, with all others of --ppg
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --ppg --speed      what the guard costs, without it and then with it
//   The same with --ppg --only G9 [--minutes <number, default 5>]                          a very large save, 24 people, and a long time
//
// Rules 5 and 7 of Decision 1: PostgreSQL itself refuses a save when the watcher isn't clear, hangs or is gone, when PPG doesn't serve, when
// nobody asked just before, and when somebody else than the running PPG says that it asked. pg-inflight-test.ts tests the same with a stand-in for PPG, and more ways around the guard.
// PASS and FAIL are requirements. RECORD is a measurement or a limit, and never a pass. Nobody switches the guard off to pass a test. Where
// it is switched off, changed or missing, that is the thing tested, or a superuser prepares rows while PPG is off (G9).
//
// Four triggers exist only here. They make a save slow, or make one step of a sign-out fail, and do nothing otherwise.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type pg from 'pg';
import { CODE_FORMATS } from '../src/code-formats.ts';
import { nameKey } from '../src/validation.ts';
import { hangingWatcher } from './pg-failsafe-test.ts';
import * as L from './pg-lifecycle.ts';
import type { Tools } from './pg-optionb-test.ts';
import { install, PASSWORD } from './pg-rights-test.ts';
import { wanted } from './pg-self-test.ts';
import type { Ppg, Service } from './pg-stop-test.ts';

const FORMAT = CODE_FORMATS[0].id;
const ASKED = "SELECT set_config('ppg.asked', clock_timestamp()::text, true)";
const REFUSED = /^The guard in the database refused/gm; // one line of PPG's for every refusal, before it tries once more
const [LATE, NO_EVENT, NO_ROW] = [4711, 4712, 4713]; // locks of this test: while it holds one, the trigger with that number acts
const HARNESS = [
  `CREATE FUNCTION public.test_late() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT pg_try_advisory_xact_lock_shared(${LATE}) THEN PERFORM pg_sleep(0.55); END IF; RETURN NULL; END $$`,
  "CREATE FUNCTION public.test_slow() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM pg_sleep(split_part(NEW.name, ':', 2)::float8); RETURN NULL; END $$",
  "CREATE FUNCTION public.test_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT pg_try_advisory_xact_lock_shared(TG_ARGV[0]::int) THEN RAISE EXCEPTION 'a test'; END IF; RETURN NEW; END $$",
  "CREATE CONSTRAINT TRIGGER test_slow AFTER INSERT ON ppg.organizations DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW.name LIKE 'end:%') EXECUTE FUNCTION public.test_slow()",
  `CREATE TRIGGER test_fail BEFORE INSERT ON ppg_audit.audit_events FOR EACH ROW WHEN (NEW.action = 'auth.logout') EXECUTE FUNCTION public.test_fail(${NO_EVENT})`,
  `CREATE TRIGGER test_fail BEFORE INSERT ON ppg_audit.audit_failures FOR EACH ROW EXECUTE FUNCTION public.test_fail(${NO_ROW})`,
  // PostgreSQL runs the triggers of one row in the order of their names, so this one comes before the guard.
  `DO $$ DECLARE t regclass; BEGIN FOR t IN SELECT tgrelid::regclass FROM pg_trigger WHERE tgname = 'save_guard' LOOP
     EXECUTE format('CREATE CONSTRAINT TRIGGER a_test_late AFTER INSERT OR UPDATE OR DELETE ON %s DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.test_late()', t); END LOOP; END $$`,
];
const refusals = (text: string) => text.match(REFUSED)?.length ?? 0;
type Reply = { status: number; error?: string; message?: string; json: any };
const sorted = (o: object) => JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))));
const span = (x: number[]) => `${Math.min(...x)} to ${Math.max(...x)} ms`;

export async function guard(t: Tools, s: Service) {
  const { result, record } = t.x;
  const { inside, appPw, loginPw, ask, signIn, start, fresh, end, kill, stops, refused, asApp, asAdmin, over, failures } = s;
  const files = { guard: readFileSync(join(L.INSTALL, 'save_guard.sql'), 'utf8') };
  let guest: pg.Client | undefined;
  let hand: pg.Client; // a connection of ppg_app in the test's own hand: it holds the locks, and sees where PPG's connections stand
  const take = async () => { hand = await t.superuser(inside, {}, 'ppg_app', appPw); };
  const add = (name: string, codeFormat: string | null = null): Promise<Reply> => ask('POST', '/api/organizations', { body: { name, adminEmail: 'alice@example.test', country: 'RW', codeFormat } });
  const signOut = (as: string): Promise<Reply> => ask('POST', '/api/logout', { as });
  const signedIn = async (as: string) => (await ask('GET', '/api/me', { as })).status === 200;
  /** Organizations whose name begins so, and PostgreSQL's own time of the last COMMIT. Only when PPG has stopped: a superuser asks. */
  const rows = (name: string): Promise<{ n: number; last: number | null }> => asAdmin(async (c: pg.Client) => (await c.query('SELECT count(*)::int AS n, (extract(epoch FROM max(pg_xact_commit_timestamp(xmin))) * 1000)::float8 AS last FROM ppg.organizations WHERE starts_with(name, $1)', [name])).rows[0]);
  const sessions = (): Promise<number> => asAdmin(async (c: pg.Client) => (await c.query('SELECT count(*)::int AS n FROM ppg_identity.sessions')).rows[0].n);
  const counts = (): Promise<any> => asAdmin(async (c: pg.Client) => ({
    ...(await c.query('SELECT (SELECT count(*)::int FROM ppg.organizations) AS organizations, (SELECT count(*)::int FROM ppg.units) AS units, (SELECT count(*)::int FROM ppg_identity.sessions) AS sessions, (SELECT count(*)::int FROM ppg_audit.audit_failures) AS failures')).rows[0],
    events: Object.fromEntries((await c.query('SELECT action, count(*)::int AS n FROM ppg_audit.audit_events GROUP BY action')).rows.map((r) => [r.action, r.n])),
  }));
  /** Another program with the password of one of PPG's accounts. asks: it claims that it asked the watcher. */
  const direct = (account: string, token: string, org: string, sql: string, values: unknown[] = [], asks = false): Promise<string> => asApp(async (c: pg.Client) => {
    try {
      await c.query('BEGIN');
      await c.query("SELECT set_config('ppg.session_token', $1, true), set_config('ppg.org_id', $2, true)", [token, org]);
      await c.query(sql, values);
      if (asks) await c.query(ASKED);
      await c.query('COMMIT');
      return 'saved';
    } catch (e) { return (e as Error).message; }
  }, account, account === 'ppg_login' ? loginPw : appPw);
  /** One save of each account: what the same program gets when it claims that it asked. person: a session of somebody who may not add an Organization. */
  const both = async (person: string) => [await direct('ppg_login', '', '', 'SELECT ppg_api.login_fail(NULL)', [], true), await direct('ppg_app', person, '', "SELECT ppg_api.record_denial('permission.denied', 'organization.create')", [], true)];
  async function part(id: string, work: () => Promise<void>) {
    if (!wanted(id)) return;
    t.x.mark();
    try { await work(); } catch (e) {
      result(`${id}.the_test_itself`, false, `the test itself failed: ${(e as Error).stack}`);
      await guest?.end().catch(() => {});
      await t.killWatcher();
      await t.newWatcher();
    }
  }

  await t.sql('ALTER SYSTEM SET track_commit_timestamp = on'); // PostgreSQL's own time of every COMMIT
  await over(...HARNESS);
  s.up();
  await take();

  // ---------------------------------------------------------------- G1: every way in which PPG saves, and the same without permission
  await part('G1', async () => {
    const before = await counts();
    const p: Ppg = await fresh('G1');
    const cleaned = await t.until(() => /^Expired sessions removed: 1$/m.test(p.out), 4000) !== null; // after the first sign-in
    const did: string[] = [];
    const wrong: string[] = [];
    const must = (what: string, ok: unknown) => (ok ? did : wrong).push(what);
    must('deletes an expired session (ppg_login)', cleaned);
    const [A, B] = [(await add('Guard A', FORMAT)).json.organization?.id, (await add('Guard B')).json.organization?.id];
    const C = (await add('Guard C')).json.organization?.id;
    must('adds an Organization', A && B && C);
    must('sets its country and code format', (await ask('POST', `/api/organizations/${B}/country-and-format`, { body: { country: 'RW', codeFormat: FORMAT, reason: 'a test', confirmName: 'Guard B' } })).status === 200);
    const alice: string = await signIn('alice@example.test');
    const unit = (await ask('POST', `/api/organizations/${A}/units`, { as: alice, body: { name: 'Guard FCP', code: 'RW9301' } })).json.unit?.id;
    must('adds an FCP', unit);
    must("corrects an FCP's name", (await ask('PATCH', `/api/organizations/${A}/units/${unit}`, { as: alice, body: { name: 'Guard FCP, corrected', reason: 'a test' } })).status === 200);
    const bob: string[] = [];
    for (let i = 0; i < 4; i++) bob.push(await signIn('bob@example.test'));
    must('signs somebody in (ppg_login)', alice && bob.every(Boolean));
    must('refuses an Organization and a right, and records both', (await ask('GET', `/api/organizations/${A}/units`, { as: bob[0] })).status === 404 && (await ask('POST', '/api/organizations', { as: alice, body: {} })).status === 403);
    must('refuses a wrong password and records it (ppg_login)', (await ask('POST', '/api/login', { as: '', body: { email: 'bob@example.test', password: 'wrong-password-123' } })).status === 401);
    must('signs somebody out', (await signOut(bob[0])).status === 204 && !await signedIn(bob[0]));
    await hand.query(`SELECT pg_advisory_lock(${NO_EVENT})`);
    const second = await signOut(bob[1]);
    await hand.query(`SELECT pg_advisory_lock(${NO_ROW})`);
    const third = await signOut(bob[2]);
    await hand.query('SELECT pg_advisory_unlock_all()');
    must('signs out with a failure row when the event fails', second.error === 'logout_audit_failed' && !await signedIn(bob[1]));
    must('only ends the session when that fails too (ppg_login)', third.error === 'logout_audit_failed' && !await signedIn(bob[2]));
    const clear = t.status().clear === true;

    // The same ways, while PPG serves and the watcher is clear, by another program that has PPG's passwords but never asked.
    const person = (await ask('GET', '/api/me', { as: bob[3] })).json.user?.id;
    const token = () => randomBytes(32).toString('base64url');
    const ways: [account: string, token: string, org: string, sql: string, values: unknown[]][] = [
      ['ppg_app', s.token(), '', 'SELECT ppg_api.create_organization($1, $2, $3, $4, $5)', ['Not asked', 'not asked', 'RW', null, 'alice@example.test']],
      ['ppg_app', s.token(), '', 'SELECT ppg_api.set_organization_country_and_format($1, $2, $3, $4, $5)', [C, 'RW', FORMAT, CODE_FORMATS[0].pattern, 'a test']],
      ['ppg_app', alice, A, 'INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3)', [A, 'Not asked', 'RW9302']],
      ['ppg_app', alice, A, 'SELECT ppg_api.correct_unit_name($1, $2, $3)', [unit, 'Not asked', 'a test']],
      ['ppg_app', alice, '', "SELECT ppg_api.record_denial('permission.denied', 'organization.create')", []],
      ['ppg_app', bob[3], '', 'SELECT ppg_api.logout()', []],
      ['ppg_app', bob[3], '', 'SELECT ppg_api.revoke_session()', []],
      ['ppg_login', token(), '', 'SELECT ppg_api.login_succeed($1, 3600000)', [person]],
      ['ppg_login', '', '', 'SELECT ppg_api.login_fail($1)', [person]],
      ['ppg_login', bob[3], '', 'SELECT ppg_api.end_session()', []],
    ];
    const got: string[] = [];
    for (const [account, as, org, sql, values] of ways) got.push(`${account} ${/(ppg\w*\.\w+)/.exec(sql)![1]}: ${await direct(account, as, org, sql, values)}`);
    const claims = await direct('ppg_login', '', '', 'SELECT ppg_api.login_fail($1)', [person], true);
    const goes = p.code === null && await signedIn(bob[3]);
    const after = await counts();
    const more = Object.fromEntries(Object.entries(after.events as Record<string, number>).map(([k, n]) => [k, n - (before.events[k] ?? 0)]).filter(([, n]) => n));
    // The first sign-in of the admin counts too.
    const expected = { 'organization.created': 3, 'membership.granted': 3, 'organization.country_and_format_set': 1, 'unit.created': 1, 'unit.name_corrected': 1, 'auth.login.succeeded': 6, 'auth.login.failed': 1, 'auth.logout': 1, 'access.denied': 1, 'permission.denied': 1 };
    const table = { organizations: after.organizations - before.organizations, units: after.units - before.units, failures: after.failures - before.failures, sessions: after.sessions };
    const counted = sorted(more) === sorted(expected) && sorted(table) === sorted({ organizations: 3, units: 1, failures: 1, sessions: 3 });
    result('G1.every_way_ppg_saves', !wrong.length && counted && clear && !refusals(p.out), `${wrong.length ? `NOT: ${wrong.join('; ')}. ` : ''}With the guard on, PPG ${did.join('; ')}. Afterwards PostgreSQL holds: ${sorted(table)} ${sorted(more)}${counted ? ', exactly what was asked for' : `. EXPECTED: ${sorted(expected)}`}`);
    result('G1.without_asking', got.every((x) => x.endsWith(': save_not_checked')) && counted && goes, `while PPG serves and the watcher is clear, another program with PPG's own passwords does the same without asking: ${got.join('; ')}. Nothing of it was kept, and PPG goes on: ${goes}`);
    result('G1.a_program_that_claims_it_asked', claims === 'save_not_from_ppg', `the same program claims that it asked, at a moment when PPG could save: ${claims}. It can't show PPG's ticket`);
  });

  // ---------------------------------------------------------------- G2: something happens while a save is under way
  type Event = [what: string, happen: (p: Ppg) => Promise<number>, settle: () => Promise<unknown>];
  const SUPERUSER: Event = ['a superuser signs in', async () => { guest = await t.superuser('postgres'); return Date.now(); }, () => guest!.end()];
  const WATCHER: Event = ['the watcher is ended by force', t.watcherExit, t.newWatcher];
  const PPG: Event = ['PPG itself is ended by force', async (p) => { await kill(p); return Date.now(); }, async () => {}];
  const atWork = (how: string) => async () => (await hand.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE usename = 'ppg_app' AND ${how}`)).rows[0].n > 0;
  /** PPG has sent its COMMIT, which takes some seconds. Then something happens. */
  async function underWay(seconds: number, [, happen, settle]: Event) {
    const name = `end:${seconds}:${randomUUID()}`;
    const p: Ppg = await fresh('G2');
    const work = add(name);
    if (await t.until(atWork("wait_event = 'PgSleep'"), 4000) === null) throw new Error('the save never came to its COMMIT');
    const moment = await happen(p);
    const told = (await work).status === 201;
    await t.until(() => p.code !== null, 8000);
    await sleep(seconds * 1000);
    await settle();
    const { n, last } = await rows(name);
    return { n, told, last: last === null ? null : Math.round(last - moment), stopped: p.code !== null };
  }
  type Way = Awaited<ReturnType<typeof underWay>>;
  const long = (id: string, what: string, all: Way[]) => result(id, all.every((w) => w.n === 0 && !w.told && w.stopped), `PPG has sent a COMMIT that would take 3 s, then ${what}, ${all.length} times: ${all.filter((w) => w.n).length} kept, ${all.filter((w) => w.told).length} reported as saved, PPG stopped ${all.filter((w) => w.stopped).length} times`);
  const short = (id: string, what: string, all: Way[]) => result(id, all.every((w) => w.last === null || w.last <= 1000), `the same with a COMMIT that takes 0.3 s, ${what}, ${all.length} times: ${all.filter((w) => w.n).length} kept${all.some((w) => w.last !== null) ? `, the last one ${span(all.flatMap((w) => w.last ?? []))} after that` : ''}; allowed are 1000 ms. PPG told nobody "saved" after it had stopped: ${all.every((w) => !w.told)}`);
  const times = async (n: number, seconds: number, e: Event) => { const all: Way[] = []; for (let i = 0; i < n; i++) all.push(await underWay(seconds, e)); return all; };
  await part('G2.superuser', async () => long('G2.superuser', SUPERUSER[0], await times(3, 3, SUPERUSER)));
  await part('G2.watcher', async () => { long('G2.watcher', WATCHER[0], await times(3, 3, WATCHER)); short('G2.watcher_short', WATCHER[0], await times(3, 0.3, WATCHER)); });
  await part('G2.ppg', async () => { long('G2.ppg', PPG[0], await times(3, 3, PPG)); short('G2.ppg_short', PPG[0], await times(3, 0.3, PPG)); });
  /** 8 people save without a pause, then something happens. */
  async function crowd(name: string, [, happen, settle]: Event) {
    const p: Ppg = await fresh('G2');
    let on = true;
    const tries: { from: number; ok: boolean; one: string }[] = [];
    const all = Array.from({ length: 8 }, async () => { while (on) { const from = Date.now(); const one = `${name} ${randomUUID()}`; const ok = (await add(one)).status === 201; tries.push({ from, ok, one }); if (!ok) await sleep(5); } });
    await sleep(700);
    await t.until(() => tries.filter((x) => x.ok).length >= 8, 10_000); // the PC can stall right after PPG's start; the saves must be going on
    const moment = await happen(p);
    await t.until(() => p.code !== null, 8000);
    await sleep(200);
    on = false;
    await Promise.all(all);
    await settle();
    const { n, last } = await rows(name);
    // PPG wrote down the numbers of the saves that were on their way when it stopped. PostgreSQL then says what became of each.
    const listed: string[] = t.service().last?.saves ?? [];
    const silent = await asAdmin(async (c: pg.Client) => (await c.query('SELECT xmin::text AS id, pg_xact_status(xmin::text::xid8) AS became FROM ppg.organizations WHERE starts_with(name, $1) AND NOT name = ANY($2)', [name, tries.filter((x) => x.ok).map((x) => x.one)])).rows) as { id: string; became: string }[];
    const unknown = silent.filter((r) => !listed.includes(r.id) || r.became !== 'committed').length;
    return { listed: listed.length, silent: silent.length, unknown, killed: happen === PPG[1], before: tries.filter((x) => x.ok && x.from <= moment).length, later: tries.filter((x) => x.ok && x.from > moment).length, ok: tries.filter((x) => x.ok).length, n, last: Math.round((last ?? moment) - moment), stopped: p.code !== null };
  }
  const fits = (c: Awaited<ReturnType<typeof crowd>>) => c.before > 0 && c.later === 0 && c.last <= 1000 && c.stopped && c.n === c.ok + c.silent && (c.killed || c.unknown === 0);
  const tell = (id: string, what: string, all: Awaited<ReturnType<typeof crowd>>[]) => result(id, all.every(fits),
    `${all.flatMap((c, i) => (fits(c) ? [] : `NOT AS REQUIRED, round ${i + 1}: ${JSON.stringify(c)}. `)).join('')}8 people save without a pause, then ${what}, ${all.length} times. ${all.reduce((n, c) => n + c.before, 0)} saves before. Of the saves begun after that, ${all.reduce((n, c) => n + c.later, 0)} were accepted. The last COMMIT came ${span(all.map((c) => c.last))} after it (below zero: before it), allowed are 1000 ms. Kept without an answer, because PPG had stopped: ${all.reduce((n, c) => n + c.silent, 0)}${all[0].killed ? ', and nobody wrote down which (LIMIT: a PPG that is ended by force writes nothing any more)' : `; PPG's record of the stop names ${all.reduce((n, c) => n + c.listed, 0)} saves, all of those among them: ${all.every((c) => c.unknown === 0)}`}`);
  await part('G2.crowd', async () => {
    for (const [id, e] of [['superuser', SUPERUSER], ['watcher', WATCHER], ['ppg', PPG]] as const) { const all = []; for (let i = 0; i < 4; i++) all.push(await crowd(`crowd ${id} ${i}`, e)); tell(`G2.crowd_${id}`, e[0], all); }
  });
  await part('G2.hangs', async () => {
    await t.killWatcher();
    const own = await hangingWatcher(t);
    const HANGS: Event = ['the watcher hangs for 4 s', () => own.hang(4000), async () => {}];
    try {
      long('G2.hangs', HANGS[0], await times(3, 3, HANGS));
      short('G2.hangs_short', HANGS[0], await times(3, 0.3, HANGS));
      const all = [];
      for (let i = 0; i < 4; i++) all.push(await crowd(`crowd hangs ${i}`, HANGS));
      tell('G2.crowd_hangs', HANGS[0], all);
    } finally { await own.close(); await t.newWatcher(); }
  });

  // ---------------------------------------------------------------- G3: the same before PPG has sent its COMMIT
  await part('G3', async () => {
    const all: string[] = [];
    let good = true;
    for (const [i, e] of [WATCHER, SUPERUSER, WATCHER, SUPERUSER].entries()) {
      const name = `before the COMMIT ${i}`;
      const p: Ppg = await fresh('G3');
      // Another connection is adding the same name and doesn't finish, so PPG's save has to wait in the middle of its work.
      await hand.query('BEGIN');
      await hand.query("SELECT set_config('ppg.session_token', $1, true)", [s.token()]);
      await hand.query('SELECT ppg_api.create_organization($1, $2, $3, $4, $5)', [name, nameKey(name), 'RW', null, 'alice@example.test']);
      const work = add(name);
      const there = await t.until(atWork("wait_event_type = 'Lock'"), 4000) !== null;
      await e[1](p);
      const r = await work;
      await hand.query('ROLLBACK');
      await sleep(1000);
      await e[2]();
      const { n } = await rows(name);
      if (!there || n || r.status !== 503 || r.error !== 'service_stopped') good = false;
      all.push(`${e[0]}: ${r.status} ${r.error}, ${n} kept`);
    }
    result('G3.before_the_commit', good, `a save of PPG's waits in the middle of its work when something happens: ${all.join('; ')}`);
  });

  // ---------------------------------------------------------------- G4: the guard refuses although nothing is wrong, because half a second is over
  await part('G4', async () => {
    const p: Ppg = await fresh('G4');
    const bob = await signIn('bob@example.test');
    const from = failures().length;
    /** Every save is late as long as the lock is held. always: until PPG has answered; otherwise only until the first refusal. */
    async function late<T>(work: () => Promise<T>, always = false) {
      const was = p.out.length;
      const n = () => refusals(p.out.slice(was));
      await hand.query(`SELECT pg_advisory_lock(${LATE})`);
      const going = work();
      if (!always) { const since = Date.now(); while (!n() && Date.now() - since < 5000) await sleep(2); await hand.query(`SELECT pg_advisory_unlock(${LATE})`); }
      const answer = await going;
      if (always) await hand.query(`SELECT pg_advisory_unlock(${LATE})`);
      await sleep(50);
      return { answer, n: n() };
    }
    const one = await late(() => add('late once'));
    const two = await late<string>(() => signIn('bob@example.test'));
    const three = await late(() => signOut(two.answer));
    const out = !await signedIn(two.answer);
    result('G4.once', one.answer.status === 201 && two.answer !== '' && three.answer.status === 204 && out && [one, two, three].every((x) => x.n === 1) && failures().length === from && p.code === null,
      `the guard refuses a save once, because it came 0.55 s after the question; PPG does it once more: a new Organization: ${one.answer.status}; a sign-in: ${two.answer ? 'done' : 'NOT DONE'}; a sign-out: ${three.answer.status}, the session has ended: ${out}. Refusals: ${[one, two, three].map((x) => x.n).join(', ')}. No false report of a failed sign-out: ${failures().length === from}`);
    const four = await late(() => add('late always'), true);
    const five = await late(() => signOut(bob), true);
    const still = await signedIn(bob);
    const lines = failures().slice(from); // the attempt to end the session, and how it went
    const line = lines.at(-1) ?? {};
    const then = [(await add('after that')).status, (await signOut(bob)).status];
    const goes = p.code === null;
    const [done, none] = [await rows('late once'), await rows('late always')];
    result('G4.twice', four.answer.status === 503 && four.answer.error === 'busy' && four.n === 1 && done.n === 1 && none.n === 0 && five.answer.status === 500 && /^Your session may still be open on the server/.test(five.answer.message ?? '') && still
      && lines.map((l: { event: string }) => l.event).join() === 'logout_end_attempt,logout_unconfirmed' && line.event === 'logout_unconfirmed' && line.session === 'not_ended' && line.cause === 'timeout' && then.join() === '201,204' && goes,
      `the guard refuses both tries. A new Organization: ${four.answer.status} "${four.answer.message}", kept: ${none.n}; of the one refused once: ${done.n}. A sign-out, all three steps refused twice: ${five.answer.status} "${five.answer.message}", and the session is really still open: ${still}. In the file: ${JSON.stringify(line)}. PPG goes on: ${goes}, and then the same works: ${then.join(', ')}`);
  });
  await hand!.end(); // from here on, PostgreSQL may have no connection of PPG's accounts after a stop

  // ---------------------------------------------------------------- G5: the guard is switched off, removed, emptied or missing on one table
  const WAY = /^guard\|.* could save without the guard/;
  const trigger = (t: string) => [`CREATE CONSTRAINT TRIGGER save_guard AFTER INSERT OR UPDATE OR DELETE ON ${t} DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ppg_guard.save_guard()`, `ALTER TABLE ${t} ENABLE ALWAYS TRIGGER save_guard`];
  await stops('G5.switched_off', 'A superuser switches the guard off on one table. The connection alone would stop PPG; the watcher names the gap too', () => over('ALTER TABLE ppg.units DISABLE TRIGGER save_guard'), () => over('ALTER TABLE ppg.units ENABLE ALWAYS TRIGGER save_guard'), WAY);
  await stops('G5.removed', 'A superuser removes it from one table', () => over('DROP TRIGGER save_guard ON ppg.units'), () => over(...trigger('ppg.units')), WAY);
  await stops('G5.emptied', 'A superuser replaces it with one that lets everything through', () => over("CREATE OR REPLACE FUNCTION ppg_guard.save_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS 'BEGIN RETURN NULL; END'"),
    () => over(/CREATE FUNCTION ppg_guard\.save_guard\(\)[\s\S]*?\$fn\$;/.exec(files.guard)![0].replace('CREATE FUNCTION', 'CREATE OR REPLACE FUNCTION')), /pg_proc\|ppg_guard\.save_guard/);
  await stops('G5.forgotten_table', 'A table is added that PPG may write, and the guard was forgotten', () => over('CREATE TABLE ppg.forgotten (a int)', 'GRANT INSERT ON ppg.forgotten TO ppg_app'), () => over('DROP TABLE ppg.forgotten'), WAY);
  await part('G5.no_start', async () => {
    const p: Ppg = await fresh('G5');
    await end(p); // an orderly end: without the gap, PPG could simply start again
    await over('DROP TRIGGER save_guard ON ppg.units');
    const no = await t.newBaseline('a gap').then(() => 'ACCEPTED', (e: Error) => e.message);
    const r = await refused(2);
    await over(...trigger('ppg.units'));
    result('G5.no_start', /could save without the guard/.test(no) && r.served === 0, `PPG is off, and the guard is missing on one table. The watcher accepts no such state: ${no}. 2 starts, ${r.served} served: ${r.why}`);
  });
  await part('G5.limit', async () => {
    await kill(await fresh('G5'));
    await sleep(1000); // until then a claim can still get through: rule 7 of Decision 1, measured in G7
    const change = "UPDATE ppg_identity.users SET display_name = 'changed by a superuser' WHERE email = 'bob@example.test'";
    const tryIt = (...texts: string[]) => over(...texts).then(() => 'saved', (e: Error) => e.message);
    const on = [await tryIt(change), await tryIt('BEGIN', change, ASKED, 'COMMIT')];
    const off = await tryIt('ALTER TABLE ppg_identity.users DISABLE TRIGGER save_guard', change, 'ALTER TABLE ppg_identity.users ENABLE ALWAYS TRIGGER save_guard');
    await t.until(() => t.now().findings.some((f: string) => /pg_trigger\|ppg_identity\.users/.test(f)), 15_000);
    record('G5.a_superuser', `LIMIT: the guard doesn't hold back a superuser. One second after PPG's end, with the guard on, a change by a superuser: ${on.join(', then, claiming to have asked: ')}. After switching it off: ${off}. The watcher reports that afterwards: ${t.now().findings.find((f: string) => /pg_trigger\|ppg_identity\.users/.test(f)) ?? 'NO'}`);
  });

  // ---------------------------------------------------------------- G7: the limits around a recovery. There is no way back here (M3 part 2), and PPG ends nobody's session
  await part('G7', async () => {
    const all: string[] = [];
    let good = true;
    /** One second after PPG's end, the limit of Decision 1 (rule 7), nothing may be saved any more. */
    const shut = async (when: string) => {
      await sleep(1000);
      const clear = await t.until(() => t.status().clear === true, 8000) !== null;
      const got = await both(bob);
      if (!clear || got.join() !== 'watcher_not_clear,watcher_not_clear') good = false;
      all.push(`${when}${clear ? '' : ' (THE WATCHER IS NOT CLEAR)'}: ${got.join(', ')}`);
    };
    let p: Ppg = await fresh('G7');
    const bob = await signIn('bob@example.test');
    const open = (await both(bob)).join(); // while PPG serves, only the ticket is missing. That the rest is right shows in pg-inflight-test.ts, where the same is saved with a ticket
    await SUPERUSER[1](p);
    await t.until(() => p.code === 3, 4000);
    await SUPERUSER[2]();
    const had = await sessions();
    await t.newBaseline('repaired');
    await shut('PPG has stopped, the difference is settled, no approval');
    const r = await refused(2);
    await shut('after 2 refused starts');
    await asApp(async (c: pg.Client) => {
      await c.query('SELECT pg_advisory_lock(7300119, ((extract(epoch FROM clock_timestamp()) * 1000)::bigint % 2147483647)::int)');
      await shut("PPG's own account takes the watcher's place");
    });
    p = await fresh('G7', true);
    await end(p);
    await shut('after an orderly end');
    p = await start();
    const again = (await add('after an orderly end')).status;
    const moment = Date.now();
    await kill(p);
    const then: { ms: number; how: string }[] = [];
    while (Date.now() - moment < 1500) then.push({ how: await direct('ppg_login', '', '', 'SELECT ppg_api.login_fail(NULL)', [], true), ms: Date.now() - moment });
    const shutAt = then.find((x) => x.how === 'watcher_not_clear')?.ms;
    result('G7.the_moment_after_a_crash', then.every((x) => /^(save_not_from_ppg|watcher_not_clear)$/.test(x.how)) && shutAt !== undefined && shutAt <= 1000, `PPG is ended by force, and the same program goes on trying, ${then.length} times in 1.5 s: none saved. From ${shutAt} ms after that on, nobody could save, whatever they show (watcher_not_clear); allowed are 1000 ms`);
    await shut('PPG was ended by force');
    const crash = await refused(2);
    await shut('after 2 more refused starts');
    result('G7.nothing_is_saved_while_ppg_does_not_serve', good && open === 'save_not_from_ppg,save_not_from_ppg' && r.served + crash.served === 0 && again === 201,
      `a program with PPG's passwords claims that it asked, with ppg_login and with ppg_app. While PPG serves: ${open}. Then: ${all.join('; ')}. Starts that served although none may: ${r.served + crash.served}. After an orderly end PPG starts and saves again: ${again}`);
    const wipe = 'DELETE FROM ppg_identity.sessions';
    const tried = [await direct('ppg_app', bob, '', wipe), await direct('ppg_login', '', '', wipe), await over('BEGIN', wipe, ASKED, 'COMMIT').then(() => 'DONE', (e: Error) => e.message)];
    const has = await sessions();
    result('G7.nobody_is_signed_out', has === had && tried.slice(0, 2).every((x) => /^permission denied/.test(x)), `open sessions after the first stop and after all of this: ${had}, ${has}. PPG's two accounts may not end all sessions: ${tried.slice(0, 2).join('; ')}`);
    record('G7.a_recovery_would_need', `for RVD-01, which stays open: while PPG is stopped and the guard is on, even a superuser who claims to have asked can't end all sessions: ${tried[2]}`);
  });

  // ---------------------------------------------------------------- G8: PPG's ticket stands nowhere
  await part('G8', async () => {
    const p: Ppg = await fresh('G8');
    const texts = new Set<string>();
    let on = true;
    // Everybody with the password of ppg_app may read the statements of all connections of ppg_app.
    const reader = asApp(async (c: pg.Client) => { let n = 0; while (on) { for (const r of (await c.query('SELECT query, application_name FROM pg_stat_activity')).rows) texts.add(`${r.query} ${r.application_name}`); n++; } return n; });
    const from = Date.now();
    let saved = 0;
    await Promise.all(Array.from({ length: 4 }, async (_, i) => { while (Date.now() - from < 5000) if ((await add(`ticket ${i} ${randomUUID()}`)).status === 201) saved++; }));
    on = false;
    const looks = await reader;
    const seen = [...texts].some((x) => x.includes('ppg.ticket'));
    const places = [['the statements that PostgreSQL shows to PPG\'s account', [...texts].join('\n')], ["PostgreSQL's log", readFileSync(t.x.options.log, 'utf8')], ["PPG's service record", readFileSync(t.place.service, 'utf8')],
      ["the watcher's record", readFileSync(join(t.x.watch, 'record.jsonl'), 'utf8')], ["the watcher's status", readFileSync(join(t.x.watch, 'status.json'), 'utf8')], ["PPG's own messages", p.out], ['the file of refused sign-outs', existsSync(s.failureFile) ? readFileSync(s.failureFile, 'utf8') : '']];
    const print = t.service().last.line as string;
    const uuids = new Set<string>();
    const holds = places.filter(([, text]) => (text.match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g) ?? []).some((u) => { uuids.add(u); return createHash('sha256').update(u).digest('hex') === print; })).map(([what]) => what);
    result('G8.the_ticket_stands_nowhere', /^[0-9a-f]{64}$/.test(print) && holds.length === 0 && seen && saved > 0 && uuids.size > 0 && p.code === null, `${saved} saves, and meanwhile ${looks} looks at all statements with PPG's own account. A text with the fingerprint of the ticket stands ${holds.length ? `IN ${holds.join(', ')}` : `in none of these: ${places.map(([what]) => what).join(', ')}`} (${uuids.size} texts of that form were compared)`);
  });

  // ---------------------------------------------------------------- G9: a very large save, many people, a long time
  /** people work for some seconds, each with the same pause. Gives how long everything took, and what was refused. */
  async function crowdAt(p: Ppg, people: number, seconds: number, pause: () => number, work: (i: number, n: number) => Promise<Reply>) {
    const [took, other, was, from]: [number[], string[], number, number] = [[], [], p.out.length, Date.now()];
    await Promise.all(Array.from({ length: people }, async (_, i) => {
      for (let n = 0; Date.now() - from < seconds * 1000 && p.code === null; n++) {
        const begin = performance.now();
        const r = await work(i, n);
        if ([200, 201, 204].includes(r.status)) took.push(performance.now() - begin); else other.push(`${r.status} ${r.error}`);
        const ms = pause();
        if (ms) await sleep(ms);
      }
    }));
    took.sort((a, b) => a - b);
    const at = (q: number) => Math.round(took[Math.min(took.length - 1, Math.floor(took.length * q))] ?? 0);
    return { done: took.length, middle: at(0.5), most: at(0.95), longest: at(1), refused: refusals(p.out.slice(was)), other: [...new Set(other)].map((o) => `${other.filter((x) => x === o).length} x ${o}`) };
  }
  const say = (c: Awaited<ReturnType<typeof crowdAt>>) => `${c.done} done, middle value ${c.middle} ms, 95 of 100 within ${c.most} ms, longest ${c.longest} ms; refused by the guard and tried again: ${c.refused}; told to the person: ${c.other.join(', ') || 'nothing'}`;
  const onlyBusy = (c: Awaited<ReturnType<typeof crowdAt>>) => c.other.every((o) => / 503 busy$/.test(o));
  await part('G9.large', async () => {
    // The largest save PPG has: after a sign-in it deletes up to 1000 sessions that have expired, in one transaction. The guard looks at each row.
    const ROWS = 10_000;
    await kill(await fresh('G9'));
    await over('ALTER TABLE ppg_identity.sessions DISABLE TRIGGER save_guard', `INSERT INTO ppg_identity.sessions (token_hash, user_id, created_at, expires_at)
      SELECT md5(i::text) || md5('x' || i), (SELECT id FROM ppg_identity.users WHERE email = 'bob@example.test'), now() - interval '2 hours', now() - interval '1 hour' FROM generate_series(1, ${ROWS}) i`,
      'ALTER TABLE ppg_identity.sessions ENABLE ALWAYS TRIGGER save_guard');
    const p: Ppg = await fresh('G9');
    const removed = () => [...p.out.matchAll(/^Expired sessions removed: (\d+)$/gm)].map((m) => Number(m[1]));
    const took: number[] = [];
    for (let i = 0; i < 30 && p.code === null && removed().reduce((a, b) => a + b, 0) < ROWS; i++) {
      const [n, failed] = [removed().length, p.out.match(/^Expired sessions were not removed/gm)?.length ?? 0];
      await signIn('bob@example.test');
      const begin = performance.now();
      await t.until(() => removed().length > n || (p.out.match(/^Expired sessions were not removed/gm)?.length ?? 0) > failed, 5000);
      took.push(Math.round(performance.now() - begin));
    }
    const lost = p.out.match(/^Expired sessions were not removed.*$/gm) ?? [];
    const sum = removed().reduce((a, b) => a + b, 0);
    const goes = p.code === null;
    await kill(p);
    const left = await asAdmin(async (c: pg.Client) => (await c.query('SELECT count(*)::int AS n FROM ppg_identity.sessions WHERE expires_at < now()')).rows[0].n);
    result('G9.the_largest_save', goes && sum === ROWS && left === 0 && removed().every((n) => n === 1000), `${ROWS} expired sessions, and somebody signs in again and again. PPG deletes them in saves of ${[...new Set(removed())].join(', ')} rows, its largest ones: ${removed().length} such saves, each over ${span(took)} after the answer to the sign-in. Refused by the guard and tried again: ${refusals(p.out)}; given up: ${lost.length}. Left: ${left}. PPG goes on: ${goes}`);
  });
  await part('G9.people', async () => {
    const PEOPLE = 24;
    const p: Ppg = await fresh('G9');
    const name = `people ${randomUUID()}`;
    const tokens = await Promise.all(Array.from({ length: PEOPLE }, () => signIn('admin@example.test')));
    let saved = 0;
    const org = async (i: number) => { const r: Reply = await ask('POST', '/api/organizations', { as: tokens[i], body: { name: `${name} ${randomUUID()}`, adminEmail: 'alice@example.test', country: 'RW', codeFormat: null } }); if (r.status === 201) saved++; return r; };
    const calm = await crowdAt(p, PEOPLE, 60, () => 1000 + Math.random() * 2000, (i, n) => (n % 2 ? org(i) : ask('GET', '/api/organizations', { as: tokens[i] })));
    const rush = await crowdAt(p, PEOPLE, 45, () => 0, org);
    const goes = p.code === null;
    await kill(p);
    const { n } = await rows(name);
    result('G9.many_people', tokens.every(Boolean) && goes && n === saved && onlyBusy(calm) && onlyBusy(rush), `${PEOPLE} people are signed in. One minute of work with pauses of 1 to 3 s, every second time a save: ${say(calm)}. Then 45 s in which all of them save without a pause: ${say(rush)}. Reported as saved: ${saved}; PostgreSQL holds ${n}. PPG goes on: ${goes}${goes ? '' : ` (${p.out.split('\n').find((l) => /stopped/.test(l))})`}`);
  });
  await part('G9.long', async () => {
    const MINUTES = Number(process.argv.includes('--minutes') ? process.argv[process.argv.indexOf('--minutes') + 1] : 5);
    const p: Ppg = await fresh('G9');
    const name = `long ${randomUUID()}`;
    const connected = () => asApp(async (c: pg.Client) => (await c.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE usename IN ('ppg_app', 'ppg_login', 'ppg_watch')")).rows[0].n as number);
    const [connections, tokens] = [await connected(), await Promise.all(Array.from({ length: 8 }, () => signIn('admin@example.test')))];
    let saved = 0;
    const org = async (i: number) => { const r: Reply = await ask('POST', '/api/organizations', { as: tokens[i], body: { name: `${name} ${randomUUID()}`, adminEmail: 'alice@example.test', country: 'RW', codeFormat: null } }); if (r.status === 201) saved++; return r; };
    const parts: string[] = [];
    let good = true;
    for (let from = 0; from < MINUTES && p.code === null; from += 5) {
      const c = await crowdAt(p, 8, Math.min(5, MINUTES - from) * 60, () => 1000 + Math.random() * 2000, (i, n) => (n % 2 ? org(i) : ask('GET', '/api/me', { as: tokens[i] })));
      good &&= onlyBusy(c);
      parts.push(`${from} to ${Math.min(from + 5, MINUTES)}: ${say(c)}`);
      console.log(`# ${parts.at(-1)}`);
    }
    const [goes, after] = [p.code === null, p.code === null ? await connected() : 0];
    await kill(p);
    const { n } = await rows(name);
    result('G9.a_long_time', goes && good && n === saved && after <= connections + 7, `8 people work for ${MINUTES} minutes with pauses of 1 to 3 s, every second time a save. By minutes: ${parts.join(' / ')}. Reported as saved: ${saved}; PostgreSQL holds ${n}. Connections of PPG and the watcher: ${connections} at the beginning, ${after} at the end. PPG goes on: ${goes}${goes ? '' : ` (${p.out.split('\n').find((l) => /stopped/.test(l))})`}`);
  });

  await kill(await start());
  await over('DROP FUNCTION public.test_late(), public.test_slow(), public.test_fail() CASCADE');
}

/** What the guard costs PPG, and how often it refuses a save although nothing is wrong. First without the guard, then with it, in one installation. */
export async function speed(t: Tools, s: Service) {
  const { result, record } = t.x;
  const { ask, signIn } = s;
  let code = 9000; // made-up codes
  let groups = 0;
  async function measure(what: string) {
    const p: Ppg = await s.fresh(what);
    const alice: string = await signIn('alice@example.test');
    const group = `speed ${++groups}`;
    const add = (codeFormat: string | null = null): Promise<Reply> => ask('POST', '/api/organizations', { body: { name: `${group} ${randomUUID()}`, adminEmail: 'alice@example.test', country: 'RW', codeFormat } });
    const A = (await add(FORMAT)).json.organization.id;
    const fcp = (): Promise<Reply> => ask('POST', `/api/organizations/${A}/units`, { as: alice, body: { name: `FCP ${randomUUID()}`, code: `RW${code++}` } });
    const saved = { organizations: 1, units: 0 };
    const lines: string[] = [];
    const judge: string[] = [];
    async function phase(name: string, people: number, seconds: number, pause: () => number, work: (i: number, n: number) => Promise<Reply>) {
      const [took, other]: [number[], string[]] = [[], []];
      const was = p.out.length;
      const from = Date.now();
      await Promise.all(Array.from({ length: people }, async (_, i) => {
        for (let n = 0; Date.now() - from < seconds * 1000 && p.code === null; n++) {
          const begin = performance.now();
          const r = await work(i, n);
          if ([200, 201, 204].includes(r.status)) took.push(performance.now() - begin); else other.push(`${r.status} ${r.error}`);
          const ms = pause();
          if (ms) await sleep(ms);
        }
      }));
      const spent = (Date.now() - from) / 1000;
      await sleep(100);
      const n = refusals(p.out.slice(was));
      took.sort((a, b) => a - b);
      const at = (q: number) => Math.round(took[Math.min(took.length - 1, Math.floor(took.length * q))] ?? 0);
      lines.push(`${name}: ${took.length} done, ${(took.length / spent).toFixed(1)} a second, middle value ${at(0.5)} ms, 95 of 100 within ${at(0.95)} ms, longest ${at(1)} ms; refused by the guard: ${n}, told to the person: ${other.length}${other.length ? ` (${[...new Set(other)].join(', ')})` : ''}`);
      if (p.code !== null) judge.push(`PPG STOPPED during "${name}": ${p.out.split('\n').find((l) => /stopped/.test(l))}`);
      if (other.some((o) => o !== '503 busy')) judge.push(`${name}: ${[...new Set(other)].join(', ')}`);
    }
    const org = async () => { const r = await add(); if (r.status === 201) saved.organizations++; return r; };
    const unit = async () => { const r = await fcp(); if (r.status === 201) saved.units++; return r; };
    await phase('one person adds Organizations', 1, 15, () => 0, org);
    let random = 7;
    const think = () => { random = (random * 16_807) % 2_147_483_647; return 500 + (random % 1000); }; // the same pauses in every run
    const visits = new Map<number, string>();
    await phase('daily work, 8 people with pauses of 0.5 to 1.5 s (open a page, add an Organization, add an FCP, sign in, sign out)', 8, 60, think, async (i, n) => {
      const step = (i + n) % 5;
      if (step === 0) return ask('GET', '/api/me');
      if (step === 1) return org();
      if (step === 2) return unit();
      const mine = visits.get(i);
      if (mine) { visits.delete(i); return ask('POST', '/api/logout', { as: mine }); }
      const r = await ask('POST', '/api/login', { as: '', body: { email: 'bob@example.test', password: PASSWORD } });
      if (r.json.token) visits.set(i, r.json.token);
      return r;
    });
    await phase('8 people add Organizations without a pause', 8, 60, () => 0, org);
    const goes = p.code === null;
    await s.kill(p);
    const held = await s.asAdmin(async (c: pg.Client) => (await c.query('SELECT (SELECT count(*)::int FROM ppg.organizations WHERE starts_with(name, $1)) AS organizations, (SELECT count(*)::int FROM ppg.units WHERE organization_id = $2) AS units', [`${group} `, A])).rows[0]);
    const exact = held.organizations === saved.organizations && held.units === saved.units;
    for (const l of lines) record('SPEED', `${what}: ${l}`);
    result(`SPEED.${what.replaceAll(' ', '_')}`, goes && exact && !judge.length, `PPG goes on: ${goes}. Reported as saved: ${saved.organizations} Organizations and ${saved.units} FCPs; PostgreSQL holds ${held.organizations} and ${held.units}${judge.length ? `. ${judge.join('; ')}` : ''}`);
  }

  // The watcher of this installation was started as for PPG itself (--inside), and the guard isn't there yet.
  const no = await t.newBaseline('no guard').then(() => 'ACCEPTED', (e: Error) => e.message);
  result('G6.the_guard_was_never_there', no !== 'ACCEPTED' && t.status().clear !== true, `the guard was never put into PPG's database: the watcher accepts no state there, so there is no approval and PPG can't start: ${no}`);
  await t.killWatcher();
  const own = await hangingWatcher(t); // a watcher that doesn't ask for the guard. Only a program can make one, for this comparison
  try { await measure('without the guard'); } finally { await own.close(); }
  const r = install(t.x, 'save_guard.sql', s.inside);
  if (r.status !== 0) throw new Error(`save_guard.sql: ${L.lastLine(r.stderr)}`);
  t.x.options.guarded = true;
  await t.newWatcher();
  await measure('with the guard');
}
