// OI-017 local trial: the parts of the runner that can be tested without PostgreSQL.
// Tests: node --test lib.test.mjs
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export class Stop extends Error {}
export const stop = (message) => { throw new Stop(message); };
export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const GB = 1024 ** 3;

// ---------------------------------------------------------------- watching memory and disk (plan 3.1)
export const START_MEMORY = 2 * GB;
export const MIN_DISK = 5 * GB;
const MAX_GAP = 15_000;

/** Why the trial must stop, or null. "readings" are { at, memory, disk }, oldest first; "now" is when they are judged. */
export function watchProblem(readings, now) {
  const times = [...readings.map((r) => r.at), now];
  if (times.some((t, i) => i > 0 && t - times[i - 1] > MAX_GAP)) return 'More than 15 seconds passed between two memory readings.';
  const last = readings.at(-1);
  if (!last || ![last.memory, last.disk].every((n) => Number.isFinite(n) && n > 0)) return 'A memory or disk reading failed.';
  if (last.memory < 0.5 * GB) return 'Less than 0.5 GB of memory was available.';
  if (readings.length >= 3 && readings.slice(-3).every((r) => r.memory < GB)) return 'Less than 1 GB of memory was available in three readings in a row.';
  if (last.disk < MIN_DISK) return 'Less than 5 GB of disk space was free.';
  return null;
}

/** Reads every 5 seconds until end(). The first problem is kept, and the program that is running then is ended. */
export function startWatch(read, every = 5000) {
  const watch = { readings: [], problem: null, child: null };
  const take = () => {
    const at = Date.now();
    let reading;
    try { reading = { at, ...read() }; } catch { reading = { at, memory: NaN, disk: NaN }; }
    watch.readings.push(reading);
    watch.problem ??= watchProblem(watch.readings, at);
    if (watch.problem) watch.child?.kill();
  };
  take();
  const timer = setInterval(take, every);
  watch.end = () => { clearInterval(timer); take(); };
  return watch;
}

// ---------------------------------------------------------------- running a program
/** Runs a program without blocking, so that the watch goes on. "always" is for stopping the server: it also runs after a watch problem. */
export function runProgram(program, args, { env, outFile, timeout = 600_000, allowFail = false, always = false, watch = null }) {
  if (watch?.problem && !always) stop(watch.problem);
  const name = path.basename(program);
  const fd = outFile ? fs.openSync(outFile, 'a') : undefined;
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { env, windowsHide: true, stdio: fd === undefined ? ['ignore', 'pipe', 'pipe'] : ['ignore', fd, fd] });
    const output = { stdout: '', stderr: '' };
    for (const key of ['stdout', 'stderr']) child[key]?.setEncoding('utf8').on('data', (text) => { output[key] += text; });
    let late = false;
    const timer = setTimeout(() => { late = true; child.kill(); }, timeout);
    if (watch && !always) watch.child = child;
    let finished = false;
    const finish = (action) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (watch?.child === child) watch.child = null;
      if (fd !== undefined) fs.closeSync(fd);
      action();
    };
    child.once('error', (error) => finish(() => reject(new Stop(`${name} could not run: ${error.message}`))));
    // With an output file, "exit" is enough: the server keeps the file open after pg_ctl has ended.
    child.once(fd === undefined ? 'close' : 'exit', (status) => finish(() => {
      if (watch?.problem && !always) return reject(new Stop(watch.problem));
      if (late) return reject(new Stop(`${name} took longer than ${timeout / 1000} seconds.`));
      if (status !== 0 && !allowFail) return reject(new Stop(`${name} ended with code ${status}. ${output.stderr || `See ${outFile}`}`));
      resolve({ status, ...output });
    }));
  });
}

// ---------------------------------------------------------------- fingerprints
// Line endings are ignored in this comparison only, because Git may change them.
export const reviewedHash = (file) => sha256(fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n'));

/** Compares files with the reviewed list. "files" maps the listed name to the place of the file. */
export function compareWithList(listText, files) {
  const listed = new Map(listText.trim().split(/\r?\n/).map((line) => line.split('  ').reverse()));
  for (const [name, file] of files) {
    if (!listed.has(name)) stop(`${name} is not in the list of reviewed files.`);
    if (listed.get(name) !== reviewedHash(file)) stop(`${name} has changed since the list of reviewed files was made.`);
  }
  if (listed.size !== files.size) stop('A reviewed file is missing.');
}

// ---------------------------------------------------------------- expected lines (plan 7)
const all = (prefix, names) => names.map((name) => `${prefix}.${name}`);
// Columns that the SET STATISTICS 0 remedy covers. Organization IDs are outside it.
const TEXT_AND_AMOUNTS = ['item_label', 'item_amount', 'item_amount_over', 'unit_name', 'unit_name_range'];
const ORGANIZATION_IDS = ['item_org', 'unit_org'];
const PAIRS = [...TEXT_AND_AMOUNTS, ...ORGANIZATION_IDS];
// The matched comparison (39_t19_hidden_change.sql) runs in "before" and "cleared" only (plan 6.2).
const matched = (phase) => (phase === 'zero' ? [] : ['hidden_changed', 'hidden_control', ...PAIRS.map((x) => `${x}.hidden`)]);
const estimates = (phase) => all(`T19.${phase}`, ['rows_hidden', 'control', ...PAIRS, ...matched(phase)]);

export const EXPECTED = {
  SETUP: all('SETUP', ['login_role', 'no_context', 'own_rows', 'other_rows', 'other_insert', 'no_role_switch', 'not_member']),
  'T25(1)': all('T25.1', ['alter_table', 'create_policy', 'grant', 'default_privileges', 'fn_security', 'fn_provisioner', 'fn_audit_writer']),
  'T25(2)': all('T25.2', ['policy', 'trigger', 'function', 'table', 'dep_index', 'dep_policy', 'order', 'end_rows']),
  'T25(3)': all('T25.3', ['source', 'marker', 'wrong_function_at_end', 'wrong_function_at_drop', 'unknown_event']),
  'T25(4)': all('T25.4', ['no_force', 'create_policy', 'drop_policy', 'drop_guard', 'catalog_unchanged']),
  'T25(6)': all('T25.6', ['owner', 'event_triggers', 'role_attributes', 'no_extra_rights', 'rights_restored', 'probe_undone',
    'restore_function', 'restore_event_triggers', 'restore_logging', 'without_schema_usage',
    ...['event', 'command_tag', 'object_type', 'schema_name', 'object_identity', 'in_extension', 'login_role', 'set_role', 'txid',
      'is_original', 'is_normal', 'is_temporary', 'no_objects'].map((x) => `without_${x}`),
    ...['L', 'S'].flatMap((design) => ['read_users', 'write_table', 'create_role'].map((x) => `${design}_${x}`))]),
  'T19(i)': all('T19.i', ['postgres', 'ppg_app', 'ppg_security', 'ppg_provisioner', 'ppg_audit_writer', 'ppg_owner', 'ppg_backup_pg_stats',
    'ppg_backup_ext', 'app_unprotected_table', 'active_app', 'active_owner', 'inactive_backup', 'force_is_the_cause', 'rolled_back']),
  'T19(ii)': ['T19.f2.statistics_exist', ...all('T19.f2.leakproof', ['texteq', 'text_ge', 'text_lt', 'uuid_eq', 'numeric_eq', 'numeric_gt']),
    ...estimates('before')],
  'T19(iii)': ['T19.iii.old_statistics_left', ...estimates('zero'), 'T19.iii.cleared', ...estimates('cleared'), 'T19.cleanup'],
  'T19(v)': all('T19.v', ['size_units', 'size_trial_item', 'counters']),
};
// Comparisons must say "differs=yes" or "differs=no". The other observations (RECORD) may say anything.
const COMPARISON = new RegExp(`^T19\\.(before|zero|cleared)\\.(${PAIRS.join('|')})(\\.hidden)?$`);
const OBSERVATION = /^(T25\.2\.end_rows|T25\.3\.wrong_function_at_drop|T25\.6\.S_.*|T19\.i\.ppg_backup_pg_stats|T19\.f2\.leakproof\..*|T19\.iii\.old_statistics_left|T19\.v\..*)$/;

export function readLines(text, results) {
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/(RESULT|RECORD)\|([^|]+)\|([^|]*)\|(.*)$/);
    if (!match) continue;
    if (results.has(match[2])) stop(`Result ${match[2]} appeared twice.`);
    results.set(match[2], { kind: match[1], outcome: match[3], detail: match[4] });
  }
}

/** Every expected line that is not an observation is a check: "pass", or else it counts as failed. */
function lineState(results, id) {
  const line = results.get(id);
  if (!line) return 'NOT RUN';
  if (COMPARISON.test(id)) return line.kind === 'RECORD' && /^differs=(yes|no)$/.test(line.outcome) ? 'recorded' : 'fail';
  if (OBSERVATION.test(id)) return line.kind === 'RECORD' ? 'recorded' : 'fail';
  return line.kind === 'RESULT' && line.outcome === 'pass' ? 'pass' : 'fail';
}

// ---------------------------------------------------------------- one result for each test (plan 6)
// Only the matched comparison decides (plan 6.2). The comparison with an absent value is recorded beside it.
const different = (results, phase, names) => names.filter((x) => results.get(`T19.${phase}.${x}.hidden`)?.outcome === 'differs=yes');

function judgeEstimates(results) {
  const states = EXPECTED['T19(ii)'].map((id) => lineState(results, id));
  if (states.includes('NOT RUN')) return { result: 'NOT RUN', reason: 'Lines are missing.' };
  if (states.includes('fail')) return { result: 'INCONCLUSIVE', reason: 'The statistics, the hidden rows, the change of the hidden rows or a control are not as required.' };
  const content = different(results, 'before', TEXT_AND_AMOUNTS);
  const ids = different(results, 'before', ORGANIZATION_IDS);
  return { result: 'RECORDED', content, reason: `Estimates that change when only hidden rows change. Text or amounts: ${content.join(', ') || 'none'}. Organization IDs: ${ids.join(', ') || 'none'}.` };
}

/** T19(iii) is required only when T19(ii) is valid and shows a difference for text or an amount. */
export const remedyRequired = (results) => Boolean(judgeEstimates(results).content?.length);

function judgeRemedy(results) {
  if (!remedyRequired(results)) {
    const ii = judgeEstimates(results);
    return { result: 'NOT REQUIRED', reason: ii.result === 'RECORDED' ? 'T19(ii) shows no difference for text or amounts.' : `T19(ii) is ${ii.result}, so the rule does not ask for it.` };
  }
  const states = EXPECTED['T19(iii)'].filter((id) => id !== 'T19.cleanup').map((id) => lineState(results, id));
  if (states.includes('NOT RUN')) return { result: 'NOT RUN', reason: 'Lines are missing.' };
  if (states.includes('fail')) return { result: 'INCONCLUSIVE', reason: 'A control differs, hidden rows are visible or were not changed, or the statistics were not cleared.' };
  const left = different(results, 'cleared', TEXT_AND_AMOUNTS);
  const cleanup = lineState(results, 'T19.cleanup') === 'fail' ? ' The old settings were not put back.' : '';
  return { result: 'RECORDED', reason: (left.length ? `The fix does not work: ${left.join(', ')} still differ.` : 'The fix works: no text or amount pair differs after clearing.') + cleanup };
}

export function judge(results) {
  const tests = new Map();
  for (const [test, ids] of Object.entries(EXPECTED)) {
    if (test === 'T19(ii)') { tests.set(test, judgeEstimates(results)); continue; }
    if (test === 'T19(iii)') { tests.set(test, judgeRemedy(results)); continue; }
    const named = (state) => ids.filter((id) => lineState(results, id) === state);
    const [failed, missing] = [named('fail'), named('NOT RUN')];
    const prerequisites = test === 'T25(6)' ? ['T25(1)', 'T25(2)', 'T25(3)', 'T25(4)'].filter((t) => tests.get(t).result !== 'PASS') : [];
    if (missing.length === ids.length) tests.set(test, { result: 'NOT RUN', reason: 'No line appeared.' });
    else if (prerequisites.length) tests.set(test, { result: 'INCONCLUSIVE', reason: `Not PASS: ${prerequisites.join(', ')}.` });
    else if (failed.length) tests.set(test, { result: 'FAIL', reason: failed.join(', ') });
    else if (missing.length) tests.set(test, { result: 'NOT RUN', reason: `Missing: ${missing.join(', ')}.` });
    else tests.set(test, { result: test === 'T19(v)' ? 'RECORDED' : 'PASS', reason: '' });
  }
  return [...tests].map(([test, { result, reason }]) => ({ test, result, reason }));
}

/** Every expected or received line with its state, for the evidence. */
export function listLines(results) {
  const expected = Object.entries(EXPECTED).flatMap(([test, ids]) => (test === 'T19(iii)' && !remedyRequired(results) ? [] : ids));
  return [...new Set([...expected, ...results.keys()])].map((id) => ({
    id, state: expected.includes(id) ? lineState(results, id) : 'UNEXPECTED', outcome: results.get(id)?.outcome ?? '', detail: results.get(id)?.detail ?? '',
  }));
}

// ---------------------------------------------------------------- evidence (plan 7)
/** Writes the evidence, the list of fingerprints and the report. "problems" is empty only for a complete run. */
export function saveEvidence({ out, meta, results, scripts, readings, token, serverLog }) {
  const problems = [...meta.problems];
  const forbidden = [token, sha256(token)];
  const hasSecret = (text) => forbidden.some((value) => text.includes(value));
  const clean = (text) => text.replaceAll(new RegExp(forbidden.join('|'), 'g'), '(removed)');
  // The token is removed before anything is written, and the run is then incomplete (S2-03).
  const write = (name, text) => {
    if (hasSecret(text)) problems.push(`THE SESSION TOKEN APPEARED in ${name}. It was removed before saving.`);
    fs.writeFileSync(path.join(out, name), clean(text), { flag: 'wx' });
  };
  const lines = listLines(results);
  const tests = judge(results);
  for (const { id } of lines.filter((l) => l.state === 'UNEXPECTED')) problems.push(`Unexpected line: ${id}.`);
  const missing = lines.filter((l) => l.state === 'NOT RUN').length;
  if (missing) problems.push(`${missing} expected lines are missing.`);
  for (const { name, status } of scripts.filter((s) => s.status !== 0)) problems.push(`${name} did not end normally (code ${status}).`);
  if (readings.length === 0 || readings.some((r, i) => i > 0 && r.at - readings[i - 1].at > MAX_GAP)) problems.push('The memory readings have a gap.');

  write('memory.json', JSON.stringify(readings.map((r) => ({ ...r, at: new Date(r.at).toISOString() })), null, 1));
  write('results.json', JSON.stringify({ meta, tests, scripts, lines }, null, 2));
  if (!fs.existsSync(serverLog)) problems.push('There is no server log.');
  else if (hasSecret(fs.readFileSync(serverLog, 'utf8'))) problems.push('THE SERVER LOG HOLDS THE SESSION TOKEN. It was not copied.');
  else fs.copyFileSync(serverLog, path.join(out, 'server.log'), fs.constants.COPYFILE_EXCL);

  // Also the program output, which was written during the run (S3-01).
  const filesIn = () => fs.readdirSync(out, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(out, f)).isFile()).sort();
  for (const f of filesIn()) {
    const text = fs.readFileSync(path.join(out, f), 'utf8');
    if (hasSecret(text)) {
      problems.push(`THE SESSION TOKEN APPEARED in ${f.replaceAll('\\', '/')}. It was removed.`);
      fs.writeFileSync(path.join(out, f), clean(text));
    }
  }
  const files = filesIn();
  const hash = (f) => sha256(fs.readFileSync(path.join(out, f)));
  const list = files.map((f) => `${hash(f)}  ${f.replaceAll('\\', '/')}`);
  fs.writeFileSync(path.join(out, 'SHA256SUMS.txt'), `${list.join('\n')}\n`, { flag: 'wx' });
  if (!files.every((f, i) => list[i].startsWith(hash(f)))) problems.push('The evidence changed while it was being checked.');
  const leaks = files.filter((f) => hasSecret(fs.readFileSync(path.join(out, f), 'utf8')));
  if (leaks.length) problems.push(`THE SESSION TOKEN WAS FOUND in ${leaks.join(', ')}. Do not share or commit this folder.`);

  // The report is outside the list, because it names the fingerprint of the list.
  write('REPORT.md', [
    `# OI-017 trial run ${meta.runId}`, '',
    `**${problems.length ? 'INCOMPLETE. This run supports no decision.' : 'COMPLETE'}**`, '',
    ...problems.map((p) => `- ${p}`), ...(problems.length ? [''] : []),
    '| Test | Result | Reason |', '|---|---|---|', ...tests.map((t) => `| ${t.test} | ${t.result} | ${t.reason} |`), '',
    `- Repository commit: ${meta.commit}`, `- PostgreSQL: ${meta.version}, archive SHA-256 ${meta.zipSha256}`,
    `- Started ${meta.started}, finished ${meta.finished}`,
    `- Lowest available memory: ${(Math.min(...readings.map((r) => r.memory)) / GB).toFixed(2)} GB in ${readings.length} readings`,
    `- SHA-256 of SHA256SUMS.txt: ${hash('SHA256SUMS.txt')}`, '',
  ].join('\n'));
  for (const f of [...files, 'SHA256SUMS.txt', 'REPORT.md']) fs.chmodSync(path.join(out, f), 0o444);
  return { problems, tests };
}
