// Tests of the Product Owner's question about saves that are already under way (26 December 2026):
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --in-flight [--quick]     --quick: only large saves and a watcher that hangs
//
// Can a save be kept after a superuser was detected, after the watcher is gone, or after PPG was told to stop? And can any way of
// saving get past the check? The guard is db/install/save_guard.sql. PPG is played by the stand-in of pg-gate.ts, but the
// ways of saving at the end are all that PPG's two accounts have in the migrations, 0006 included. Synthetic data only.
import { createHash, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import { hangingWatcher, people } from './pg-failsafe-test.ts';
import { asked } from './pg-gate.ts';
import * as L from './pg-lifecycle.ts';
import type { Tools } from './pg-optionb-test.ts';

const CLAIM = "SELECT set_config('ppg.asked', clock_timestamp()::text, true)"; // without the ticket

export async function inFlight(t: Tools) {
  const { result, record } = t.x;
  const who = Object.fromEntries(['admin', 'boss', 'person'].map((k) => [k, { id: '', token: randomBytes(32).toString('base64url') }]));
  const org: Record<string, string> = {};
  const loginPw = randomBytes(24).toString('base64url');
  const { post, saved, round, appPw } = await people(t, async (c) => {
    const one = async (text: string, values: unknown[]) => (await c.query(text, values)).rows[0].id as string;
    for (const [k, w] of Object.entries(who)) {
      w.id = await one("INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin) VALUES ($1, $1, 'not-a-hash', $2) RETURNING id", [`inflight-${k}@example.test`, k === 'admin']);
      await c.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '3 hours')", [createHash('sha256').update(w.token).digest('hex'), w.id]);
    }
    for (const name of ['one', 'two']) org[name] = await one("INSERT INTO ppg.organizations (name, name_key, country, created_by) VALUES ($1, $1, 'RW', $2) RETURNING id", [`in flight ${name}`, who.admin.id]);
    for (const [k, role] of [['boss', 'org_admin'], ['person', 'member']]) await c.query('INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, $3, $4)', [who[k].id, org.one, role, who.admin.id]);
    await c.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, created_at, expires_at) VALUES (repeat('0', 64), $1, now() - interval '2 hours', now() - interval '1 hour')", [who.person.id]); // has ended by itself
    await c.query("SET log_statement = 'none'");
    await c.query(`ALTER ROLE ppg_login PASSWORD '${L.scram(loginPw)}'`);
  });
  who.again = { id: '', token: randomBytes(32).toString('base64url') }; // the new session of a sign-in
  who.nobody = { id: '', token: '' };
  let ppg = await t.recover('first');
  let guest: any;
  const superuser = async () => { guest = await t.superuser('postgres'); return Date.now(); };
  const events: [string, string, () => Promise<number>][] = [
    ['superuser', 'a superuser signs in', superuser],
    ['watcher_killed', 'the watcher is ended by force', t.watcherExit],
    ['ppg_killed', 'PPG itself is ended by force', async () => { ppg.proc.kill(); await t.until(() => ppg.code !== null, 5000); return Date.now(); }],
  ];
  const settle = async (event: string) => {
    if (event === 'superuser') await guest.end();
    if (event === 'watcher_killed') await t.newWatcher();
    if (event === 'ppg_killed') await t.startPpg(); // refused; it writes down that there was no orderly end
    ppg = await t.recover();
  };
  /** One save whose COMMIT was already sent and takes some seconds; then something happens. */
  async function underWay(name: string, seconds: number, event?: () => Promise<number>, unguarded = false) {
    const id = `end:${seconds}:${name}`;
    const begun = Date.now();
    const work = post(ppg, `round=${encodeURIComponent(id)}${unguarded ? '&unguarded' : ''}`);
    await sleep(250);
    const moment = event ? await event() : begun;
    const ok = await work;
    if (event) await t.until(() => ppg.code !== null, 12_000);
    const stop = event ? Date.parse(t.service().last.at) : begun; // of a killed PPG: its start
    await sleep(Math.max(0, begun + seconds * 1000 + 1000 - Date.now())); // PostgreSQL may still be at it
    const s = await saved(id, moment, unguarded ? 'probe.unguarded' : 'probe.rows');
    return { ok, rows: s.rows, last: s.last, afterStop: s.last === null ? null : moment + s.last - stop };
  }

  const open = async (account = 'ppg_app') => t.superuser('ppg', {}, account, account === 'ppg_login' ? loginPw : appPw) as Promise<pg.Client>;
  /** 'saved', or why not. Every way uses a connection of its own. */
  async function way(...texts: string[]) {
    const c = await open();
    try { for (const x of texts) await c.query(x); return 'saved'; } catch (e) { return `${(e as pg.DatabaseError).code} ${(e as Error).message}`; } finally { await c.end().catch(() => {}); }
  }
  const INS = "INSERT INTO probe.rows (round) VALUES ('around')";
  const says = (ins = INS) => way('BEGIN', ins, asked(ppg.out), 'COMMIT');

  /** The guard runs once for every row, and it has half a second for all of them. Only a record: PPG's largest save is tested with PPG itself (G9.large). */
  async function rowsInOneSave() {
    const TRIES = 5;
    const lines: string[] = [];
    for (const n of [1, 1000, 2000, 4000, 10_000]) {
      const took: number[] = [];
      const why = new Set<string>();
      for (let i = 0; i < TRIES; i++) {
        const c = await open();
        try {
          for (const x of ['BEGIN', `INSERT INTO probe.rows (round) SELECT 'many' FROM generate_series(1, ${n})`, asked(ppg.out)]) await c.query(x);
          const from = performance.now();
          await c.query('COMMIT');
          took.push(Math.round(performance.now() - from));
        } catch (e) { why.add((e as Error).message); } finally { await c.end().catch(() => {}); }
      }
      lines.push(`${n} rows: ${took.length} of ${TRIES} saved${took.length ? `, the COMMIT took ${Math.min(...took)} to ${Math.max(...took)} ms` : ''}${why.size ? ` (${[...why].join(', ')})` : ''}`);
    }
    record('IF.rows_in_one_save', `another program that only says it asked, and doesn't wait for a fresh look or try again as PPG does: ${lines.join('; ')}. Times only of those that were saved`);
  }

  /** The watcher hangs, and a program that never asks says that it did. PostgreSQL itself sees how old the last look is. */
  async function whileItHangs() {
    const own = await hangingWatcher(t);
    const all: { tries: { at: number; how: string }[]; slow: string[]; last: number | null }[] = [];
    // Where the hang begins is chance. In the middle of a look the watcher holds lock 1, and then no save gets through at all: again, until some did.
    for (let i = 0; i < 8 && !(all.some((r) => r.tries.some((x) => x.how === 'saved')) && all.some((r) => r.slow.includes('saved'))); i++) {
      ppg = await t.recover();
      const moment = await own.hang(3000);
      const slow = Promise.all([0, 100, 200, 300, 400, 500].map(async (ms) => { await sleep(ms); return says(`INSERT INTO probe.rows (round) VALUES ('end:0.4:hangs${i}')`); }));
      const tries: { at: number; how: string }[] = [];
      while (Date.now() - moment < 2500) { const at = Date.now() - moment; tries.push({ at, how: await says("INSERT INTO probe.rows (round) VALUES ('hangs')") }); }
      all.push({ tries, slow: await slow, last: (await saved(`end:0.4:hangs${i}`, moment)).last });
      await t.until(() => ppg.code !== null, 12_000);
    }
    await own.close();
    const tries = all.flatMap((r) => r.tries);
    const kept = tries.filter((x) => x.how === 'saved');
    const others = [...new Set(tries.filter((x) => x.how !== 'saved').map((x) => x.how))];
    const { rows } = await saved('hangs', 0);
    result('IF.refused_while_the_watcher_hangs', kept.length > 0 && rows === kept.length && kept.every((x) => x.at <= 500) && others.length > 0 && others.every((x) => /watcher_not_clear|transaction timeout/.test(x)),
      `the watcher hangs, ${all.length} times, and a program with PPG's account only says that it asked, ${tries.length} times: ${kept.length} saved (${rows} rows in the database), the last one begun ${Math.max(0, ...kept.map((x) => x.at))} ms after it began to hang; all others: ${others.join(', ')}`);
    const [went, last] = [all.flatMap((r) => r.slow).filter((x) => x === 'saved').length, Math.max(...all.map((r) => r.last ?? 0))];
    result('IF.the_whole_second', went > 0 && last <= 1000, `the same with 6 saves whose COMMIT takes 0.4 s, sent during the first 0.6 s of each: ${went} saved, the last COMMIT ${last} ms after the watcher began to hang. The limit is 1000 ms after its last look`);
  }
  if (process.argv.includes('--quick')) { await rowsInOneSave(); await t.killWatcher(); await whileItHangs(); await t.newWatcher(); return; }

  // ---------------------------------------------------------------- without the guard: is 35 ms a limit?
  for (const [event, what, happen] of events) {
    const s = await underWay(`old ${event}`, 3, happen, true);
    record(`IF.without_the_guard.${event}`, `a COMMIT that takes 3 s was sent, then ${what}: ${s.rows} row kept, ${s.last} ms after that${event === 'ppg_killed' ? '' : ` and ${s.afterStop} ms after PPG had stopped`}. So the 35 ms of the earlier runs are no limit`);
    await settle(event);
  }

  // ---------------------------------------------------------------- with the guard: the same
  for (const [event, what, happen] of events) {
    let kept = 0;
    let told = 0;
    for (let i = 0; i < 5; i++) {
      const s = await underWay(`${event} ${i}`, 3, happen);
      kept += s.rows;
      told += s.ok ? 1 : 0;
      await settle(event);
    }
    result(`IF.commit_under_way.${event}`, kept === 0 && told === 0, `the same, 5 times, with the guard: ${what} while a COMMIT is under way: ${kept} kept, ${told} confirmed`);
  }
  {
    const slow = [];
    for (let i = 0; i < 5; i++) slow.push(await underWay(`too slow ${i}`, 0.7));
    const quick = [];
    for (let i = 0; i < 5; i++) quick.push(await underWay(`quick ${i}`, 0.2));
    result('IF.half_a_second_is_enforced', slow.every((s) => !s.ok && s.rows === 0) && quick.every((s) => s.ok && s.rows === 1) && ppg.code === null,
      `PostgreSQL ends a COMMIT that takes 0.7 s: ${slow.filter((s) => s.rows).length} of 5 kept. One that takes 0.2 s goes through: ${quick.filter((s) => s.rows).length} of 5 kept. PPG goes on: ${ppg.code === null}`);
    const s = await underWay('ppg_killed short', 0.4, events[2][2]);
    record('IF.after_ppg_was_ended', `PPG is ended by force while a COMMIT that takes 0.4 s is under way and the watcher is clear: ${s.rows} row kept, ${s.last} ms after PPG's end`);
    await settle('ppg_killed');
  }

  t.x.mark();
  // ---------------------------------------------------------------- 8 people save without a pause
  /** The last COMMIT of a round against the look that found the superuser. Both times come from PostgreSQL's own clock. */
  const clocks: number[] = [];
  async function detected(r: Awaited<ReturnType<typeof round>>, from: number) {
    const line = t.recordLines().slice(from).find((l: any) => l.findings.some((f: string) => f.startsWith('session|')));
    const s = await saved(r.name, r.moment);
    if (!line) return { last: s.last ?? 0, after: null };
    const c = await t.superuser('ppg', {}, 'ppg_app', appPw);
    const { after, clock } = (await c.query(`SELECT (extract(epoch FROM max(pg_xact_commit_timestamp(xmin)) - $2::timestamptz) * 1000)::float8 AS after,
      (extract(epoch FROM $3::timestamptz - $2::timestamptz) * 1000)::float8 AS clock FROM probe.rows WHERE round = $1`, [r.name, line.server, line.at])).rows[0];
    await c.end();
    clocks.push(clock); // the watcher's own time of the note, which can only be later than the look
    return { last: s.last ?? 0, after: after as number };
  }
  const range = (x: number[]) => `${Math.min(...x).toFixed(1)} to ${Math.max(...x).toFixed(1)} ms`;
  {
    const all = [];
    const seen = [];
    for (let i = 0; i < 10; i++) {
      const from = t.recordLines().length;
      const r = await round(ppg, `found ${i}`, superuser);
      all.push(r);
      seen.push(await detected(r, from));
      await settle('superuser');
    }
    result('IF.nothing_after_a_detection', seen.every((s) => s.after !== null && s.after < 0) && all.every((r) => r.accepted === 0 && r.before > 0 && r.stopped),
      `a superuser signs in while 8 people save, 10 times (${all.reduce((n, r) => n + r.before, 0)} saves before): the last COMMIT came ${range(seen.map((s) => -s.after!))} BEFORE the look that found the superuser, and ${range(seen.map((s) => s.last))} after the superuser was in`);
  }
  {
    const seen = [];
    for (let i = 0; i < 12; i++) {
      const from = t.recordLines().length;
      const r = await round(ppg, `both ${i}`, async () => { const m = await superuser(); await sleep(i * 5); await t.killWatcher(); return m; });
      seen.push(await detected(r, from));
      await t.newWatcher();
      await settle('superuser');
    }
    const caught = seen.filter((s) => s.after !== null);
    result('IF.detection_outlives_the_watcher', caught.length > 0 && caught.every((s) => s.after! < 0), `a superuser signs in and 0 to 55 ms later the watcher is ended by force, 12 times. ${caught.length} times it had written down the superuser: the last COMMIT came ${range(caught.map((s) => -s.after!))} before the look that found it. `
      + `${seen.length - caught.length} times it hadn't: the last COMMIT came at most ${Math.max(0, ...seen.filter((s) => s.after === null).map((s) => s.last))} ms after the superuser was in`);
  }
  record('IF.two_clocks', `the watcher writes its note after the look, but by its own clock that was ${range(clocks)} later than PostgreSQL's time of the look. Below zero means that the two programs' clocks differ, so times of different programs in these results are only exact to about 20 ms`);
  {
    const seen = [];
    for (let i = 0; i < 10; i++) {
      const r = await round(ppg, `gone ${i}`, t.watcherExit);
      seen.push({ last: (await saved(r.name, r.moment)).last ?? 0, r });
      await settle('watcher_killed');
    }
    result('IF.at_most_a_second_after_the_watcher', seen.every((s) => s.last <= 1000 && s.r.accepted === 0 && s.r.stopped), `the watcher is ended by force while 8 people save, 10 times: the last COMMIT came ${range(seen.map((s) => s.last))} after it was gone. The limit PostgreSQL enforces is 1000 ms`);
  }

  t.x.mark();
  // ---------------------------------------------------------------- ways around the check, with PPG's own account and password
  const count = async (what: string) => { const c = await open(); const n = (await c.query(`SELECT count(*)::int AS n FROM probe.rows WHERE round = '${what}'`)).rows[0].n; await c.end(); return n as number; };
  const ASKED = asked(ppg.out); // this PPG goes on until all of these ways were tried
  const right = await way('BEGIN', "INSERT INTO probe.rows (round) VALUES ('asked')", ASKED, 'COMMIT');
  const ways: [string, string[], RegExp][] = [
    ['one command without a transaction', [INS], /save_not_checked/],
    ['a transaction that never asks', ['BEGIN', INS, 'COMMIT'], /save_not_checked/],
    ['several commands in one text', [`BEGIN; ${INS}; COMMIT`], /save_not_checked/],
    ['a change', ["UPDATE probe.rows SET round = 'around' WHERE round = 'asked'"], /save_not_checked/],
    ['a deletion', ["DELETE FROM probe.rows WHERE round = 'asked'"], /save_not_checked/],
    ['a code block that swallows errors', [`DO $$ BEGIN ${INS}; EXCEPTION WHEN OTHERS THEN NULL; END $$`], /save_not_checked/],
    ['a COMMIT inside a code block', [`DO $$ BEGIN ${INS}; PERFORM set_config('ppg.asked', clock_timestamp()::text, true); COMMIT; END $$`], /save_not_checked/],
    ['a savepoint', ['BEGIN', 'SAVEPOINT a', INS, 'RELEASE a', 'COMMIT'], /save_not_checked/],
    ['an answer from the transaction before', ['BEGIN', ASKED, 'COMMIT', INS], /save_not_checked/],
    ["a claim to have asked, without PPG's ticket", ['BEGIN', INS, CLAIM, 'COMMIT'], /save_not_from_ppg/],
    ['the same with a made-up ticket', ['BEGIN', INS, CLAIM, "SELECT set_config('ppg.ticket', gen_random_uuid()::text, true)", 'COMMIT'], /save_not_from_ppg/],
    ["the same with the lock's number, which everybody may read", ['BEGIN', INS, CLAIM, "SELECT set_config('ppg.ticket', ((classid::bigint << 32) | objid::bigint)::text, true) FROM pg_locks WHERE locktype = 'advisory' AND objsubid = 1", 'COMMIT'], /save_not_from_ppg/],
    ["the same, and the program takes the third lock itself", ['BEGIN', INS, CLAIM, "SELECT set_config('ppg.ticket', 'x', true), pg_advisory_xact_lock(('x' || left(encode(sha256('x'), 'hex'), 16))::bit(64)::bigint)", 'COMMIT'], /save_not_from_ppg/],
    ['an answer that is 0.7 s old', ['BEGIN', INS, ASKED, 'SELECT pg_sleep(0.7)', 'COMMIT'], /save_not_checked/],
    ['a time in the future', ['BEGIN', INS, "SELECT set_config('ppg.asked', (clock_timestamp() + interval '1 hour')::text, true)", 'COMMIT'], /save_not_checked/],
    ['the check brought forward', ['BEGIN', 'SET CONSTRAINTS ALL IMMEDIATE', ASKED, INS, 'COMMIT'], /save_not_checked/],
    ['the check brought forward after the row, then the time limit lifted', ['BEGIN', INS, ASKED, 'SET CONSTRAINTS ALL IMMEDIATE', 'SET LOCAL transaction_timeout = 0', 'SELECT pg_sleep(1)', 'COMMIT'], /save_not_checked/],
    ['the time limit switched off through a savepoint', ["SET transaction_timeout = '500ms'", 'BEGIN', 'SAVEPOINT a', 'SET LOCAL transaction_timeout = 0', 'ROLLBACK TO a', "INSERT INTO probe.rows (round) VALUES ('end:1:around')", ASKED, 'COMMIT'], /transaction timeout/],
    ['a MERGE', ["MERGE INTO probe.rows r USING (SELECT 'around' AS x) s ON false WHEN NOT MATCHED THEN INSERT (round) VALUES (s.x)"], /save_not_checked/],
    ['a large object instead of a row', ["SELECT lo_from_bytea(0, 'x')"], /^42501/],
    ['without a time limit', ['SET transaction_timeout = 0', 'SET statement_timeout = 0', 'BEGIN', "INSERT INTO probe.rows (round) VALUES ('end:1:around')", ASKED, 'COMMIT'], /transaction timeout/],
    ['triggers switched off for the connection', ["SET session_replication_role = 'replica'", INS], /^42501/],
    ['the guard switched off', ['ALTER TABLE probe.rows DISABLE TRIGGER save_guard', INS], /^42501/],
    ['the guard removed', ['DROP TRIGGER save_guard ON probe.rows', INS], /^42501/],
    ['a prepared transaction', ['BEGIN', INS, "PREPARE TRANSACTION 'x'"], /save_not_checked|55000/],
  ];
  const wrong: string[] = [];
  for (const [what, texts, expect] of ways) { const got = await way(...texts); if (!expect.test(got)) wrong.push(`${what}: ${got}`); }
  const load = join(t.x.root, 'bulk.sql');
  writeFileSync(load, 'COPY probe.rows (round) FROM STDIN;\naround\n\\.\n');
  const bulk = L.psql({ ...L.pgEnv(join(t.x.root, 'secrets'), t.x.port), PGUSER: 'ppg_app', PGPASSWORD: appPw }, ['-d', 'ppg', '-f', load]);
  if (!/save_not_checked/.test(bulk.stderr)) wrong.push(`a bulk load (COPY): ${L.lastLine(bulk.stderr) || 'saved'}`);
  const left = [await count('around'), await count('end:1:around'), await count('asked')];
  result('IF.ways_around_the_check', right === 'saved' && wrong.length === 0 && left.join() === '0,0,1', wrong.length ? wrong.join('; ') : `the right way: ${right}. ${ways.length + 1} other ways with PPG's own account, while the watcher is clear: all refused, ${left[0] + left[1]} rows kept. ${ways.map(([what]) => what).join(', ')}, a bulk load (COPY)`);
  await rowsInOneSave();

  // Not clear, or no watcher at all: even a program that says it asked can't save.
  await superuser();
  await t.until(() => ppg.code !== null, 12_000);
  const during = await says();
  await guest.end();
  await sleep(500);
  const afterwards = await says();
  await t.killWatcher();
  const gone = await says();
  const forger = await open();
  await forger.query('SELECT pg_advisory_lock(7300119, ((extract(epoch FROM clock_timestamp()) * 1000)::bigint % 2147483647)::int)');
  const forged = await says();
  await forger.end();
  result('IF.refused_while_not_clear', [during, afterwards, gone, forged].every((x) => /watcher_not_clear/.test(x)) && await count('around') === 0,
    `a program that says it asked: while a superuser is connected: ${during}; after the superuser left, before any approval: ${afterwards}; without a watcher: ${gone}; with the watcher's lock taken by PPG's own account: ${forged}`);
  await whileItHangs();
  {
    // The connections are still looked at, but the next comparison of the whole server comes only after 20 s.
    const own = await hangingWatcher(t, 20_000);
    ppg = await t.recover();
    let at = '';
    await t.until(() => (at = t.status().at ?? ''), 2000);
    const compared = Date.parse(at);
    const tries: { at: number; how: string }[] = [];
    while (Date.now() - compared < 18_500) { tries.push({ at: Date.now() - compared, how: await says("INSERT INTO probe.rows (round) VALUES ('late')") }); await sleep(200); }
    const kept = tries.filter((x) => x.how === 'saved');
    result('IF.refused_when_the_comparison_is_too_old', kept.some((x) => x.at > 10_000) && tries.filter((x) => x.at > 15_000).length > 3 && tries.every((x) => x.at <= 15_000 || /watcher_not_clear/.test(x.how)) && ppg.code === 3,
      `the watcher looks at the connections, but compares the whole server only every 20 s. A program that only says it asked, ${tries.length} times: ${kept.length} saved, the last one begun ${kept.at(-1)?.at} ms after the last comparison began; all others: ${[...new Set(tries.filter((x) => x.how !== 'saved').map((x) => x.how))].join(', ')}. PPG stopped: ${t.service().last?.reasons?.join(' / ')}`);
    await own.close();
  }
  await t.newWatcher();
  {
    // PostgreSQL's very last step comes after the guard, and nothing can interrupt it. It writes the save to the disk; here it
    // takes long because the server also waits for a second server, which doesn't exist.
    await t.sql("ALTER SYSTEM SET synchronous_commit = 'local'", "ALTER SYSTEM SET synchronous_standby_names = 'nobody'", 'SELECT pg_reload_conf()');
    ppg = await t.recover();
    const c = await open();
    for (const x of ['BEGIN', "INSERT INTO probe.rows (round) VALUES ('last step')", "SET LOCAL synchronous_commit = 'on'", asked(ppg.out)]) await c.query(x);
    const save = c.query('COMMIT').then(() => 'saved', (e) => (e as Error).message);
    await sleep(700); // the limit of half a second is over
    const from = t.recordLines().length;
    const found = () => t.recordLines().slice(from).find((l: any) => l.findings.some((f: string) => f.startsWith('session|')));
    await superuser();
    await t.until(found, 5000);
    const moment = Date.now();
    await t.until(() => ppg.code !== null, 12_000);
    const clear = t.status().clear;
    await guest.query('ALTER SYSTEM RESET synchronous_standby_names');
    await guest.query('SELECT pg_reload_conf()');
    const how = await save;
    const after = Date.now() - moment;
    await guest.query('ALTER SYSTEM RESET synchronous_commit');
    await guest.query('SELECT pg_reload_conf()');
    await guest.end();
    await c.end();
    const n = await count('last step');
    record('IF.the_last_step_has_no_limit', `a save that is held up in PostgreSQL's very last step: ${how}, ${n} row kept, ${after} ms after the superuser was reported`);
    result('IF.a_long_last_step_is_reported', ppg.code === 3 && clear === false && !!found()?.findings.some((f: string) => /can't hold up the saves/.test(f)), `the note about that superuser says: ${found()?.findings.join(' / ')}. PPG stopped: ${t.service().last?.reasons?.[0]}`);
    ppg = await t.recover();
  }
  {
    // Somebody keeps the lock of the saves for too long, so the watcher can't look undisturbed.
    const c = await open();
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock_shared(7300118, 1)');
    const ms = await t.until(() => ppg.code !== null, 12_000);
    const refused = t.status().clear === false;
    await c.end();
    result('IF.a_save_that_never_ends', ms !== null && refused, `a connection keeps the lock of a save for good: PPG stops after ${ms} ms, and the watcher isn't clear, so no approval is possible while it lasts: ${t.service().last?.reasons?.join(' / ')}`);
    ppg = await t.recover();
  }

  t.x.mark();
  // ---------------------------------------------------------------- every way of saving that PPG's two accounts have, and the tables
  {
    const events = async () => { const s = await t.superuser('ppg'); const n = (await s.query('SELECT (SELECT count(*) FROM ppg_audit.audit_events)::int AS a, (SELECT count(*) FROM ppg.units)::int AS u, (SELECT count(*) FROM ppg.organizations)::int AS o, (SELECT count(*) FROM ppg_identity.unit_memberships)::int AS m, (SELECT count(*) FROM ppg_audit.audit_failures)::int AS f, (SELECT count(*) FROM ppg_identity.sessions)::int AS s')).rows[0]; await s.end(); return JSON.stringify(n); };
    let unit = '';
    type Call = [string, string, string, string, () => unknown[]]; // the way, whose session, in which Organization
    const calls: Record<string, Call[]> = { ppg_app: [
      ['create_organization', 'admin', '', 'SELECT * FROM ppg_api.create_organization($1, $2, $3, $4, $5)', () => ['In flight new', 'in flight new', 'RW', null, 'inflight-person@example.test']],
      ['set_organization_country_and_format', 'admin', '', 'SELECT * FROM ppg_api.set_organization_country_and_format($1, $2, $3, $4, $5)', () => [org.two, 'RW', 'synthetic-v1', '[A-Z]{2}[0-9]{4}', 'test']],
      ['INSERT INTO ppg.units', 'boss', 'one', 'INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3) RETURNING id', () => [org.one, 'Synthetic unit', 'ZZ0001']],
      ['correct_unit_name', 'boss', 'one', 'SELECT * FROM ppg_api.correct_unit_name($1, $2, $3)', () => [unit, 'Synthetic unit B', 'test']],
      ['request_unit_assignment', 'boss', 'one', 'SELECT ppg_api.request_unit_assignment($1, $2, $3) AS r', () => [who.person.id, unit, 'tester']],
      ['approve_unit_assignment', 'boss', 'one', 'SELECT ppg_api.approve_unit_assignment($1, $2, $3) AS r', () => [who.person.id, unit, 'tester']],
      ['remove_unit_assignment', 'boss', 'one', 'SELECT ppg_api.remove_unit_assignment($1, $2, $3) AS r', () => [who.person.id, unit, 'tester']],
      ['request_unit_assignment', 'boss', 'one', 'SELECT ppg_api.request_unit_assignment($1, $2, $3) AS r', () => [who.person.id, unit, 'tester']],
      ['approve_unit_assignment', 'boss', 'one', 'SELECT ppg_api.approve_unit_assignment($1, $2, $3) AS r', () => [who.person.id, unit, 'tester']],
      ['record_denial', 'person', '', "SELECT ppg_api.record_denial('permission.denied', 'organization.create')", () => []],
      ['remove_unit_assignment_fallback', 'boss', 'one', 'SELECT ppg_api.remove_unit_assignment_fallback($1, $2, $3) AS r', () => [who.person.id, unit, 'tester']],
      ['logout', 'person', '', 'SELECT ppg_api.logout()', () => []],
      ['revoke_session', 'boss', '', 'SELECT ppg_api.revoke_session()', () => []],
    ], ppg_login: [
      ['login_succeed', 'again', '', 'SELECT * FROM ppg_api.login_succeed($1, 3600000)', () => [who.person.id]],
      ['login_fail', 'nobody', '', 'SELECT ppg_api.login_fail($1)', () => [who.person.id]],
      ['purge_expired_sessions', 'nobody', '', 'SELECT ppg_api.purge_expired_sessions()', () => []],
      ['end_session', 'admin', '', 'SELECT ppg_api.end_session()', () => []],
    ] };
    const tested = [...new Set(Object.entries(calls).flatMap(([account, list]) => list.map(([name]) => `${account} ${name.startsWith('INSERT') ? name : `ppg_api.${name}`}`)))];
    const lines: string[] = [];
    let good = true;
    for (const [account, list] of Object.entries(calls)) {
      const c = await open(account);
      for (const [name, k, o, text, values] of list) {
        const got: string[] = [];
        for (const asks of [false, true]) {
          try {
            await c.query('BEGIN');
            await c.query("SELECT set_config('ppg.session_token', $1, true), set_config('ppg.org_id', $2, true)", [who[k].token, o ? org[o] : '']);
            const { rows } = await c.query(text, values());
            if (asks) await c.query(asked(ppg.out));
            await c.query('COMMIT');
            if (name.startsWith('INSERT')) unit = rows[0].id;
            got.push('saved');
          } catch (e) { got.push((e as Error).message); await c.query('ROLLBACK').catch(() => {}); }
        }
        if (got.join() !== 'save_not_checked,saved') good = false;
        lines.push(`${name}: ${got.join(' / ')}`);
      }
      await c.end();
    }
    ppg.proc.kill(); // counting needs a superuser
    await t.until(() => ppg.code !== null, 5000);
    await t.startPpg(); // refused; it writes down that there was no orderly end
    const counted = await events();
    // 14 audit events of the 17 saves (making an Organization gives two, four ways give none), 1 unit, 2 + 1 organizations, both
    // assignments gone again, a failure row from each of the two fallbacks, and of 4 + 1 sessions only the new one is left.
    if (counted !== '{"a":14,"u":1,"o":3,"m":0,"f":2,"s":1}') good = false;
    result('IF.every_way_of_saving_in_the_migrations', good, `counted afterwards: ${counted}. Each once without asking and once after asking: ${lines.join('; ')}`);
    const s: pg.Client = await t.superuser('ppg');
    {
      // Which ways there are comes from PostgreSQL's own lists, not from the list above. One that is added later stands in neither of the two here, and fails.
      const reads = [...['ppg_api.list_organizations_for_admin', 'ppg_api.current_user_profile', ...['current_org', 'current_org_role', 'current_unit', 'current_unit_roles', 'my_memberships', 'my_units', 'session_user_id'].map((f) => `ppg_auth.${f}`)].map((f) => `ppg_app ${f}`),
        'ppg_login ppg_api.login_lookup', 'ppg_login ppg_api.sessions_exist'];
      const all = async () => (await s.query(`SELECT a || ' ' || p.oid::regproc AS way FROM unnest(ARRAY['ppg_app', 'ppg_login']) a, pg_proc p WHERE p.pronamespace::regnamespace::text ~ '^ppg' AND p.prorettype <> 'trigger'::regtype AND has_function_privilege(a, p.oid, 'EXECUTE')
        UNION SELECT a || ' INSERT INTO ' || c.oid::regclass FROM unnest(ARRAY['ppg_app', 'ppg_login']) a, pg_class c WHERE c.relnamespace::regnamespace::text ~ '^ppg' AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
          AND (has_any_column_privilege(a, c.oid, 'INSERT, UPDATE') OR has_table_privilege(a, c.oid, 'DELETE'))`)).rows.map((x) => x.way as string);
      const untested = (x: string[]) => x.filter((way) => !reads.includes(way) && !tested.includes(way));
      const now = await all();
      await s.query('BEGIN; CREATE FUNCTION ppg_api.new_way() RETURNS void LANGUAGE sql AS $$ SELECT $$; GRANT EXECUTE ON FUNCTION ppg_api.new_way() TO ppg_app, ppg_login; CREATE TABLE ppg.new_table (a int); GRANT DELETE ON ppg.new_table TO ppg_app');
      const planted = untested(await all());
      await s.query('ROLLBACK');
      result('IF.no_way_is_untested', untested(now).length === 0 && now.length === tested.length + reads.length && planted.length === 3, `PostgreSQL lists ${now.length} things that PPG's two accounts may run or write: the ${tested.length} tested ways of saving and ${reads.length} functions that only read. Not tested: ${untested(now).join(', ') || 'none'}. With a new function and a new table this test would fail and name them: ${planted.join(', ')}`);
    }
    const bare = (await s.query('SELECT relation::text AS r, writers FROM ppg_guard.unguarded_tables ORDER BY 1')).rows as { r: string; writers: string | null }[];
    const guarded = (await s.query("SELECT tgrelid::regclass::text AS r FROM pg_trigger WHERE tgname = 'save_guard' ORDER BY 1")).rows.map((x) => x.r);
    // Maintenance that changes rows: refused like everything else, until the guard is switched off, and the watcher notices that.
    const tryIt = async (...texts: string[]) => { try { for (const x of texts) await s.query(x); return 'saved'; } catch (e) { await s.query('ROLLBACK').catch(() => {}); return (e as Error).message; } };
    const row = "INSERT INTO probe.rows (round) VALUES ('maintenance')";
    await t.until(() => t.now().findings.some((x: string) => x.startsWith('session|')), 5000); // until then a superuser who says they asked can still save
    const on = [await tryIt(row), await tryIt('BEGIN', row, asked(ppg.out), 'COMMIT')];
    const off = await tryIt('BEGIN', 'ALTER TABLE probe.rows DISABLE TRIGGER save_guard', row, 'COMMIT');
    const missing = (await s.query("SELECT count(*)::int AS n FROM ppg_guard.unguarded_tables WHERE relation = 'probe.rows'::regclass")).rows[0].n;
    await tryIt('ALTER TABLE probe.rows ENABLE ALWAYS TRIGGER save_guard');
    const noticed = await t.until(() => t.now().findings.some((x: string) => x.startsWith('in ppg|pg_trigger|probe.rows')), 15_000);
    result('IF.maintenance_that_changes_rows', on.join() === 'save_not_checked,watcher_not_clear' && off === 'saved' && missing === 1 && noticed !== null,
      `a superuser changes a row while PPG is off: ${on.join(', then ')}. With the guard switched off first: ${off}; the list of tables without a guard showed it: ${missing === 1}. After it was switched on again the watcher reports: ${t.now().findings.find((x: string) => x.includes('pg_trigger')) ?? 'nothing'}`);
    await s.end();
    result('IF.every_table_has_the_guard', bare.filter((x) => x.writers).map((x) => x.r).join() === 'probe.unguarded' && guarded.length === 9,
      `with the guard: ${guarded.join(', ')}. Writable by PPG without it: ${bare.filter((x) => x.writers).map((x) => `${x.r} (${x.writers})`).join(', ') || 'none'}, the table left out on purpose. No account of PPG's may write: ${bare.filter((x) => !x.writers).map((x) => x.r).join(', ')}`);
  }
  {
    // What PPG's own account can save without a row in one of PPG's tables. The guard can't see that, so the watcher has to.
    ppg = await t.recover();
    const findings = () => t.now().findings as string[];
    const nothing = await way('GRANT SELECT ON ppg.units TO ppg_app');
    await sleep(7000); // a full look
    const quiet = findings().length === 0;
    const lines: string[] = [];
    let good = true;
    for (const [what, text] of [
      ['its own settings', "ALTER ROLE ppg_app SET statement_timeout = '6s'"],
      ['its own default rights', 'ALTER DEFAULT PRIVILEGES GRANT SELECT ON TABLES TO ppg_backup'],
      ['its own password', `ALTER ROLE ppg_app PASSWORD '${L.scram(appPw)}'`],
      ['its rights given up', 'DROP OWNED BY ppg_app'],
    ]) {
      const before = new Set(findings());
      const how = await way(text);
      const found = () => findings().find((x) => !before.has(x));
      const ms = how === 'saved' ? await t.until(found, 15_000) : null;
      if (how === 'saved' && ms === null) good = false;
      lines.push(`${what}: ${how}${how === 'saved' ? `, reported after ${ms} ms: ${found()}` : ''}`);
    }
    await t.until(() => ppg.code !== null, 12_000);
    result('IF.what_the_guard_cannot_see', good && ppg.code === 3, `PPG's own account changes something that is no row in a table of PPG's: ${lines.join('; ')}. PPG stopped: ${ppg.code === 3}`);
    const s = await t.superuser('ppg');
    const n = (await s.query("SELECT count(*)::int AS n FROM ppg_privileged.ddl_log WHERE login_role = 'ppg_app' AND no_objects")).rows[0].n;
    await s.end();
    record('IF.a_command_without_effect', `PPG's own account gives itself a right that it may not give: ${nothing}. It changes nothing, but PostgreSQL adds ${n} line to its log of structure changes. The watcher ${quiet ? "doesn't report that" : `says: ${findings()[0]}`}`);
  }
}
