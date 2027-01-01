// Tests of the Product Owner's questions of 27 December 2026 about Decision 1:
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --slow-disk   what is still saved when the disk is slow or doesn't answer
//   The same with --damage                                                            the guard is switched off, changed, removed or bypassed; other changes; a stuck comparison
//   The same with --stopped                                                           a stopped PPG, the recovery, and new ways of saving
//
// PPG is played by the stand-in of pg-gate.ts, and by pg-front.ts once that has ended. These tests prove nothing about PPG itself.
// RECORD is something measured, on this PC and on that day; it is never a limit. Synthetic data only.
import { createHash } from 'node:crypto';
import { appendFileSync, chmodSync, closeSync, constants, existsSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import { people } from './pg-failsafe-test.ts';
import * as G from './pg-gate.ts';
import * as L from './pg-lifecycle.ts';
import type { Tools } from './pg-optionb-test.ts';

/** Works with a superuser's rights over PPG's own connection. So what is noticed is the change, not a superuser who signs in. */
const LEVER = async (c: pg.Client) => {
  for (const s of ['CREATE FUNCTION probe.as_superuser(text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN EXECUTE $1; END $$',
    'REVOKE ALL ON FUNCTION probe.as_superuser(text) FROM PUBLIC', 'GRANT EXECUTE ON FUNCTION probe.as_superuser(text) TO ppg_app']) await c.query(s);
};
const ENDING = "FROM pg_locks WHERE locktype = 'advisory' AND classid = 7300118 AND objid = 1 AND mode = 'ShareLock' AND granted";
const span = (x: number[]) => `${Math.round(Math.min(...x))} to ${Math.round(Math.max(...x))} ms`;

export async function slowDisk(t: Tools) {
  const { result, record } = t.x;
  const WAL = join(t.x.dataDir, 'pg_wal');
  const { post, round, appPw } = await people(t, LEVER);
  const app = () => t.superuser('ppg', {}, 'ppg_app', appPw) as Promise<pg.Client>;
  {
    // PostgreSQL gets some files ready for its next saves, so that this test can hold the next one.
    const c = await t.superuser('postgres');
    for (let i = 0; i < 10; i++) await c.query("SELECT pg_logical_emit_message(false, 'test', 'x'), pg_switch_wal()");
    await c.query('CHECKPOINT');
    await c.end();
  }
  const superuserLine = (from: number) => t.recordLines().slice(from).find((l: any) => l.findings.some((f: string) => f.startsWith('session|')));
  /** Asks again and again how many rows of a round everybody can see. asked: PostgreSQL's own clock, in milliseconds. */
  async function follow(name: string) {
    const c = await app();
    const seen: { asked: number; n: number }[] = [];
    let on = true;
    const all = (async () => { while (on) { seen.push((await c.query('SELECT (extract(epoch FROM statement_timestamp()) * 1000)::float8 AS asked, count(*)::int AS n FROM probe.rows WHERE round = $1', [name])).rows[0]); await sleep(5); } })();
    return async () => { on = false; await all; await c.end(); return seen; };
  }
  /** When the saves of a round entered their last step, by PostgreSQL's own clock, and the time of a line of the watcher's record. */
  async function entered(name: string, line?: { server: string }) {
    const c = await app();
    const r = (await c.query(`SELECT array_agg(xmin::text ORDER BY xmin::text) AS ids, (extract(epoch FROM max(pg_xact_commit_timestamp(xmin))) * 1000)::float8 AS last,
      (extract(epoch FROM $2::timestamptz) * 1000)::float8 AS look FROM probe.rows WHERE round = $1`, [name, line?.server || null])).rows[0];
    await c.end();
    return { ids: (r.ids ?? []) as string[], last: r.last as number, look: r.look as number };
  }
  /** 6 saves at the same moment, while another program holds the file into which PostgreSQL has to write them. The server has 17 places, and the watcher needs 8 of them. */
  async function held(name: string) {
    const c = await app();
    const savers = await Promise.all(Array.from({ length: 6 }, () => app()));
    for (const s of savers) { await s.query('BEGIN'); await s.query('INSERT INTO probe.rows (round) VALUES ($1)', [name]); }
    const now = (await c.query('SELECT pg_walfile_name(pg_current_wal_insert_lsn()) AS f')).rows[0].f;
    const files = readdirSync(WAL).filter((f) => /^[0-9A-F]{24}$/.test(f)).sort();
    const next = files[files.indexOf(now) + 1];
    if (!next) throw new Error('PostgreSQL has no file ready for its next saves');
    const file = openSync(join(WAL, next), constants.O_RDWR | 0x10000000); // for this program alone, as a virus scanner or a backup might hold it
    await c.query("SELECT probe.as_superuser('SELECT pg_switch_wal()')");
    await Promise.all(savers.map((s) => s.query(G.asked(ppg.out))));
    const from = Date.now();
    const how = Promise.all(savers.map((s) => s.query('COMMIT').then(() => 'saved', (e: Error) => e.message)));
    await sleep(150);
    const waiting = async () => (await c.query(`SELECT count(*)::int AS n ${ENDING}`)).rows[0].n as number;
    /** The disk answers again. */
    const release = async () => { closeSync(file); const x = await how; await sleep(700); for (const s of [...savers, c]) await s.end().catch(() => {}); return x; };
    return { from, waiting, release, stuck: await waiting() };
  }
  const listed = (how: RegExp) => ((t.now().saves ?? []) as string[]).filter((x) => how.test(x)).map((x) => x.match(/transaction (\d+)/)![1]).sort();

  // ---------------------------------------------------------------- the disk doesn't answer for 3 seconds, and 6 saves wait for it
  let ppg = await t.recover('first');
  {
    const lines: string[] = [];
    const late: number[] = [];
    let good = true;
    let kept = 0;
    for (let i = 0; i < 3; i++) {
      const name = `disk ${i}`;
      const from = t.recordLines().length;
      const following = await follow(name);
      const h = await held(name);
      const guest = await t.superuser('ppg');
      await t.until(() => superuserLine(from), 5000);
      await t.until(() => ppg.code !== null, 5000);
      const ended = (await guest.query(`SELECT count(pg_terminate_backend(pid))::int AS n ${ENDING}`)).rows[0].n;
      const off = await guest.query("SET lock_timeout = '300ms'; ALTER TABLE probe.rows DISABLE TRIGGER save_guard").then(() => 'done', (e: Error) => e.message);
      await sleep(Math.max(0, h.from + 3000 - Date.now()));
      const still = await h.waiting();
      const named = listed(/not over yet$/);
      await h.release();
      const seen = await following();
      const e = await entered(name, superuserLine(from));
      const visible = seen.find((s) => s.n === e.ids.length)!.asked;
      late.push(visible - e.look);
      kept += e.ids.length;
      if (h.stuck < 2 || still !== h.stuck || ended !== h.stuck || !/lock timeout/.test(off) || ppg.code !== 3 || named.join() !== e.ids.join() || listed(/saved$/).join() !== e.ids.join()) good = false;
      lines.push(`${h.stuck} waited at the same moment; told to end by the superuser: ${ended}, still there afterwards: ${still}; switching the guard off: ${off}; listed as not over: ${named.length}, later as saved: ${listed(/saved$/).length}; rows kept: ${e.ids.length}`);
      await guest.end();
      ppg = await t.recover();
    }
    result('SD.unfinished_saves_are_listed', good, `the disk doesn't answer for 3 s while 6 saves are in PostgreSQL's last step, and a superuser signs in, 3 times. The numbers in the watcher's record are those of the rows that were kept: ${lines.join(' / ')}`);
    record('SD.kept_after_a_detection', `${kept} of 18 saves became permanent ${span(late)} AFTER the look that found the superuser, because the disk answered only then. It would have been later with a slower disk`);
  }
  {
    // Nobody signs in. PPG stops all the same, and it can't come back while a save isn't over.
    const h = await held('unfinished');
    const ms = await t.until(() => ppg.code !== null, 5000);
    const why = t.service().last?.reasons?.join(' / ');
    const sha = await t.propose('some saves are not over yet');
    await t.until(() => t.status().baseline === sha && t.status().at, 12_000); // the watcher has compared everything with it
    const no = G.approve(t.place, t.approval('recovery'));
    const early = (await t.startPpg()).code;
    const still = await h.waiting();
    const names = listed(/not over yet$/).length;
    const open = Date.now() - h.from;
    await h.release();
    const clear = await t.until(() => t.status().clear && !listed(/not over yet$/).length, 15_000);
    const yes = G.approve(t.place, t.approval('recovery'));
    ppg = await t.startPpg();
    result('SD.no_recovery_while_a_save_is_unfinished', ms !== null && no !== null && early === 4 && still > 1 && names === still && clear !== null && yes === null && await t.answers(ppg),
      `the disk doesn't answer, and nobody signs in: PPG stops after ${ms} ms (${why}). A new baseline was approved meanwhile, and ${still} saves were still not over: approval refused (${no}), start refused. ${open} ms after the saves were sent the disk answers: approval and start work`);
    const log = readFileSync(t.x.options.log, 'utf8').match(/could not open file "pg_wal[^\n]*sharing violation[^\n]*|Continuing to retry[^\n]*|You might have antivirus[^\n]*/g) ?? [];
    record('SD.what_postgresql_does_meanwhile', `it tries again and again. Its log says after 5 s: ${log.join(' / ') || 'nothing (the wait was too short)'}`);
  }
  {
    // The watcher is gone, too.
    const h = await held('without a watcher');
    await t.killWatcher();
    await t.until(() => ppg.code !== null, 5000);
    await t.newWatcher();
    await t.until(() => listed(/not over yet$/).length > 0, 5000);
    const [still, names] = [await h.waiting(), listed(/not over yet$/).length];
    await h.release();
    const e = await entered('without a watcher');
    result('SD.a_new_watcher_lists_them', still > 1 && names === still && listed(/saved$/).join() === e.ids.join(), `the watcher is ended by force while ${h.stuck} saves wait for the disk, and a new one is started: it lists the ${names} that are still not over, and later all as saved`);
    ppg = await t.recover();
    const g = await held('nobody there');
    await t.killWatcher();
    await t.until(() => ppg.code !== null, 5000);
    const last = Date.parse(t.status().glance ?? '');
    await g.release();
    await t.newWatcher();
    await sleep(1500);
    const x = await entered('nobody there');
    record('SD.nobody_lists_them_without_a_watcher', `the same, but the disk answers before a watcher is back: ${x.ids.length} rows kept, ${(t.now().saves ?? []).length} listed. What still shows them is their time: the last of them entered its last step ${Math.round(x.last - last)} ms after the last look that was finished`);
    ppg = await t.recover();
  }

  t.x.mark();
  // ---------------------------------------------------------------- every write to the disk takes at least a tenth of a second
  const quick: number[] = [];
  for (let i = 0; i < 20; i++) { const s = performance.now(); if (await post(ppg, 'round=quick')) quick.push(performance.now() - s); }
  await t.sql('ALTER SYSTEM SET commit_delay = 100000', 'ALTER SYSTEM SET commit_siblings = 0', 'SELECT pg_reload_conf()');
  await t.until(() => ppg.code !== null, 5000);
  ppg = await t.recover();
  const slow: number[] = [];
  for (let i = 0; i < 20; i++) { const s = performance.now(); if (await post(ppg, 'round=slow')) slow.push(performance.now() - s); }
  {
    const all = [];
    let [later, n] = [0, 0];
    const ahead: number[] = [];
    for (let i = 0; i < 5; i++) {
      const name = `delay ${i}`;
      const from = t.recordLines().length;
      const following = await follow(name);
      let guest: any;
      const r = await round(ppg, name, async () => { guest = await t.superuser('postgres'); return Date.now(); });
      const seen = await following();
      const e = await entered(name, superuserLine(from));
      later += seen.at(-1)!.n - seen.find((s) => s.asked > e.look)!.n;
      n += e.ids.length;
      ahead.push(e.look - e.last);
      all.push(r);
      await guest.end();
      ppg = await t.recover();
    }
    result('SD.nothing_after_a_detection', later === 0 && n > 0 && all.every((r) => r.stopped && r.accepted === 0 && r.before > 0), `every write to the disk takes at least 0.1 s, 8 people save (one save takes ${Math.round(slow.sort((a, b) => a - b)[10])} ms instead of ${Math.round(quick.sort((a, b) => a - b)[10])} ms), and a superuser signs in, 5 times: `
      + `${n} rows kept. The first count that was asked after the look which found the superuser showed all of them (missing there: ${later}). That look waited for them: the last save entered its last step ${span(ahead)} before the look`);
  }
  {
    const [last, shown]: number[][] = [[], []];
    let good = true;
    for (let i = 0; i < 5; i++) {
      const name = `delay, gone ${i}`;
      const following = await follow(name);
      const r = await round(ppg, name, t.watcherExit);
      const seen = await following();
      const e = await entered(name);
      last.push(e.last - r.moment);
      shown.push(seen.find((s) => s.n === e.ids.length)!.asked - r.moment);
      good &&= r.stopped && r.accepted === 0 && r.before > 0;
      await t.newWatcher();
      ppg = await t.recover();
    }
    result('SD.at_most_a_second_after_the_watcher', good && last.every((x) => x <= 1000), `the same, and the watcher is ended by force, 5 times: the last save entered its last step ${span(last)} after that (enforced: 1000 ms)`);
    record('SD.visible_after_the_watcher', `and was visible ${span(shown)} after that. For this second time there is no limit`);
  }
}

export async function damage(t: Tools) {
  const { result, record } = t.x;
  // Two rights that ppg_app has only here: to make a database, and to read the server's folder, by which the lifecycle module knows a throwaway server.
  const { post, saved, round, appPw } = await people(t, async (c) => { await LEVER(c); await c.query('ALTER ROLE ppg_app CREATEDB'); await c.query('GRANT pg_read_all_settings TO ppg_app WITH INHERIT TRUE'); });
  const s = await t.superuser('ppg');
  const fn: string = (await s.query("SELECT pg_get_functiondef('ppg_guard.save_guard()'::regprocedure) AS f")).rows[0].f;
  await s.end();
  const own = await t.superuser('ppg', {}, 'ppg_app', appPw);
  await own.query('SET statement_timeout = 0; SET idle_in_transaction_session_timeout = 0; SET transaction_timeout = 0');
  const as = async (...texts: string[]) => { for (const x of texts) await own.query('SELECT probe.as_superuser($1)', [x]); };
  const newDatabase = (change: 'create_empty' | 'drop') => L.disposableChange(own, async () => L.tierCProblem(await L.facts(own), { dataDir: t.x.dataDir, serverStartedAfter: t.x.startedAfter() }), change, 'new_database');
  type Step = string[] | (() => unknown);
  const make = async (x: Step) => (typeof x === 'function' ? x() : as(...x));
  let ppg = await t.recover('first');
  const AUTO = join(t.x.dataDir, 'postgresql.auto.conf');
  const auto = readFileSync(AUTO, 'utf8');

  const [OFF, ON] = ['ALTER TABLE probe.rows DISABLE TRIGGER save_guard', 'ALTER TABLE probe.rows ENABLE ALWAYS TRIGGER save_guard'];
  const [T, F] = [/^in ppg\|pg_trigger\|probe\.rows/, /^in ppg\|pg_proc\|ppg_guard\.save_guard\(\)/];
  const cases: [string, string, Step, Step, RegExp, number?][] = [
    ['switched_off', "A table's guard is switched off", [OFF], [ON], T],
    ['switched_off_and_on', 'It is switched off and on again', [OFF, ON], [], /^in ppg\|pg_trigger\|probe\.rows .*written again/],
    ['only_for_ordinary_sessions', 'It is switched on in the weaker way', ['ALTER TABLE probe.rows ENABLE TRIGGER save_guard'], [ON], T],
    ['removed', 'It is removed from the table', ['DROP TRIGGER save_guard ON probe.rows'], ['CREATE CONSTRAINT TRIGGER save_guard AFTER INSERT OR UPDATE OR DELETE ON probe.rows DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ppg_guard.save_guard()', ON], /^in ppg\|pg_trigger\|probe\.rows .*: gone/],
    ['replaced', 'Its function is replaced by an empty one', [fn.replace(/\$fn\$[\s\S]*\$fn\$|\$function\$[\s\S]*\$function\$/, () => '$x$ BEGIN RETURN NULL; END $x$')], [fn], F],
    ['text_changed', "The text of its function is changed directly in PostgreSQL's own list", ["UPDATE pg_catalog.pg_proc SET prosrc = 'BEGIN RETURN NULL; END' WHERE oid = 'ppg_guard.save_guard()'::regprocedure"], [fn], F],
    ['rights_of_the_function', 'Everybody may run its function', ['GRANT EXECUTE ON FUNCTION ppg_guard.save_guard() TO PUBLIC'], ['REVOKE ALL ON FUNCTION ppg_guard.save_guard() FROM PUBLIC'], F],
    ['owner_of_the_function', "Its function is given to PPG's own account", ['ALTER FUNCTION ppg_guard.save_guard() OWNER TO ppg_app'], ['ALTER FUNCTION ppg_guard.save_guard() OWNER TO ppg_owner'], F],
    ['owner_of_the_table', "The table is given to PPG's own account, which may then switch the guard off", ['ALTER TABLE probe.rows OWNER TO ppg_app'], ['ALTER TABLE probe.rows OWNER TO postgres', 'GRANT SELECT, INSERT, UPDATE, DELETE ON probe.rows TO ppg_app'], /^in ppg\|pg_class\|probe\.rows/],
    ['another_account', 'Another account may write a table without the guard', ['GRANT USAGE ON SCHEMA probe TO ppg_backup', 'GRANT INSERT ON probe.unguarded TO ppg_backup'], ['REVOKE INSERT ON probe.unguarded FROM ppg_backup', 'REVOKE USAGE ON SCHEMA probe FROM ppg_backup'], /^in ppg\|pg_class\|probe\.unguarded/],
    ['new_account', 'A new account is made', ['CREATE ROLE writer LOGIN'], ['DROP ROLE writer'], /^role\|writer: not in/],
    ['account_for_a_second', 'A new account is made, and removed a second later', ['CREATE ROLE passer_by LOGIN'], [], /^change\|accounts: |^role\|passer_by/, 1000],
    // Not the guard, but the other events that Decision 1 names.
    ['new_database', 'A new database is made', () => newDatabase('create_empty'), () => newDatabase('drop'), /^database\|new_database: not an expected/],
    ['setting_for_every_account', 'A setting is changed for every account', ["ALTER ROLE ALL SET statement_timeout = '1h'"], ['ALTER ROLE ALL RESET statement_timeout'], /^role settings\|every account/],
    ['settings_file', "A setting is written into the server's settings file", () => appendFileSync(AUTO, "log_statement = 'none'\n"), () => writeFileSync(AUTO, auto), /^file\|postgresql\.auto\.conf/],
  ];
  for (const [id, what, change, undo, expect, stay] of cases) {
    const r = await round(ppg, id, async () => { await make(change); const at = Date.now(); if (stay) { await sleep(stay); await as('DROP ROLE passer_by'); } return at; });
    const why = t.service().last.reasons as string[];
    const kept = await saved(id, r.moment);
    const start = (await t.startPpg()).code;
    const hit = () => t.now().findings.find((x: string) => expect.test(x));
    await t.until(hit, 15_000);
    result(`GD.${id}`, r.stopped && r.before > 0 && r.accepted === 0 && kept.later === 0 && start === 4 && !!hit(), `${what} while 8 people save, not by a superuser who signs in. Before: ${r.before} saves accepted. Afterwards: ${r.tried} tries, ${r.accepted} accepted, ${kept.later} rows written; `
      + `the last save entered its last step ${kept.last} ms and PPG stopped ${r.ended} ms after that moment, because of: ${why[1] ?? why[0]}. A new start is refused: ${start === 4}. The complete comparison says: ${hit()}`);
    await make(undo);
    ppg = await t.recover();
  }
  {
    // The complete comparison really gets stuck: somebody keeps a list locked that only it reads. The quick looks go on, and so do 8 people.
    // After 14 s the watcher isn't clear any more, and PPG itself refuses an answer whose comparison is older. Either may come first.
    const r = await round(ppg, 'stuck', async () => { await own.query('BEGIN'); await as('LOCK TABLE pg_catalog.pg_shdescription IN ACCESS EXCLUSIVE MODE'); await sleep(4000); return Date.now(); });
    const compared = Date.parse(t.status().at ?? '');
    const why = t.service().last.reasons as string[];
    await own.query('ROLLBACK');
    const { last } = await saved('stuck', compared);
    result('GD.the_comparison_hangs', r.stopped && last !== null && last > 10_000 && last <= 15_000 && why.some((x) => /wasn't compared for 14 s|the watcher's last look isn't current \(14\d{3} ms\)/.test(x)), `the complete comparison is stuck, the quick looks go on, and 8 people save. Counted from the beginning of the last complete comparison: `
      + `the last save entered its last step after ${last} ms (enforced: 15000 ms), and PPG stopped after ${r.moment + r.ended - compared} ms, because of: ${why[1] ?? why[0]}`);
    ppg = await t.recover();
  }
  {
    let n = 0;
    for (let i = 0; i < 20; i++) {
      const from = t.recordLines().length;
      await as('CREATE ROLE passer_by');
      await as('DROP ROLE passer_by');
      await sleep(400 + 13 * i);
      if (t.recordLines().slice(from).some((l: any) => l.unjudged.some((x: string) => x.startsWith('written|accounts')))) n++;
    }
    record('GD.made_and_removed_at_once', `an account is made and removed again at once, 20 times, while nobody uses PPG: noticed ${n} of 20. What comes and goes between two quick looks leaves nothing to see`);
    if (ppg.code !== null) ppg = await t.recover();
  }
  {
    // The guard never answers: a connection with PPG's own account keeps the lock that every save needs.
    const r = await round(ppg, 'waits', async () => { await own.query('SELECT pg_advisory_lock(7300118, 1)'); return Date.now(); });
    const why = t.service().last.reasons as string[];
    const start = (await t.startPpg()).code;
    await own.query('SELECT pg_advisory_unlock(7300118, 1)');
    const kept = await saved('waits', r.moment);
    result('GD.the_guard_never_answers', r.stopped && r.before > 0 && r.accepted === 0 && kept.later === 0 && start === 4, `a connection with PPG's own account keeps the lock that the guard needs, while 8 people save. Before: ${r.before} saves accepted. Afterwards: ${r.tried} tries, ${r.accepted} accepted, ${kept.later} rows written; `
      + `the last save entered its last step ${kept.last} ms and PPG stopped ${r.ended} ms after that moment, because of: ${why.join(' / ')}. A new start is refused: ${start === 4}`);
    ppg = await t.recover();
  }
  {
    // The guard was taken away between PPG's clean answer and its COMMIT. Then only PPG's own limit is left.
    const send = (how: string, n: number) => Array.from({ length: n }, (_, i) => post(ppg, `round=${encodeURIComponent(`end:3:${how} ${i}`)}&unguarded${how === 'own' ? '=own' : ''}`));
    const ok = await Promise.all([...send('own', 5), ...send('none', 2)]);
    await sleep(500);
    const n = (await own.query("SELECT count(*) FILTER (WHERE round LIKE '%own%')::int AS own, count(*) FILTER (WHERE round LIKE '%none%')::int AS none FROM probe.unguarded")).rows[0];
    result('GD.ppgs_own_limit', !ok.slice(0, 5).includes(true) && n.own === 0 && n.none === 2 && ppg.code === null, `a table without the guard, and a COMMIT that takes 3 s: with the second that PPG itself gives every save, ${n.own} of 5 kept; without it, ${n.none} of 2`);
  }
  {
    // The guard refuses everything, although the watcher is clean: here because every save takes too long.
    const slow = async (n: number) => (await Promise.all(Array.from({ length: n }, (_, i) => post(ppg, `round=${encodeURIComponent(`end:0.7:refused ${i}`)}`)))).filter(Boolean).length;
    let accepted = await slow(19);
    const between = await post(ppg, 'round=between');
    accepted += await slow(19);
    const runs = ppg.code === null;
    accepted += await slow(1);
    await t.until(() => ppg.code !== null, 3000);
    result('GD.the_guard_refuses_everything', accepted === 0 && between && runs && ppg.code === 3 && /refused 20 saves in a row/.test(t.service().last.reasons[0]), `19 refused saves, one that goes through, 19 refused ones: PPG goes on: ${runs}. One more: PPG stops: ${t.service().last.reasons[0]}. Accepted of the 39: ${accepted}`);
  }
  await own.end();
}

export async function stopped(t: Tools) {
  const { result, record } = t.x;
  const FAILURES = join(t.x.root, 'service', 'failures.jsonl');
  const failures = () => (existsSync(FAILURES) ? readFileSync(FAILURES, 'utf8').trimEnd().split('\n').map((l) => JSON.parse(l)) : []);
  await t.sql('ALTER SYSTEM SET autovacuum = off'); // so that nobody but this test uses transaction numbers
  const { appPw } = await people(t, async (c) => {
    const { id } = (await c.query("INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin) VALUES ('stopped@example.test', 'stopped', 'not-a-hash', false) RETURNING id")).rows[0];
    await c.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) SELECT md5(i::text) || md5(i::text), $1, now() + interval '3 hours' FROM generate_series(1, 3) i", [id]);
  }, false);
  const ready = async (kind: string) => { await t.newBaseline(kind); const no = G.approve(t.place, t.approval(kind)); if (no) throw new Error(`the approval was refused: ${no}`); };
  /** PPG with the program in front of it that still answers when PPG has ended. */
  async function open() {
    const f = t.child('pg-front.ts', '--count-for', '3');
    await t.until(() => /^OPEN \d+/m.test(f.out) && /^(SERVING|REFUSED)/m.test(f.out), 20_000);
    const port = Number(f.out.match(/^OPEN (\d+)/m)![1]);
    const ask = async (path: string, method = 'GET', token = '') => {
      const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(5000) });
      const text = await r.text();
      return { status: r.status, text, error: text.startsWith('{') ? JSON.parse(text).error as string | undefined : undefined };
    };
    return Object.assign(f, { ask });
  }
  const TOKEN = 'a-made-up-token-of-this-test';
  const NOT_OUT = 'You were not signed out on the server, because PPG has stopped. This device has forgotten your sign-in.';

  // ---------------------------------------------------------------- PPG serves, and stops while a sign-out is under way
  await ready('first');
  let f = await open();
  result('ST.serves_with_every_way_guarded', (await f.ask('/')).status === 200 && (await f.ask('/write?round=front', 'POST')).status === 200 && (await f.ask('/logout', 'POST', TOKEN)).status === 200 && failures().length === 0,
    'the approved migrations with the guard, and a watcher that is never clear while a way around the guard is known (--guarded): PPG serves, and nothing stands in the file of refused sign-outs');
  const under = f.ask('/logout?hold=1500', 'POST', TOKEN);
  await sleep(400);
  const guest = await t.superuser('ppg');
  const cut = await under;
  await t.until(() => /^STOPPED/m.test(f.out), 5000);
  const first = failures();
  result('ST.a_sign_out_under_way', cut.status === 503 && cut.error === 'not_confirmed' && first.length === 1 && first[0].event === 'logout_unidentified' && first[0].session === 'unknown', `PPG stopped while it worked on a sign-out. The answer: ${cut.text}. Written down: ${JSON.stringify(first[0])}`);
  const reasons = t.service().last;
  result('ST.why_it_stopped', reasons.kind === 'stopped' && reasons.reasons.some((x: string) => x.includes('a superuser connection')), `written by PPG itself into its service record, a file outside the database: ${reasons.reasons.join(' / ')}`);
  await sleep(3500); // the counting time of that first one is over; there was no second

  // ---------------------------------------------------------------- 500 requests to a stopped PPG
  const count = async () => (await guest.query("SELECT pg_snapshot_xmax(pg_current_snapshot())::text AS next, (SELECT count(*) FROM pg_stat_activity WHERE usename = 'ppg_app') AS n")).rows[0];
  const logged = () => (readFileSync(t.x.options.log, 'utf8').match(/connection authorized: user=ppg_app /g) ?? []).length;
  const before = [await count(), logged(), readFileSync(t.place.service, 'utf8')] as const;
  const one = await f.ask('/logout', 'POST', TOKEN);
  const atOnce = failures().at(-1);
  const nobody = await f.ask('/logout', 'POST');
  const answers = new Map<string, number>();
  await Promise.all(Array.from({ length: 499 }, async (_, i) => {
    const r = i % 5 < 2 ? await f.ask('/logout', 'POST', TOKEN) : i % 5 < 4 ? await f.ask('/write?round=stopped', 'POST') : await f.ask('/');
    const k = `${r.status} ${r.error}`;
    answers.set(k, (answers.get(k) ?? 0) + 1);
  }));
  await sleep(3500);
  const after = [await count(), logged(), readFileSync(t.place.service, 'utf8')] as const;
  const total = failures().at(-1);
  const rows = (await guest.query("SELECT count(*)::int AS n FROM probe.rows WHERE round = 'stopped'")).rows[0].n;
  result('ST.nothing_reaches_the_database', JSON.stringify(before) === JSON.stringify(after) && before[0].n === '0' && rows === 0 && [...answers.keys()].join() === '503 service_stopped',
    `500 requests to the stopped PPG (201 sign-outs, 200 saves, 99 reads): ${[...answers].map(([k, n]) => `${n + 1} x ${k}`).join(', ')}. Connections of PPG's account: ${before[0].n} before, ${after[0].n} after, and ${after[1] - before[1]} new ones in the server's log. Transaction numbers PostgreSQL gave out in that time: ${Number(after[0].next) - Number(before[0].next)}. Nothing was added to the service record`);
  result('ST.refused_sign_outs_are_counted', one.status === 503 && JSON.parse(one.text).message === NOT_OUT && atOnce.event === 'logout_unidentified' && atOnce.session === 'not_ended' && atOnce.cause === 'service_stopped' && nobody.status === 401
    && total.event === 'logout_unidentified_total' && total.count === 200 && failures().length === 3, `the user is told: ${JSON.parse(one.text).message} The first one has a line at once: ${JSON.stringify(atOnce)}. The 200 further ones, when the counting time was over (3 s here, 10 minutes for real): ${JSON.stringify(total)}. A request without a sign-in: ${nobody.status}, not counted`);

  // ---------------------------------------------------------------- the file can't be written, a restart by a script, an orderly end
  chmodSync(FAILURES, 0o444);
  const unwritten = await f.ask('/logout', 'POST', TOKEN);
  const lines = failures().length;
  chmodSync(FAILURES, 0o666);
  const again = await f.ask('/logout', 'POST', TOKEN);
  result('ST.the_file_cannot_be_written', unwritten.text === one.text && lines === 3 && /^SECURITY a refused sign-out/m.test(f.out) && again.text === one.text && failures().length === 4, `the user gets the same true answer, PPG stays stopped, the program writes a line for the operator (SECURITY), and the next sign-out is written down again`);
  for (let i = 0; i < 5; i++) await f.ask('/logout', 'POST', TOKEN);
  f.proc.stdin.write('end\n');
  await t.until(() => f.code !== null, 5000);
  const atEnd = failures().at(-1);
  const chain = readFileSync(FAILURES, 'utf8').trimEnd().split('\n').every((l, i, all) => JSON.parse(l).previous === (i ? createHash('sha256').update(all[i - 1]).digest('hex') : null));
  result('ST.the_rest_is_written_at_the_end', f.code === 0 && atEnd.event === 'logout_unidentified_total' && atEnd.count === 5 && chain, `an orderly end before the counting time is over: ${JSON.stringify(atEnd)}. The chain of the ${failures().length} lines fits: ${chain}`);
  f = await open();
  const restarted = [await f.ask('/'), await f.ask('/write?round=stopped', 'POST'), await f.ask('/logout', 'POST', TOKEN)];
  result('ST.a_restart_changes_nothing', /^REFUSED/m.test(f.out) && restarted.every((r) => r.error === 'service_stopped'), `started again by hand: ${f.out.match(/^REFUSED.*/m)?.[0]}; every request gets service_stopped`);

  // ---------------------------------------------------------------- the one table that is written in a recovery: every session is ended, by the operator
  {
    const other = await t.superuser('ppg');
    const say = (c: pg.Client, ...texts: string[]) => texts.reduce((p, x) => p.then(() => c.query(x)), Promise.resolve() as Promise<unknown>).then(() => 'saved', async (e: Error) => { await c.query('ROLLBACK').catch(() => {}); return e.message; });
    const DELETE = 'DELETE FROM ppg_identity.sessions';
    const plain = [await say(guest, DELETE), await say(guest, 'BEGIN', DELETE, G.asked(f.out), 'COMMIT')];
    await guest.query('BEGIN');
    await guest.query('ALTER TABLE ppg_identity.sessions DISABLE TRIGGER save_guard');
    const gone = (await guest.query(DELETE)).rowCount;
    await other.query("SET lock_timeout = '300ms'");
    const NEW = "INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) SELECT md5('x') || md5('y'), id, now() + interval '1 hour' FROM ppg_identity.users";
    const meanwhile = await say(other, NEW);
    await guest.query('ALTER TABLE ppg_identity.sessions ENABLE ALWAYS TRIGGER save_guard');
    await guest.query('COMMIT');
    const then = [await say(other, NEW), await say(other, 'BEGIN', NEW, G.asked(f.out), 'COMMIT')];
    const left = (await other.query('SELECT count(*)::int AS n FROM ppg_identity.sessions')).rows[0].n;
    const missing = (await other.query('SELECT count(*)::int AS n FROM ppg_guard.ways_around')).rows[0].n;
    await other.end();
    const seen = await t.until(() => t.now().findings.some((x: string) => /^in ppg\|pg_trigger\|ppg_identity\.sessions/.test(x)), 15_000);
    result('ST.all_sessions_are_ended_in_a_recovery', plain.join() === 'save_not_checked,watcher_not_clear' && gone === 3 && /lock timeout/.test(meanwhile) && then.join() === 'save_not_checked,watcher_not_clear' && left === 0 && missing === 0 && seen !== null,
      `by the operator, as superuser, with PPG ended. Without switching the guard off: ${plain.join(', ')}. In one transaction (guard off, delete, guard on): ${gone} sessions ended. A new session at the same moment: ${meanwhile}; right after it: ${then.join(', ')}. Sessions left: ${left}. Ways around the guard: ${missing}. The watcher reports it for the review: ${t.now().findings.find((x: string) => x.includes('ppg_identity.sessions'))}`);
  }

  // ---------------------------------------------------------------- a new way of saving that bypasses the guard
  {
    const DEFINER = 'LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$ BEGIN';
    const TABLE = 'CREATE TABLE ppg.new_table (a int, b int)';
    const ways: [string, string[]][] = [
      ['a new table', [TABLE, 'GRANT INSERT ON ppg.new_table TO ppg_app']], ['one column of it', [TABLE, 'GRANT UPDATE (b) ON ppg.new_table TO ppg_app']],
      ["a table written by PPG's function accounts", [TABLE, 'GRANT INSERT ON ppg.new_table TO ppg_provisioner']], ['a table for everybody', [TABLE, 'GRANT DELETE ON ppg.new_table TO PUBLIC']],
      ['a view', [TABLE, 'CREATE VIEW ppg.new_view AS SELECT a FROM ppg.new_table', 'GRANT INSERT ON ppg.new_view TO ppg_app']], ['emptying a table (TRUNCATE)', ['GRANT TRUNCATE ON ppg.units TO ppg_app']],
      ['a counter', ['CREATE SEQUENCE ppg.new_counter', 'GRANT USAGE ON SEQUENCE ppg.new_counter TO ppg_app']], ['a table that belongs to ppg_app', ['ALTER TABLE ppg.units OWNER TO ppg_app']],
      ['the right to make objects', ['GRANT CREATE ON SCHEMA ppg TO ppg_app']], ['temporary tables', ['GRANT TEMP ON DATABASE ppg TO ppg_app']],
      ["a function with a superuser's rights", [`CREATE FUNCTION ppg_api.new_way() RETURNS void ${DEFINER} DELETE FROM ppg.units; END $$`, 'GRANT EXECUTE ON FUNCTION ppg_api.new_way() TO ppg_app']],
      ["a function with the owner's rights", [`CREATE FUNCTION ppg_api.new_way() RETURNS void ${DEFINER} DELETE FROM ppg.units; END $$`, 'ALTER FUNCTION ppg_api.new_way() OWNER TO ppg_owner', 'GRANT EXECUTE ON FUNCTION ppg_api.new_way() TO ppg_app']],
      ["a trigger with a superuser's rights", [`CREATE FUNCTION ppg_api.new_way() RETURNS trigger ${DEFINER} RETURN NULL; END $$`, 'CREATE TRIGGER z AFTER INSERT ON ppg.units FOR EACH ROW EXECUTE FUNCTION ppg_api.new_way()']],
      ['large objects', ['GRANT EXECUTE ON FUNCTION pg_catalog.lo_create(oid) TO ppg_app']], ['a large object that is there', ['SELECT lo_create(0)']],
      ["the owner's rights by membership", ['GRANT ppg_owner TO ppg_app']], ['files, by membership', ['GRANT pg_write_server_files TO ppg_app']], ['all tables, by membership', ['GRANT pg_write_all_data TO ppg_app']],
      ['the setting that switches triggers off', ['GRANT SET ON PARAMETER session_replication_role TO ppg_app']], ['the guard switched off', ['ALTER TABLE ppg.units DISABLE TRIGGER save_guard']],
      ['the guard switched on in the weaker way', ['ALTER TABLE ppg.units ENABLE TRIGGER save_guard']], ['the guard removed', ['DROP TRIGGER save_guard ON ppg.units']],
    ];
    const around = async () => (await guest.query('SELECT account, way FROM ppg_guard.ways_around')).rows.map((r: { account: string; way: string }) => `${r.account}: ${r.way}`);
    const unnamed: string[] = (await around()).map((x: string) => `without any change: ${x}`);
    for (const [what, texts] of ways) {
      await guest.query('BEGIN');
      for (const x of texts) await guest.query(x);
      if (!(await around()).length) unnamed.push(what);
      await guest.query('ROLLBACK');
    }
    result('ST.known_ways_around_the_guard', unnamed.length === 0, unnamed.length ? `NOT named: ${unnamed.join('; ')}` : `${ways.length} ways, each made and taken back: every one is named. ${ways.map(([what]) => what).join(', ')}. Without any change the list is empty`);

    // Three of them for good, as a migration would make them, and somebody approves the new state without noticing.
    const refused: string[] = [];
    const did: string[] = [];
    for (const [what, make, undo, expect] of [
      ['a new table without the guard', ['CREATE TABLE ppg.new_table (a int)', 'GRANT INSERT ON ppg.new_table TO ppg_app'], ['DROP TABLE ppg.new_table'], /ppg_app could save without the guard: it may change rows of ppg\.new_table/],
      ["a function with the owner's rights", ways[11][1], ['DROP FUNCTION ppg_api.new_way()'], /ppg_app could save without the guard: it may run ppg_api\.new_way\(\)/],
      ['the guard removed from ppg.units', ways[21][1], ['CREATE CONSTRAINT TRIGGER save_guard AFTER INSERT OR UPDATE OR DELETE ON ppg.units DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ppg_guard.save_guard()', 'ALTER TABLE ppg.units ENABLE ALWAYS TRIGGER save_guard'], /could save without the guard: it may change rows of ppg\.units/],
    ] as [string, string[], string[], RegExp][]) {
      for (const x of make) await guest.query(x);
      const no = await t.propose(what).then(() => 'ACCEPTED', (e: Error) => e.message);
      const ms = await t.until(() => t.now().findings.some((x: string) => x.startsWith('guard|') && expect.test(x)), 15_000);
      if (!expect.test(no) || ms === null || (await t.startPpg()).code !== 4) refused.push(what);
      did.push(`${what}: ${no.replace('no baseline from this state: ', '').slice(0, 160)}`);
      for (const x of undo) await guest.query(x);
    }
    result('ST.a_new_way_of_saving_is_never_clear', refused.length === 0, refused.length ? `NOT stopped: ${refused.join('; ')}` : `the watcher makes no baseline from such a state, so nobody can approve it, reports it by itself, and PPG doesn't start: ${did.join(' / ')}`);

    // The right way: the new table gets the guard in the same migration.
    for (const x of ['CREATE TABLE ppg.new_table (a int)', 'GRANT SELECT, INSERT ON ppg.new_table TO ppg_app', 'CREATE CONSTRAINT TRIGGER save_guard AFTER INSERT OR UPDATE OR DELETE ON ppg.new_table DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ppg_guard.save_guard()',
      'ALTER TABLE ppg.new_table ENABLE ALWAYS TRIGGER save_guard']) await guest.query(x);
  }
  await guest.end();
  f.proc.stdin.write('end\n');
  await t.until(() => f.code !== null, 5000);
  await ready('recovery');
  f = await open();
  {
    const c = await t.superuser('ppg', {}, 'ppg_app', appPw);
    const row = 'INSERT INTO ppg.new_table VALUES (1)';
    const forgot = await c.query(row).then(() => 'saved', (e: Error) => e.message);
    /** A program with PPG's account and password that says it asked. out: of the PPG whose ticket it shows; no such program can really know it. */
    const says = async (out = '') => { for (const x of ['BEGIN', row, G.asked(out)]) await c.query(x); return c.query('COMMIT').then(() => 'saved', (e: Error) => e.message); };
    const claims = await says();
    const asks = await says(f.out);
    result('ST.a_new_table_with_the_guard', (await f.ask('/')).status === 200 && forgot === 'save_not_checked' && claims === 'save_not_from_ppg' && asks === 'saved', `after a recovery approval PPG serves with the new table. A save that forgets to ask: ${forgot}. One that says it asked, without PPG's ticket: ${claims}; with the ticket: ${asks}`);
    f.proc.stdin.write('end\n');
    await t.until(() => f.code !== null, 10_000);
    result('ST.orderly_end', f.code === 0 && t.service().last.kind === 'closed', `${f.out.trim().split('\n').at(-1)}; the service record's chain: ${t.service().problem ?? 'intact'}`);

    // From here on the watcher finds nothing and stays clear. But PPG doesn't serve. Another program keeps a line to the watcher open all the time.
    const other = G.lineTo(t.place, t.status().watcher!, () => {});
    await other.ask();
    await sleep(600);
    const ended = [await says(f.out), t.status().clear];
    const p = await t.startPpg(); // an ordinary restart
    const serves = [await t.answers(p), await says(p.out)];
    p.proc.kill();
    await t.until(() => p.code !== null, 5000);
    await sleep(600);
    const killed = [await says(p.out), t.status().clear, await other.ask() !== null];
    other.close();
    const n = (await c.query('SELECT count(*)::int AS n FROM ppg.new_table')).rows[0].n;
    await c.end();
    result('ST.no_save_while_ppg_does_not_serve', ended.join() === 'watcher_not_clear,true' && serves.join() === 'true,saved' && killed.join() === 'watcher_not_clear,true,true' && n === 2, `the watcher has no finding and answers another program all the time, and a program with PPG's account, password and ticket says that it asked. `
      + `0.6 s after PPG's orderly end: ${ended[0]}. While PPG serves again: ${serves[1]}. 0.6 s after PPG was ended by force: ${killed[0]}. Rows: ${n}, both saved while PPG served`);
  }
  record('ST.files_written_while_stopped', `service.jsonl (why PPG stopped): ${t.service().all.length} lines; failures.jsonl (refused sign-outs): ${failures().length} lines. The program that answers while PPG is stopped names no database driver, port or password: ${!/from 'pg'|5543|\.pw/.test(readFileSync(join(import.meta.dirname, 'pg-front.ts'), 'utf8'))}`);
}
