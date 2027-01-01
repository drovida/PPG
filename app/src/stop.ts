// How PPG stops (D-056, Decision 1 as approved on 30 December 2026; M3 part 1, for disposable test installations only).
//
// PPG asks the watcher (scripts/pg-watch.ts) before every operation, before every save and before it gives out anything it read. The
// watcher looks only after it was asked. No clean answer within a second, a cut line or a wrong signature stops PPG. With every
// question PPG also looks itself, as ppg_app: at the account ppg_watch, which can change its own password and defaults, and at
// the number of the last structure change (PO-R4-10). It compares both with the approved state, not with what the watcher says.
//
// A stop closes every connection to the database, is written into the service record, a file outside the database, and stays: after a
// restart, after the difference is repaired and after a crash. There is no way back here (M3 part 2) and no setting that switches it off.
import { createHash, createPublicKey, type KeyObject, randomUUID, verify } from 'node:crypto';
import { closeSync, constants, existsSync, fsyncSync, openSync, readFileSync, writeSync } from 'node:fs';
import { connect } from 'node:net';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { causeGroup, ServiceStopped } from './errors.ts';

/** What the rest of PPG knows of all this. */
export type Check = {
  /** Resolves only after a clean answer to a question asked now, and a clean look of PPG's own begun now. Otherwise PPG has stopped. */
  ask(): Promise<void>;
  stopped(): boolean;
  /** What a stop does at once, before it is even written down: end every connection to the database. */
  onStop(end: () => void): void;
  /** PPG's first question to the watcher, a random text. A save shows it to the guard in the database: another program that has PPG's password can't (save_guard.sql). */
  ticket: string;
  /**
   * A save with this transaction number is being sent now. What it gives back is called when the save is over. A stop writes down the
   * numbers of the saves whose user may have got no answer, so that PostgreSQL can be asked later what became of each.
   */
  saving(id: string): () => void;
  /** A reason of PPG's own. */
  stop(reason: string): void;
  /** An orderly end. */
  close(): Promise<void>;
};
/** What PPG saw itself, or why it saw nothing. */
export type Seen = [key: string, seen: string | null][] | string;
/** PPG's own way to look, on a connection of its own. lost: that connection ended. */
export type OpenLook = (lost: () => void) => Promise<{ look: (text: string) => Promise<Seen>; end: () => void }>;

type Line = { n: number; prev: string; at: string; kind: 'started' | 'closed' | 'stopped' | 'approved'; reasons?: string[]; saves?: string[]; watcher?: string; line?: string; baseline?: string; head?: string; log?: string; approval?: string; sum?: string };
/** service: PPG's own record. watch: the watcher's folder. approver: the Product Owner's public key. */
export type Place = { service: string; watch: string; approver: string };

const MAX_ANSWER_MS = 1_000;
const MAX_FILE_MS = 5_000; // only to judge an approval and a start; before PPG serves, it asks
const BETWEEN_MS = 250; // PPG also asks when nobody uses it
const RETRY_MS = 10_000; // a stop that couldn't be written is tried again
const UNANSWERED_MS = 2_000; // after a save PPG asks once more before it answers the user, and that takes a second at most
/**
 * The Product Owner's exception to D-056 for development on this one PC ends by itself (PO-R4-19): on 31 March 2027 at 00:00 UTC, or when
 * B9 is finished. After that PPG on PostgreSQL serves nobody. If the Product Owner confirms B9 earlier, that moment goes in here. It is
 * in the code, so nobody moves it without a commit, and it isn't moved to a later one without the Product Owner.
 */
const EXCEPTION_ENDS = Date.UTC(2027, 2, 31);
const exceptionProblem = () => (Date.now() < EXCEPTION_ENDS ? null : 'the exception for development on this one PC has ended (PO-R4-19), and only a new decision of the Product Owner lets PPG serve again');
const sha256 = (x: string) => createHash('sha256').update(x).digest('hex');
const linesOf = (text: string) => text.split('\n').filter(Boolean);

// ---------------------------------------------------------------- what the watcher and PPG have in common
/** Where the watcher of this folder answers. Anybody on this PC may ask; the answer holds no secret. */
export const pipeOf = (folder: string) => `\\\\.\\pipe\\ppg-watch-${sha256(resolve(folder).toLowerCase()).slice(0, 32)}`;
/**
 * The complete comparison may have begun this long ago. A save may then rely on the last look for half a second, and has another
 * half second to finish (save_guard.sql). So none enters PostgreSQL's last step later than 15 seconds after that beginning.
 */
export const MAX_LOOK_MS = 14_000;
/** null: not signed with this key, or changed since. */
export function readSigned(file: string | null, key: string | KeyObject = ''): Record<string, string> | null {
  try {
    const { text, signature } = JSON.parse(file ?? '');
    return verify(null, Buffer.from(text), key, Buffer.from(signature, 'base64')) ? JSON.parse(text) : null;
  } catch { return null; }
}
/** A record in which every line holds the SHA-256 of the line before it. head: the last line's, if known. */
export function recordProblem(text: string, head?: string): string | null {
  let prev = '';
  for (const [i, line] of linesOf(text).entries()) {
    let r: { n?: number; prev?: string };
    try { r = JSON.parse(line); } catch { return `record|line ${i + 1} can't be read`; }
    if (r?.n !== i + 1 || r.prev !== prev) return `record|line ${i + 1} doesn't follow from the line before it`;
    prev = sha256(line);
  }
  return head !== undefined && head !== prev ? 'record|its end is missing or was replaced' : null;
}
/** PPG may serve only while this is null. No news, old news and bad news all mean stop. at: the beginning of the last complete comparison; glance: the last quick look. */
export function clearanceProblem(status: string | null, now: number, maxLookMs: number, maxGlanceMs = 5000): string | null {
  let s: { at?: string; glance?: string; clear?: boolean };
  try { s = JSON.parse(status ?? ''); } catch { return 'the watcher has given no readable answer'; }
  if (s?.clear !== true) return "the watcher has open findings, or something was written that it hasn't judged yet";
  for (const [what, at, max] of [['look', s.at, maxLookMs], ['glance', s.glance, maxGlanceMs]] as const) {
    const age = now - Date.parse(at ?? '');
    // Two programs on one PC can read the clock a millisecond apart, so an answer given this moment can seem to come from the future.
    if (!(age >= -50 && age <= max)) return `the watcher's last ${what} isn't current (${age} ms)`;
  }
  return null;
}

// ---------------------------------------------------------------- the service record
/** The watcher replaces its status several times a second, so a reader can meet a moment without one. */
function read(file: string): string | null {
  for (let i = 0; ; i++) {
    try { return readFileSync(file, 'utf8'); } catch { if (i === 5) return null; }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
  }
}
export function serviceRecord(p: Place) {
  let text = '';
  let problem: string | null = null;
  try { text = existsSync(p.service) ? readFileSync(p.service, 'utf8') : ''; } catch { problem = "it can't be read"; }
  problem ??= text && !text.endsWith('\n') ? 'its last line is cut' : recordProblem(text);
  const lines = problem ? [] : linesOf(text);
  return { problem, all: lines.map((l) => JSON.parse(l) as Line), last: lines.length ? JSON.parse(lines.at(-1)!) as Line : null, end: lines.length ? sha256(lines.at(-1)!) : 'none' };
}
/** The fingerprint of a line itself. The next line holds one too, but the last line has no next one. */
const sumOf = ({ sum: _sum, ...line }: Line) => sha256(JSON.stringify(line));
/** Adds one line after the line `after` and waits until it is on the disk. Nothing is added to a damaged record. begin: only an approval may make a new one. */
export function add(p: Place, line: Omit<Line, 'n' | 'prev' | 'at'>, after = serviceRecord(p).end, begin = false) {
  const r = serviceRecord(p);
  if (r.problem) throw new Error(r.problem);
  if (r.end !== after) throw new Error("its last line isn't PPG's own");
  const all: Line = { n: r.all.length + 1, prev: r.last ? r.end : '', at: new Date().toISOString(), ...line };
  const text = JSON.stringify({ ...all, sum: sumOf(all) });
  const f = openSync(p.service, begin ? 'a' : constants.O_WRONLY | constants.O_APPEND);
  try { writeSync(f, `${text}\n`); fsyncSync(f); } finally { closeSync(f); }
  return sha256(text);
}

// ---------------------------------------------------------------- what the watcher says
const parse = (text: string | null): Partial<Line> => { try { return JSON.parse(text ?? '{}') ?? {}; } catch { return {}; } }; // clearanceProblem says so
export const statusOf = (p: Place) => {
  const text = read(join(p.watch, 'status.json'));
  const s = parse(text);
  return { problem: clearanceProblem(text, Date.now(), MAX_LOOK_MS, MAX_FILE_MS), watcher: s.watcher, baseline: s.baseline, head: s.head };
};
export const findingsNow = (p: Place): string[] => {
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
  const s = connect(pipeOf(p.watch)).setEncoding('utf8');
  s.on('error', () => {}); // "close" follows
  s.on('close', () => { onCut(); for (const done of open.values()) done(null); });
  s.on('data', (d) => {
    const lines = (rest + d).split('\n');
    rest = lines.pop()!;
    for (const l of lines) { const a = readSigned(l, key); if (a) open.get(a.question)?.(JSON.stringify(a)); }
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
    close: () => { s.destroy(); },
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

// ---------------------------------------------------------------- starting and serving
/** PPG itself serves only on this: an approval of the first start, signed for exactly these values, and after it nothing but orderly runs. */
function ownRecordProblem(p: Place, [first, ...rest]: Line[]): string | null {
  if ([first, ...rest].some((l) => l.sum !== sumOf(l))) return 'a line of the service record was changed';
  if (rest.some((l) => l.kind === 'stopped')) return 'PPG was stopped, and there is no way back yet (M3 part 2)';
  if (rest.some((l) => l.kind !== 'started' && l.kind !== 'closed')) return 'the service record holds an approval that PPG does not know (M3 part 2)';
  const a = readSigned(first.approval ?? null, p.approver);
  const fits = first.kind === 'approved' && a?.use === 'approval' && a.kind === 'first' && a.answers === 'none' && /^\d+ \d+$/.test(a.log ?? '')
    && (['baseline', 'head', 'log'] as const).every((k) => a[k] === first[k]);
  return fits ? null : 'the approval of the first start is not valid';
}
/**
 * null: "started" stands in the record, and PPG may serve as soon as the watcher answers. Otherwise why not.
 * first: PPG's first question. Its fingerprint stands in the record, so the watcher knows which line is PPG's own.
 * ppg: PPG itself, not the stand-in of scripts/pg-gate.ts, which also plays the way back.
 */
export function startUp(p: Place, first = '', ppg = false): string | null {
  const r = serviceRecord(p);
  if (r.problem) return `the service record is damaged: ${r.problem}`;
  if (r.last === null) return 'there is no service record, so the first start needs an approval';
  if (Date.parse(r.last.at) > Date.now()) return "the last line of the service record comes from the future, so the computer's clock was changed";
  if (r.last.kind === 'stopped') return 'PPG was stopped, and no approval answers that stop';
  if (r.last.kind === 'started') { add(p, { kind: 'stopped', reasons: ['no orderly end'] }, r.end); return 'PPG had no orderly end'; }
  const own = ppg ? ownRecordProblem(p, r.all) : null;
  if (own) return own;
  const s = statusOf(p);
  let problem = s.problem;
  if (r.last.kind === 'approved') {
    const a = readSigned(r.last.approval ?? null, p.approver);
    if (a?.use !== 'approval' || a.answers !== (r.last.prev || 'none')) problem = 'the approval in the service record is not valid';
  }
  if (r.last.watcher !== s.watcher) problem ??= 'another watcher answers';
  if (r.last.baseline !== s.baseline || r.last.head !== s.head) problem ??= "something was added to the watcher's record since";
  if (problem) {
    // After an orderly end, planned maintenance alone isn't a stop: it needs the approval of the window.
    const reasons = r.last.kind === 'closed' ? sinceClosing(p, r.last, s.watcher) : [problem, ...findingsNow(p)];
    if (reasons.length) add(p, { kind: 'stopped', reasons }, r.end);
    return problem;
  }
  add(p, { kind: 'started', watcher: s.watcher, line: sha256(first), baseline: s.baseline, head: s.head, log: r.last.log }, r.end);
  return null;
}
/** While PPG serves: anything but a clean answer of the same watcher, with the same baseline and an unchanged record, is a reason to stop. */
export function runningProblem(p: Place, own: string, answer: string | null): string | null {
  if (answer === null) return 'the watcher gave no valid answer';
  const r = serviceRecord(p);
  if (r.problem || r.end !== own) return "the last line of the service record isn't PPG's own";
  const s = parse(answer);
  return clearanceProblem(answer, Date.now(), MAX_LOOK_MS, MAX_ANSWER_MS) ?? (s.watcher !== r.last!.watcher ? 'another watcher answers'
    : s.baseline !== r.last!.baseline || s.head !== r.last!.head ? "something was added to the watcher's record" : null);
}

// ---------------------------------------------------------------- PPG's own look
const ACCOUNT = "(SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'ppg_watch')";
const RIGHT = 'd.dbid, d.classid, d.objid, d.objsubid, d.deptype';
/** The account ppg_watch: when it was written, its connections, its defaults and everything given to it. And the log of structure changes. */
export const LOOK = `SELECT 'role|ppg_watch' AS key, (SELECT version FROM ppg_watch.written) AS seen
  UNION ALL SELECT 'connections', string_agg(pid::text, ' ' ORDER BY pid) FROM pg_catalog.pg_stat_activity WHERE usename = 'ppg_watch'
  UNION ALL SELECT CASE s.setdatabase WHEN 0 THEN 'role settings|' ELSE format('database settings|%s|', coalesce(d.datname::text, s.setdatabase::text)) END || 'ppg_watch', array_to_string(s.setconfig, '; ') || ' ' || s.xmin
    FROM pg_catalog.pg_db_role_setting s LEFT JOIN pg_catalog.pg_database d ON d.oid = s.setdatabase WHERE s.setrole = ${ACCOUNT}
  UNION ALL SELECT 'rights|ppg_watch', string_agg(concat_ws(':', ${RIGHT}), ' ' ORDER BY ${RIGHT}) || ' ' || string_agg(d.xmin::text, ' ' ORDER BY ${RIGHT})
    FROM pg_catalog.pg_shdepend d WHERE d.refclassid = 'pg_catalog.pg_authid'::regclass AND d.refobjid = ${ACCOUNT}
  UNION ALL SELECT 'log', count(id) || ' ' || coalesce(max(id), 0) FROM ppg_privileged.ddl_log`;
/** What the baseline says about the account ppg_watch, in the words of LOOK. null: the file isn't the approved one, or doesn't name the account. */
export function approvedAccount(p: Place, baseline = ''): Map<string, string> | null {
  const text = read(join(p.watch, `baseline-${baseline}.json`));
  if (text === null || sha256(text) !== baseline) return null;
  const account = new Map<string, string>();
  for (const [k, [content, version]] of Object.entries(JSON.parse(text).lines as Record<string, [string, string]>)) {
    if (k === 'role|ppg_watch') account.set(k, version);
    else if (/^(role settings|database settings\|.+|rights)\|ppg_watch$/.test(k)) account.set(k, `${content} ${version}`);
  }
  return account.has('role|ppg_watch') ? account : null;
}
/**
 * seen: what PPG saw itself; null or a word: its look failed. answer: the watcher's first clean one, for the connections it names as its
 * own: it holds all that its account may have, always the same ones, so it can't name another one later.
 * log: how many structure changes the log held when PPG was approved, and the number of the last.
 */
export function accountProblem(approved: Map<string, string>, seen: Seen | null, answer: string | null, log?: string): string | null {
  if (seen === 'connection_lost') return "PPG's own look at the account ppg_watch failed, because the database couldn't be reached; no difference was seen";
  if (seen === null || typeof seen === 'string') return `PPG's own look at the account ppg_watch failed${seen ? ` (${seen})` : ''}`;
  const { connections, log: now, ...account } = Object.fromEntries(seen);
  const key = [...new Set([...approved.keys(), ...Object.keys(account)])].find((k) => approved.get(k) !== account[k]);
  if (key) return `the account ppg_watch isn't as approved, seen by PPG itself: ${key}`;
  if (log !== undefined && now !== log) return `the structure of the database was changed, perhaps also changed back: its log holds ${now} (how many, the last number) instead of ${log}`;
  const named = (parse(answer) as { connections?: unknown }).connections;
  return Array.isArray(named) && named.length && connections === [...named].sort((a, b) => a - b).join(' ') ? null : "the connections of ppg_watch aren't those the watcher named, seen by PPG itself";
}

/** Starts the check. It never throws: a PPG that may not start gets a check that is stopped already. */
export async function openStop(p: Place, openLook: OpenLook): Promise<Check> {
  let reasons: string[] | null = null; // why PPG has stopped
  let over = false; // an orderly end
  let own = ''; // the fingerprint of PPG's own line, the last of the record
  const ends: (() => void)[] = [];
  const saves = new Map<string, number>(); // by transaction number: when it was over
  const unanswered = () => [...saves].filter(([, at]) => performance.now() - at < UNANSWERED_MS).map(([id]) => id);
  let left: string[] = []; // those at the moment of the stop
  const first = randomUUID();
  let look = async (): Promise<Seen> => 'other';

  function stop(...why: string[]): void {
    if (reasons || over) return;
    reasons = why;
    left = unanswered();
    for (const end of ends) end();
    reasons = [...why, ...findingsNow(p)];
    console.error(`SECURITY: PPG has stopped: ${why.join('; ')}.`);
    write();
  }
  function write(): void {
    try { add(p, { kind: 'stopped', reasons: reasons!, ...(left.length ? { saves: left } : {}) }, own); } catch (err) {
      console.error(`SECURITY: the stop couldn't be written into the service record: ${(err as Error).message}. PPG stays stopped and tries again.`);
      setTimeout(write, RETRY_MS).unref();
    }
  }
  let ask = async (): Promise<void> => { throw new ServiceStopped(); };
  const check: Check = {
    ask: () => ask(),
    stopped: () => reasons !== null,
    onStop: (end) => { ends.push(end); if (reasons) end(); },
    ticket: first,
    saving(id) {
      for (const [old, at] of saves) if (performance.now() - at >= UNANSWERED_MS) saves.delete(old);
      saves.set(id, Infinity);
      return () => { saves.set(id, performance.now()); };
    },
    stop,
    async close() {
      await ask().catch(() => {}); // a difference at the last moment is a stop, not an orderly end
      if (reasons || over) return;
      over = true;
      const { watcher, baseline, head, log } = serviceRecord(p).last ?? {};
      try { add(p, { kind: 'closed', watcher, baseline, head, log }, own); } catch (err) { console.error(`SECURITY: the orderly end couldn't be written into the service record: ${(err as Error).message}.`); }
      for (const end of ends) end();
    },
  };

  let refused: string | null;
  try { refused = exceptionProblem() ?? startUp(p, first, true); } catch (err) { refused = `the service record can't be written: ${(err as Error).message}`; }
  if (refused) {
    reasons = [refused];
    console.error(`PPG did not start: ${refused}.`);
    return check;
  }
  const { end, last } = serviceRecord(p);
  own = end;
  const line = lineTo(p, last!.watcher!, () => stop('the line to the watcher is cut'), first);
  ends.push(line.close);
  // Before the first clean answer, PPG doesn't even connect to the database.
  const named = await line.ask();
  const problem = runningProblem(p, own, named);
  if (problem) { stop(problem); return check; }
  const account = approvedAccount(p, last!.baseline);
  if (!account) { stop("the approved state of the account ppg_watch can't be read"); return check; }
  try {
    const eye = await openLook(() => stop("the connection of PPG's own look was lost, because it or the database ended; no difference was seen"));
    check.onStop(eye.end);
    look = () => eye.look(LOOK).catch(causeGroup);
  } catch (err) {
    stop(`PostgreSQL refused PPG's own look (${(err as { code?: string }).code ?? causeGroup(err)})`);
    return check;
  }

  // A look that begins only now. One that is already under way could have missed what happened before the question.
  let busy: Promise<unknown> = Promise.resolve();
  let next: Promise<Seen> | undefined;
  const lookNow = () => (next ??= busy.then(() => { next = undefined; const one = look(); busy = one; return one; }));
  const inTime = (seen: Promise<Seen>) => new Promise<Seen>((done) => {
    const timer = setTimeout(done, MAX_ANSWER_MS, 'timeout');
    void seen.then((s) => { clearTimeout(timer); done(s); });
  });
  ask = async () => {
    if (reasons || over) throw new ServiceStopped();
    const [answer, seen] = await Promise.all([line.ask(), inTime(lookNow())]);
    const why = [exceptionProblem(), runningProblem(p, own, answer), accountProblem(account, seen, named, last!.log)].filter((x) => x !== null); // both are written down
    if (why.length) stop(...why);
    if (why.length || reasons || over) throw new ServiceStopped();
  };
  await ask().catch(() => {});
  void (async () => { while (!reasons && !over) { await sleep(BETWEEN_MS, undefined, { ref: false }); await ask().catch(() => {}); } })();
  return check;
}
