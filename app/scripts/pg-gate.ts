// PROPOSED, NOT APPROVED: how PPG comes back after a stop (Decision 1, option B), and the approval. PPG's own stop is src/stop.ts, and
// this file uses the same parts. PPG itself uses nothing from here. A small stand-in service plays PPG's part in the older tests:
//
//   node scripts/pg-gate.ts serve --throwaway <folder>     serves while the watcher (pg-watch.ts) gives clearance
//
// The rules: PPG asks the watcher before every operation, and again before every COMMIT and every reply. It does nothing until
// a clean answer to that very question has come; the watcher looks only after it was asked. No answer within a second, a cut
// line or a wrong signature ends PPG. PostgreSQL checks the same once more at the end of every save, so that one which was already
// allowed can't begin its last step after the state has changed, and a forgotten path can't save (db/install/save_guard.sql).
// Just before its last question PPG also gives the save one second, in case the guard was taken away since. If the guard refuses
// everything although the watcher is clean, PPG stops too.
// PPG doesn't rely on the watcher alone where the watcher's own account is concerned, because ppg_watch can change its own password and
// default settings. With every question PPG looks at that account itself, as ppg_app, and compares it with the approved baseline, not
// with what the watcher says. A difference, a connection of ppg_watch the watcher didn't name, or a look that fails ends PPG.
// Any stop is written into the service record and stays, whatever the watcher says later. Only an approval signed by the Product
// Owner, for this very stop, baseline and end of the watcher's record, lets it serve again, once. Nothing here can switch the
// rule off. What still answers while PPG is stopped, without any way to the database, is pg-front.ts.
//
// Still to come with B6: ending all sessions in a recovery (PO-R5-01), the approval record as a file of its own, and a new
// start of Windows (PO-R4-18).
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import { accountProblem, add, approvedAccount, findingsNow, lineTo, LOOK, type Place, readSigned, runningProblem, serviceRecord, sinceClosing, startUp, statusOf } from '../src/stop.ts';
import * as L from './pg-lifecycle.ts';

export { accountProblem, approvedAccount, lineTo, type Place, runningProblem, serviceRecord, startUp }; // what PPG and this stand-in share

const MAX_ANSWER_MS = 1_000;
const MAX_REFUSALS = 20;
// ---------------------------------------------------------------- the approval
/** null: the approval fits and stands in the service record now. Otherwise why it was refused; nothing is written then. */
export function approve(p: Place, signed: string): string | null {
  const a = readSigned(signed, p.approver);
  if (a?.use !== 'approval') return 'it is not signed by the approver, or was changed since';
  if (!/^REC-\d{4}-\d\d-\d\d-\d+$/.test(a.reference ?? '') || !a.decision?.trim()) return 'the reference or the decision is missing';
  const r = serviceRecord(p);
  if (r.problem) return `the service record is damaged: ${r.problem}`;
  if (r.all.some((l) => l.approval && readSigned(l.approval, p.approver)?.reference === a.reference)) return 'this reference was already used';
  if (a.answers !== r.end) return "it doesn't answer the last line of the service record";
  const s = statusOf(p);
  if (s.problem) return s.problem;
  if (a.baseline !== s.baseline) return "it names another baseline than the watcher's";
  if (a.head !== s.head) return "something was added to the watcher's record since it was reviewed";
  const fits = a.kind === 'first' ? r.last === null
    : a.kind === 'recovery' ? r.last?.kind === 'stopped'
      : a.kind === 'window' && r.last?.kind === 'closed';
  if (!fits) return `an approval of the kind ${a.kind} doesn't fit here`;
  const more = a.kind === 'window' ? sinceClosing(p, r.last!, s.watcher) : [];
  if (more.length) return `this was more than planned maintenance, so it needs a recovery approval: ${more[0]}`;
  add(p, { kind: 'approved', baseline: s.baseline, head: s.head, log: a.log, watcher: s.watcher, approval: signed }, r.end, true);
  return null;
}

/** For the tests: what the stand-in that wrote `out` says before a COMMIT. The ticket is the one it tells when it begins to serve. */
export const asked = (out: string) => `SELECT set_config('ppg.asked', clock_timestamp()::text, true), set_config('ppg.ticket', '${/TICKET (\S+)/.exec(out)?.[1] ?? ''}', true)`;

// ---------------------------------------------------------------- the connection rules without a door for the superuser
/** pg_hba.conf without the two lines that let postgres in. The rule for everything else then rejects it. */
export const closedRules = (hba: string) => hba.split('\n').filter((l) => !/^host\s+all\s+postgres\s/.test(l)).join('\n');

// ---------------------------------------------------------------- the stand-in for PPG
if (import.meta.main) {
  const args = process.argv.slice(2);
  const root = args[args.indexOf('--throwaway') + 1];
  if (args[0] !== 'serve' || !args.includes('--throwaway') || !root || !L.isInside(root, L.TIERC_ROOT)) {
    console.error('STOPPED: this stand-in runs only as: serve --throwaway <a folder in PPG_TierC>.');
    process.exit(1);
  }
  const p: Place = { service: join(root, 'service', 'service.jsonl'), watch: join(root, 'watch'), approver: readFileSync(join(root, 'watch', 'approver.pub'), 'utf8') };
  const first = randomUUID();
  const refused = startUp(p, first);
  if (refused) { console.log(`REFUSED ${refused}`); process.exit(4); }
  const { end: own, last } = serviceRecord(p);
  const { watcher, baseline, head } = last!;
  let ending = false;
  /** Ends at once. An open transaction is then rolled back. */
  function stop(...reasons: string[]): never {
    try { add(p, { kind: 'stopped', reasons: [...reasons, ...findingsNow(p)] }); } catch (e) { console.log(`SECURITY the stop couldn't be written: ${(e as Error).message}`); }
    console.log(`STOPPED ${reasons[0]}`);
    process.exit(3);
  }
  const line = lineTo(p, watcher!, () => stop('the line to the watcher is cut'), first);
  const named = await line.ask();
  const why = runningProblem(p, own, named); // before that, PPG doesn't even connect
  if (why) stop(why);
  const account = approvedAccount(p, baseline) ?? stop("the approved state of the account ppg_watch can't be read");
  const asPpg = { host: '127.0.0.1', port: 55433, user: 'ppg_app', password: readFileSync(join(root, 'secrets', 'app.pw'), 'utf8').trim(), database: 'ppg' };
  const eye = new pg.Client({ ...asPpg, application_name: 'ppg own look', connectionTimeoutMillis: 5000, query_timeout: MAX_ANSWER_MS });
  eye.on('error', () => {}); // the next look fails
  await eye.connect().catch(() => stop("PPG's own look at the account ppg_watch failed"));
  const look = () => eye.query({ text: LOOK, rowMode: 'array' }).then((r) => r.rows as [string, string | null][], () => null);
  /** Returns only after a clean answer to a question asked now, and a clean look of its own begun now. Otherwise PPG ends here. */
  const allowed = async () => {
    const [answer, seen] = await Promise.all([line.ask(), look()]);
    const why = [runningProblem(p, own, answer), accountProblem(account, seen, named)].filter((x) => x !== null); // both are written down
    if (why.length) stop(...why);
  };
  await allowed();

  const pool = new pg.Pool({ ...asPpg, max: 8 });
  pool.on('error', () => {}); // the watcher notices a lost server; the next question decides
  pool.on('connect', (c) => c.on('error', () => {})); // PostgreSQL ends the connection of a save that takes too long
  let refusals = 0; // saves that the guard refused although the watcher was clean, since the last one that went through
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const c = ending ? null : await pool.connect().catch(() => null);
    if (!c) { res.writeHead(503).end('service_stopped'); return; }
    try {
      await allowed();
      await c.query('BEGIN');
      const bare = url.searchParams.get('unguarded'); // shows what happens without the guard; "own": only PPG's own limit is left
      const table = bare === null ? 'probe.rows' : 'probe.unguarded';
      const { rows } = url.pathname === '/write' ? await c.query(`INSERT INTO ${table} (round) SELECT $1 FROM pg_sleep($2::float8) RETURNING n`, [url.searchParams.get('round'), url.searchParams.get('slow') ?? 0]) : await c.query('SELECT session_user AS account');
      await sleep(Number(url.searchParams.get('hold') ?? 0)); // work that takes a while
      // PostgreSQL's own clock, before the question. A limit that already runs (15 s, D-103) keeps its old end when only its value is
      // changed, so it is switched off first. The guard shortens the second again.
      await c.query(`SET LOCAL transaction_timeout = 0; SET LOCAL transaction_timeout = '${bare === null || bare === 'own' ? '1s' : '0'}'; SELECT set_config('ppg.asked', clock_timestamp()::text, true)`);
      await c.query("SELECT set_config('ppg.ticket', $1, true)", [first]);
      await allowed();
      await c.query('COMMIT');
      if (url.pathname === '/write') refusals = 0;
      res.end(JSON.stringify(rows[0]));
      c.release();
    } catch (e) {
      res.writeHead(503).end('busy');
      c.release(true);
      // One slow moment can refuse a save on each of the 8 connections, and once more. More than that means the guard doesn't work any more.
      if (/save_not_checked|watcher_not_clear|save_not_from_ppg|transaction timeout/.test((e as Error).message) && ++refusals === MAX_REFUSALS) stop(`the guard in the database refused ${MAX_REFUSALS} saves in a row`);
    }
  });
  // The tests need the ticket, to make a save at the edge of a time limit. PPG itself tells it to nobody.
  server.listen(0, '127.0.0.1', () => console.log(`SERVING ${(server.address() as { port: number }).port} TICKET ${first}`));
  process.stdin.on('data', async () => { // an orderly end: what has begun is finished first
    ending = true;
    await pool.end();
    await allowed();
    add(p, { kind: 'closed', watcher, baseline, head });
    console.log('CLOSED');
    process.exit(0);
  });
  while (!ending) { await allowed(); await sleep(250); }
}
