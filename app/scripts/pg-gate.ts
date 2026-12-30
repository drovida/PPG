// PROPOSED, NOT APPROVED: how PPG stops and comes back (Decision 1, option B). PPG itself doesn't use this: B6 isn't started,
// and nothing in src/ is touched. A small stand-in service plays PPG's part in the tests:
//
//   node scripts/pg-gate.ts serve --throwaway <folder>     serves while the watcher (pg-watch.ts) gives clearance
//
// The rules: PPG asks the watcher before every operation, and again before every COMMIT and every reply. It does nothing until
// a clean answer to that very question has come; the watcher looks only after it was asked. No answer within a second, a cut
// line or a wrong signature ends PPG. PostgreSQL checks the same once more at the end of every save, so that one which was already
// allowed can't begin its last step after the state has changed, and a forgotten path can't save (db/install/save_guard.sql).
// Just before its last question PPG also gives the save one second, in case the guard was taken away since. If the guard refuses
// everything although the watcher is clean, PPG stops too.
// Any stop is written into the service record and stays, whatever the watcher says later. Only an approval signed by the Product
// Owner, for this very stop, baseline and end of the watcher's record, lets it serve again, once. Nothing here can switch the
// rule off. What still answers while PPG is stopped, without any way to the database, is pg-front.ts.
//
// Still to come with B6: ending all sessions in a recovery (PO-R5-01), the approval record as a file of its own, and a new
// start of Windows (PO-R4-18).
import { createHash, createPublicKey, randomUUID } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, openSync, readFileSync, writeSync } from 'node:fs';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import pg from 'pg';
import * as L from './pg-lifecycle.ts';
import * as W from './pg-watch.ts';

type Line = { n: number; prev: string; at: string; kind: 'started' | 'closed' | 'stopped' | 'approved'; reasons?: string[]; watcher?: string; line?: string; baseline?: string; head?: string; approval?: string };
/** service: PPG's own record. watch: the watcher's folder. approver: the Product Owner's public key. */
export type Place = { service: string; watch: string; approver: string };
const MAX_ANSWER_MS = 1_000;
const MAX_REFUSALS = 20;
const MAX_FILE_MS = 5_000; // only to judge an approval and a start; before PPG serves, it asks
const sha256 = (x: string) => createHash('sha256').update(x).digest('hex');
const linesOf = (text: string) => text.split('\n').filter(Boolean);
/** The watcher replaces its status several times a second, so a reader can meet a moment without one. */
function read(file: string): string | null {
  for (let i = 0; ; i++) {
    try { return readFileSync(file, 'utf8'); } catch { if (i === 5) return null; }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
  }
}

// ---------------------------------------------------------------- the service record: a chain, as the watcher's own record
export function serviceRecord(p: Place) {
  const text = existsSync(p.service) ? readFileSync(p.service, 'utf8') : '';
  const problem = text && !text.endsWith('\n') ? 'its last line is cut' : W.recordProblem(text);
  const lines = problem ? [] : linesOf(text);
  return { problem, all: lines.map((l) => JSON.parse(l) as Line), last: lines.length ? JSON.parse(lines.at(-1)!) as Line : null, end: lines.length ? sha256(lines.at(-1)!) : 'none' };
}
function add(p: Place, line: Omit<Line, 'n' | 'prev' | 'at'>) {
  const r = serviceRecord(p);
  if (r.problem) throw new Error(r.problem); // nothing is added to a damaged record
  const text = JSON.stringify({ n: r.all.length + 1, prev: r.last ? r.end : '', at: new Date().toISOString(), ...line });
  const f = openSync(p.service, 'a');
  try { writeSync(f, `${text}\n`); fsyncSync(f); } finally { closeSync(f); }
  return sha256(text);
}

// ---------------------------------------------------------------- what the watcher says
const parse = (text: string | null): Partial<Line> => { try { return JSON.parse(text ?? '{}') ?? {}; } catch { return {}; } }; // clearanceProblem says so
const statusOf = (p: Place) => {
  const text = read(join(p.watch, 'status.json'));
  const s = parse(text);
  return { problem: W.clearanceProblem(text, Date.now(), W.MAX_LOOK_MS, MAX_FILE_MS), watcher: s.watcher, baseline: s.baseline, head: s.head };
};
const findingsNow = (p: Place): string[] => {
  try { const l = JSON.parse(linesOf(read(join(p.watch, 'record.jsonl')) ?? '').at(-1)!); return [...l.findings, ...l.maintenance, ...(l.unjudged ?? [])].slice(0, 5); } catch { return []; }
};
/**
 * The line to one watcher, known by its public key. ask() gives what it answered to this question, or null: no valid answer
 * within a second. An answer to another question, or signed by somebody else, counts as none. first: the first question.
 */
export function lineTo(p: Place, watcher: string, onCut: () => void, first?: string) {
  const key = createPublicKey({ key: Buffer.from(watcher, 'base64'), format: 'der', type: 'spki' });
  const open = new Map<string, (answer: string | null) => void>();
  let rest = '';
  const s = connect(W.pipeOf(p.watch)).setEncoding('utf8');
  s.on('error', () => {}); // "close" follows
  s.on('close', () => { onCut(); for (const done of open.values()) done(null); });
  s.on('data', (d) => {
    const lines = (rest + d).split('\n');
    rest = lines.pop()!;
    for (const l of lines) { const a = W.readSigned(l, key); if (a) open.get(a.question)?.(JSON.stringify(a)); }
  });
  return {
    ask: () => new Promise<string | null>((resolve) => {
      const question = first ?? randomUUID();
      first = undefined;
      const asked = performance.now();
      const done = (answer: string | null) => { clearTimeout(timer); open.delete(question); resolve(performance.now() - asked > MAX_ANSWER_MS ? null : answer); };
      const timer = setTimeout(done, MAX_ANSWER_MS, null);
      open.set(question, done);
      s.write(`${question}\n`);
    }),
    close: () => s.destroy(),
  };
}
/**
 * What makes the time since PPG's orderly end more than planned maintenance: a connection nobody authorized, a time in which
 * nobody looked, or tampering. Changes of the structure aren't in this list: the Product Owner reviews them with the new baseline.
 */
export function sinceClosing(p: Place, closed: Line, watcher?: string): string[] {
  if (closed.watcher !== watcher) return ['the watcher was started again, so nobody looked for a while'];
  const lines = linesOf(read(join(p.watch, 'record.jsonl')) ?? '');
  const from = lines.findIndex((l) => sha256(l) === closed.head);
  if (from < 0) return ["the watcher's record doesn't hold the line at which PPG closed"];
  const found = lines.slice(from + 1).flatMap((l) => (JSON.parse(l).findings as string[]).filter((f) => /^(session|record|log|clock|watch|watcher)\|/.test(f)));
  return [...new Set(found)];
}

// ---------------------------------------------------------------- the approval
/** null: the approval fits and stands in the service record now. Otherwise why it was refused; nothing is written then. */
export function approve(p: Place, signed: string): string | null {
  const a = W.readSigned(signed, p.approver);
  if (a?.use !== 'approval') return 'it is not signed by the approver, or was changed since';
  if (!/^REC-\d{4}-\d\d-\d\d-\d+$/.test(a.reference ?? '') || !a.decision?.trim()) return 'the reference or the decision is missing';
  const r = serviceRecord(p);
  if (r.problem) return `the service record is damaged: ${r.problem}`;
  if (r.all.some((l) => l.approval && W.readSigned(l.approval, p.approver)?.reference === a.reference)) return 'this reference was already used';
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
  add(p, { kind: 'approved', baseline: s.baseline, head: s.head, watcher: s.watcher, approval: signed });
  return null;
}

/**
 * null: "started" stands in the record, and PPG may serve as soon as the watcher answers. Otherwise why not.
 * first: PPG's first question. Its fingerprint stands in the record, so the watcher knows which line is PPG's own.
 */
export function startUp(p: Place, first = ''): string | null {
  const r = serviceRecord(p);
  if (r.problem) return `the service record is damaged: ${r.problem}`;
  if (r.last === null) return 'there is no service record, so the first start needs an approval';
  if (r.last.kind === 'stopped') return 'PPG was stopped, and no approval answers that stop';
  if (r.last.kind === 'started') { add(p, { kind: 'stopped', reasons: ['no orderly end'] }); return 'PPG had no orderly end'; }
  const s = statusOf(p);
  let problem = s.problem;
  if (r.last.kind === 'approved') {
    const a = W.readSigned(r.last.approval ?? null, p.approver);
    if (a?.use !== 'approval' || a.answers !== (r.last.prev || 'none')) problem = 'the approval in the service record is not valid';
  }
  if (r.last.watcher !== s.watcher) problem ??= 'another watcher answers';
  if (r.last.baseline !== s.baseline || r.last.head !== s.head) problem ??= "something was added to the watcher's record since";
  if (problem) {
    // After an orderly end, planned maintenance alone isn't a stop: it needs the approval of the window.
    const reasons = r.last.kind === 'closed' ? sinceClosing(p, r.last, s.watcher) : [problem, ...findingsNow(p)];
    if (reasons.length) add(p, { kind: 'stopped', reasons });
    return problem;
  }
  add(p, { kind: 'started', watcher: s.watcher, line: sha256(first), baseline: s.baseline, head: s.head });
  return null;
}
/** While PPG serves: anything but a clean answer of the same watcher, with the same baseline and an unchanged record, is a reason to stop. */
export function runningProblem(p: Place, own: string, answer: string | null): string | null {
  if (answer === null) return 'the watcher gave no valid answer';
  const r = serviceRecord(p);
  if (r.problem || r.end !== own) return "the last line of the service record isn't PPG's own";
  const s = parse(answer);
  return W.clearanceProblem(answer, Date.now(), W.MAX_LOOK_MS, MAX_ANSWER_MS) ?? (s.watcher !== r.last!.watcher ? 'another watcher answers'
    : s.baseline !== r.last!.baseline || s.head !== r.last!.head ? "something was added to the watcher's record" : null);
}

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
  function stop(reason: string): never {
    try { add(p, { kind: 'stopped', reasons: [reason, ...findingsNow(p)] }); } catch (e) { console.log(`SECURITY the stop couldn't be written: ${(e as Error).message}`); }
    console.log(`STOPPED ${reason}`);
    process.exit(3);
  }
  const line = lineTo(p, watcher!, () => stop('the line to the watcher is cut'), first);
  /** Returns only after a clean answer to a question asked now. Otherwise PPG ends here. */
  const allowed = async () => { const why = runningProblem(p, own, await line.ask()); if (why) stop(why); };
  await allowed();

  const pool = new pg.Pool({ host: '127.0.0.1', port: 55433, user: 'ppg_app', password: readFileSync(join(root, 'secrets', 'app.pw'), 'utf8').trim(), database: 'ppg', max: 8 });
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
      await allowed();
      await c.query('COMMIT');
      if (url.pathname === '/write') refusals = 0;
      res.end(JSON.stringify(rows[0]));
      c.release();
    } catch (e) {
      res.writeHead(503).end('busy');
      c.release(true);
      // One slow moment can refuse a save on each of the 8 connections, and once more. More than that means the guard doesn't work any more.
      if (/save_not_checked|watcher_not_clear|transaction timeout/.test((e as Error).message) && ++refusals === MAX_REFUSALS) stop(`the guard in the database refused ${MAX_REFUSALS} saves in a row`);
    }
  });
  server.listen(0, '127.0.0.1', () => console.log(`SERVING ${(server.address() as { port: number }).port}`));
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
