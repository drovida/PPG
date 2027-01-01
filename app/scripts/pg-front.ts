// PROPOSED, NOT APPROVED: what still answers while PPG is stopped (Decision 1, rule 3). It plays a part in the tests only; B6 isn't started.
//
//   node scripts/pg-front.ts --throwaway <folder> [--count-for <seconds, 600 unless said>]
//
// It holds the port and starts the stand-in for PPG (pg-gate.ts serve) as a program of its own. While that one serves, every request is
// passed on. Once it has ended, its connections to the database are gone, and this program answers by itself: stopped. It has no way to
// the database: no driver, no password and no code that asks for one. So no request that reaches a stopped PPG can touch a table.
//
// A sign-out gets the truth and is counted (PO-R4-03, PO-R4-04): the first one has a line at once, the further ones of the next ten
// minutes one line with their number, written when the time is over or at an orderly end. A crash before that loses the number. The
// lines go into a file, each with the fingerprint of the one before, as in src/failure-record.ts. The reason of the stop isn't written
// here: the program that stopped did that itself, in the service record.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, openSync, readFileSync, writeSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';

const args = process.argv.slice(2);
const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const root = resolve(flag('--throwaway') ?? '.');
if (!root.toLowerCase().startsWith(join(homedir(), 'PPG_TierC').toLowerCase() + sep)) {
  console.error('STOPPED: this stand-in runs only with --throwaway <a folder in PPG_TierC>.');
  process.exit(1);
}
const COUNT_FOR_MS = Number(flag('--count-for') ?? 600) * 1000;
const FILE = join(root, 'service', 'failures.jsonl');

/** Adds one line and waits until it is on the disk. */
function add(line: object) {
  const text = existsSync(FILE) ? readFileSync(FILE, 'utf8') : '';
  const previous = text.trimEnd().split('\n').at(-1);
  const f = openSync(FILE, 'a', 0o600);
  try {
    writeSync(f, `${text === '' || text.endsWith('\n') ? '' : '\n'}${JSON.stringify({ ...line, previous: previous ? createHash('sha256').update(previous).digest('hex') : null })}\n`);
    fsyncSync(f);
  } finally { closeSync(f); }
}
let counting: { first: string; last: string; count: number } | undefined; // the sign-outs after the one that has its own line
let timer: NodeJS.Timeout | undefined;
function settle() {
  clearTimeout(timer);
  const c = counting;
  counting = undefined;
  try { if (c?.count) add({ event: 'logout_unidentified_total', at: new Date().toISOString(), ...c }); } catch (e) { console.log(`SECURITY ${c?.count} refused sign-outs couldn't be written down: ${(e as Error).message}`); }
}
function notSignedOut(session: 'not_ended' | 'unknown', cause: string) {
  const at = new Date().toISOString();
  if (counting) { Object.assign(counting, { first: counting.first || at, last: at, count: counting.count + 1 }); return; }
  try {
    add({ event: 'logout_unidentified', at, session, cause });
    counting = { first: '', last: '', count: 0 };
    timer = setTimeout(settle, COUNT_FOR_MS);
  } catch (e) { console.log(`SECURITY a refused sign-out couldn't be written down: ${(e as Error).message}`); } // the next one tries again
}

let serving = 0; // the port of the program behind this one
const ppg = spawn(process.execPath, [join(import.meta.dirname, 'pg-gate.ts'), 'serve', '--throwaway', root], { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] });
let said = '';
ppg.stdout.on('data', (d) => { process.stdout.write(d); said += d; serving = Number(said.match(/^SERVING (\d+)/m)?.[1] ?? 0); });
ppg.stdin.on('error', () => {});
ppg.on('exit', () => { serving = 0; said = ''; });

const server = createServer(async (req, res) => {
  const say = (status: number, error: string, message: string) => { res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify({ error, message })); };
  const logout = req.method === 'POST' && /^\/logout(\?|$)/.test(req.url ?? '');
  if (logout && !/^Bearer [A-Za-z0-9_-]{20,200}$/.test(req.headers.authorization ?? '')) { say(401, 'unauthenticated', 'Please sign in.'); return; }
  if (serving) {
    const answer = await fetch(`http://127.0.0.1:${serving}${req.url}`, { method: req.method }).then(async (r) => ({ status: r.status, text: await r.text() }), () => null);
    if (answer) { res.writeHead(answer.status).end(answer.text); return; }
    // It ended while it worked on this request. What it had saved by then isn't known here, so nobody may be told that nothing was saved.
    if (logout) notSignedOut('unknown', 'connection_lost');
    say(503, 'not_confirmed', logout ? 'The server did not confirm that you were signed out. This device has forgotten your sign-in.' : 'PPG stopped before it answered. It is not known whether this was saved.');
    return;
  }
  if (logout) notSignedOut('not_ended', 'service_stopped');
  say(503, 'service_stopped', logout ? 'You were not signed out on the server, because PPG has stopped. This device has forgotten your sign-in.' : 'PPG has stopped. Nothing was read or saved.');
}).listen(0, '127.0.0.1', () => { console.log(`OPEN ${(server.address() as { port: number }).port}`); });

process.stdin.on('data', () => { // an orderly end
  settle();
  const end = () => process.exit(0);
  if (ppg.exitCode !== null) end();
  ppg.on('exit', end);
  ppg.stdin.write('end\n');
});
