// OI-017 local trial runner. Plan: ../OI-017_ADR_DRAFTS/PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md
//
//   node trial.mjs check                              looks at the PC and the scripts, changes nothing
//   node trial.mjs download --installation-approved   downloads one file and verifies it
//   node trial.mjs create   --installation-approved   unpacks it and creates the database instance
//   node trial.mjs test     --installation-approved   starts it, runs the tests, saves evidence, stops it
//   node trial.mjs stop     --installation-approved   stops the server if it is still running
//
// The flag may be used only after the Product Owner has approved installation in writing.
// Node.js built-ins only. This script never deletes anything and creates no password.

import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import {
  compareWithList, judge, MIN_DISK, readLines, remedyRequired, runProgram, saveEvidence, sha256, START_MEMORY, startWatch, stop, Stop,
} from './lib.mjs';

// ---------------------------------------------------------------- fixed values (plan sections 2 and 3)
const URL_ZIP = 'https://get.enterprisedb.com/postgresql/postgresql-18.7-4-windows-x64-binaries.zip';
const ZIP_SIZE = 389514203;
const ZIP_SHA256 = 'c9bf7cec5fc3943bd89a3212db22d23394b1b14fa021432395bd1cbd05e77347';
const VERSION = '18.7';
const ROOT = 'C:\\Users\\HP\\PPG_Trial\\oi017';
const EVIDENCE = 'C:\\Users\\HP\\PPG_Trial_Evidence\\oi017';
const HOST = '127.0.0.1';
const PORT = 55432;

const ZIP = path.join(ROOT, 'postgresql.zip');
const PROGRAM = path.join(ROOT, 'program');
const BIN = path.join(PROGRAM, 'pgsql', 'bin');
const DATA = path.join(ROOT, 'data');
const TEMP = path.join(ROOT, 'temp');
const SERVER_LOG = path.join(ROOT, 'server.log');
const CONTROL_LOG = path.join(ROOT, 'pg_ctl.log');
const CREATE_MEMORY = path.join(ROOT, 'memory-create.json');
const DUMP = path.join(ROOT, 'trial_t25.dump');
// The same random number in both places shows that the database folder was finished by this trial.
const MARKERS = [path.join(ROOT, 'instance.txt'), path.join(DATA, 'oi017-trial.txt')];
const SYSTEM32 = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');
const POWERSHELL = path.join(SYSTEM32, 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const KASPERSKY = 'C:\\Program Files (x86)\\Kaspersky Lab';
const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const PLAN = '../OI-017_ADR_DRAFTS/PPG_OI-017_LOCAL_TRIAL_PLAN_v1.0.md';
const LIST = 'SHA256SUMS.txt';

const say = (message) => console.log(message);
let watch = null;

// ---------------------------------------------------------------- helpers
// Child programs get a short, fixed environment, so no personal setting can change a result.
const run = (program, args, { env = {}, ...options } = {}) => runProgram(program, args, {
  watch,
  env: {
    SystemRoot: process.env.SystemRoot, PATH: SYSTEM32, ...(fs.existsSync(TEMP) ? { TEMP, TMP: TEMP } : {}),
    PGCLIENTENCODING: 'UTF8', PGCONNECT_TIMEOUT: '10', PGSSLMODE: 'disable', PGGSSENCMODE: 'disable', ...env,
  },
  ...options,
});

const portInUse = () => new Promise((resolve) => {
  const socket = net.connect({ host: HOST, port: PORT });
  socket.setTimeout(2000);
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('timeout', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => resolve(false));
});

// Refuses a folder that is reached through a link or junction.
function refuseLinks(target) {
  for (let p = target; p !== path.dirname(p); p = path.dirname(p)) {
    if (fs.existsSync(p) && fs.lstatSync(p).isSymbolicLink()) stop(`${p} is a link. The trial uses real folders only.`);
  }
}

// Every level below a folder (S2-05). Not readdirSync's "recursive": it follows folder links.
function refuseLinksInside(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const item = path.join(folder, entry.name);
    if (entry.isSymbolicLink()) stop(`${item} is a link. The trial uses real folders only.`);
    if (entry.isDirectory()) refuseLinksInside(item);
  }
}

/** The signed-in Windows user, and who may use a folder, as security IDs (the same in every language). */
async function windowsRights(folder) {
  const command = '$me = [System.Security.Principal.WindowsIdentity]::GetCurrent(); $me.Name; $me.User.Value; '
    + '[System.IO.Directory]::GetAccessControl($env:PPG_FOLDER).GetAccessRules($true, $true, [System.Security.Principal.SecurityIdentifier]) '
    + "| Where-Object { $_.AccessControlType -eq 'Allow' } | ForEach-Object { $_.IdentityReference.Value }";
  const { stdout } = await run(POWERSHELL, ['-NoProfile', '-NonInteractive', '-Command', command], { env: { PPG_FOLDER: folder } });
  const [name, me, ...allowed] = stdout.trim().split(/\s*\r?\n/);
  return { name, me, allowed };
}

// Only this user, the system account and administrators may have access (plan 3.2). No right is changed.
async function checkRights(folder) {
  const { me, allowed } = await windowsRights(folder);
  const others = allowed.filter((sid) => ![me, 'S-1-5-18', 'S-1-5-32-544'].includes(sid));
  if (allowed.length === 0 || others.length) stop(`Someone else may have access to ${folder}: ${others.join(', ') || 'the rights could not be read'}.`);
  say(`Only this user, the system account and administrators have access to ${folder}.`);
}

// Every stage that uses the trial folder starts here (F2). The folder may hold only what this
// script makes, nothing in it may be a link, and "data" must carry this trial's own marker.
function checkTrialFolder({ created }) {
  if (!fs.existsSync(ROOT)) stop(`${ROOT} does not exist. Run the download stage first.`);
  refuseLinks(ROOT);
  const allowed = (created ? [ZIP, TEMP, PROGRAM, DATA, SERVER_LOG, CONTROL_LOG, CREATE_MEMORY, DUMP, MARKERS[0]] : [ZIP]).map((p) => path.basename(p));
  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) stop(`${entry.name} in the trial folder is a link.`);
    if (!allowed.includes(entry.name)) stop(`Unexpected item in the trial folder: ${entry.name}. Nothing was changed.`);
  }
  if (!fs.existsSync(ZIP) || !fs.lstatSync(ZIP).isFile()) stop('The downloaded file is missing.');
  if (!created) return;
  for (const folder of [PROGRAM, DATA]) refuseLinksInside(folder);
  if (!MARKERS.every((file) => fs.existsSync(file)) || fs.readFileSync(MARKERS[0], 'utf8') !== fs.readFileSync(MARKERS[1], 'utf8')) {
    stop('The database folder does not belong to this trial, or the create stage did not finish.');
  }
  if (fs.readdirSync(path.join(DATA, 'pg_tblspc')).length) stop('The database uses a folder outside the trial.');
}

// The runner, every SQL file and the plan, each with its name in the list of reviewed files (F10).
const scriptNames = () => ['trial.mjs', 'lib.mjs', ...fs.readdirSync(path.join(SCRIPTS, 'sql')).sort().map((f) => `sql/${f}`), PLAN];
const reviewedList = () => fs.readFileSync(path.join(SCRIPTS, LIST), 'utf8');

/** The scripts must be exactly the reviewed ones, and the whole of them must be in the current commit. Returns the commit. */
async function checkScripts() {
  const names = scriptNames();
  compareWithList(reviewedList(), new Map(names.map((name) => [name, path.join(SCRIPTS, name)])));
  say(`All ${names.length} files match the list of reviewed files.`);
  const git = async (...args) => (await run('git', ['-C', SCRIPTS, ...args], { env: { ...process.env, PATH: process.env.PATH, GIT_OPTIONAL_LOCKS: '0' } })).stdout.trim();
  const files = [...names, LIST];
  const changed = await git('status', '--porcelain', '--untracked-files=all', '--ignored', '--', ...files);
  const committed = await git('ls-tree', '-r', '--name-only', 'HEAD', '--', ...files);
  if (changed || committed.split('\n').length !== files.length) stop('The plan and all scripts must be committed, with no change since. The trial cannot start.');
  const commit = await git('rev-parse', 'HEAD');
  if (!/^[0-9a-f]{40}$/.test(commit)) stop('The repository commit could not be read.');
  say(`They are unchanged in commit ${commit}.`);
  return commit;
}

const readPc = () => {
  const disk = fs.statfsSync('C:\\');
  return { memory: os.freemem(), disk: disk.bavail * disk.bsize };
};

// Three readings, 10 seconds apart. All three must be at least 2 GB (plan 3.1).
async function checkPc() {
  for (let i = 0; i < 3; i++) {
    if (i) await wait(10_000);
    const { memory, disk } = readPc();
    say(`Available memory: ${(memory / 1024 ** 3).toFixed(2)} GB. Free disk space: ${(disk / 1024 ** 3).toFixed(0)} GB.`);
    if (!(memory >= START_MEMORY)) stop('Less than 2 GB of memory is available. Close other programs and try again.');
    if (!(disk >= MIN_DISK)) stop('Less than 5 GB of disk space is free.');
  }
}

// ---------------------------------------------------------------- stages
async function check({ fresh = true } = {}) {
  if (process.platform !== 'win32') stop('This trial is planned for Windows only.');
  refuseLinks(ROOT);
  refuseLinks(EVIDENCE);
  if (fresh) for (const folder of [ROOT, EVIDENCE]) if (fs.existsSync(folder)) stop(`${folder} already exists. Nothing was changed.`);
  if (await portInUse()) stop(`Port ${PORT} is already in use.`);
  say(`Port ${PORT} is free.`);
  await checkScripts();
  await checkPc();
  say('Checks passed.');
}

async function download() {
  await check();
  // The published checksum must still be the one that the approved plan names.
  const published = await fetch(`${URL_ZIP}.sha256`, { redirect: 'error' });
  if (!published.ok) stop(`The checksum page answered ${published.status}.`);
  const publishedHash = (await published.text()).trim().split(/\s+/)[0].toLowerCase();
  if (publishedHash !== ZIP_SHA256) stop(`EDB now publishes another checksum (${publishedHash}). Ask the Product Owner.`);

  fs.mkdirSync(ROOT, { recursive: true });
  await checkRights(ROOT);
  const response = await fetch(URL_ZIP, { redirect: 'error' });
  if (!response.ok) stop(`The download answered ${response.status}.`);
  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(ZIP, { flags: 'wx' }));
  await verifyZip();
}

async function verifyZip() {
  const size = fs.statSync(ZIP).size;
  if (size !== ZIP_SIZE) stop(`The file has ${size} bytes, expected ${ZIP_SIZE}.`);
  const hash = createHash('sha256');
  await pipeline(fs.createReadStream(ZIP), hash);
  if (hash.digest('hex') !== ZIP_SHA256) stop('The SHA-256 does not match. The file must not be used.');
  say('Size and SHA-256 match the plan.');
}

// Kaspersky protects this PC, so Microsoft Defender is off. Its scan does not open archives.
// The unpacked files are therefore scanned, before any of them is run. Report only (/i0), all files (/fa).
async function scanFolder(folder) {
  const avp = fs.existsSync(KASPERSKY)
    ? fs.readdirSync(KASPERSKY).map((d) => path.join(KASPERSKY, d, 'avp.com')).find((p) => fs.existsSync(p)) : undefined;
  if (!avp) stop('Kaspersky was not found, so the files cannot be scanned.');
  const entries = fs.readdirSync(folder, { recursive: true, withFileTypes: true });
  if (entries.some((e) => !e.isFile() && !e.isDirectory())) stop('The unpacked files contain a link. Nothing was run.');
  const files = entries.filter((e) => e.isFile()).length;
  const scan = await run(avp, ['SCAN', folder, '/i0', '/fa'], { allowFail: true, timeout: 1_800_000 });
  const value = (label) => Number(scan.stdout.match(new RegExp(`${label}:\\s+(\\d+)`))?.[1] ?? NaN);
  const [processed, detected, suspicions, errors] = ['Processed objects', 'Total detected', 'Suspicions', 'Errors'].map(value);
  say(`Kaspersky: ${processed} objects scanned (${files} files), ${detected} detected, ${suspicions} suspicions, ${errors} errors.`);
  if (scan.status !== 0 || !(processed >= files) || detected !== 0 || suspicions !== 0 || errors !== 0) {
    stop('Kaspersky did not report a full and clean scan. Nothing was run.');
  }
}

async function create() {
  await check({ fresh: false });
  checkTrialFolder({ created: false });
  await checkRights(ROOT);
  await verifyZip();
  fs.mkdirSync(TEMP);
  watch = startWatch(readPc);
  try {
    await unpackAndCreate();
  } finally {
    watch.end();
    fs.writeFileSync(CREATE_MEMORY, JSON.stringify(watch.readings), { flag: 'wx' });
  }
  if (watch.problem) stop(watch.problem);
  // Last of all, so that an unfinished instance is never used.
  const instance = randomBytes(16).toString('hex');
  for (const file of MARKERS) fs.writeFileSync(file, instance, { flag: 'wx' });
  say('The database instance is created. It is not running yet.');
}

async function unpackAndCreate() {
  fs.mkdirSync(PROGRAM);
  await run(path.join(SYSTEM32, 'tar.exe'), ['-xf', ZIP, '-C', PROGRAM]);
  await scanFolder(PROGRAM);
  await checkVersion();

  // Windows sign-in only (plan 3.2): no role gets a password, and there is no other way in.
  const { name } = await windowsRights(ROOT);
  const [domain, user, ...rest] = name.split('\\');
  if (!domain || !user || rest.length || /["\s]/.test(name)) stop(`The Windows user name ${name} cannot be used for the sign-in rule.`);
  await run(path.join(BIN, 'initdb.exe'), ['-D', DATA, '-U', 'postgres', '--auth-local=reject', '--auth-host=sspi', '-E', 'UTF8', '--locale=C']);
  fs.writeFileSync(path.join(DATA, 'pg_hba.conf'), [
    '# OI-017 trial: this PC and one Windows user only. The first matching line decides.',
    'host  all        postgres  127.0.0.1/32  sspi  include_realm=1 map=trial',
    'host  trial_t19  ppg_app   127.0.0.1/32  sspi  include_realm=1 map=trial',
    'host  all        all       all           reject', '',
  ].join('\n'));
  fs.writeFileSync(path.join(DATA, 'pg_ident.conf'), ['postgres', 'ppg_app'].map((role) => `trial  "${user}@${domain}"  ${role}\n`).join(''));

  // autovacuum is off so that only the test scripts decide when statistics are collected.
  // The log settings keep statements, and so the session token, out of the server log (F3).
  // statement_timeout ends a command by itself if the runner is gone.
  fs.appendFileSync(path.join(DATA, 'postgresql.conf'), [
    '', '# OI-017 trial', `listen_addresses = '${HOST}'`, `port = ${PORT}`, "unix_socket_directories = ''", 'max_connections = 20',
    'shared_buffers = 128MB', 'work_mem = 4MB', 'autovacuum = off', "statement_timeout = '2min'", "log_statement = 'none'",
    "log_min_error_statement = 'panic'", 'log_min_duration_statement = -1', 'log_min_duration_sample = -1', '',
  ].join('\n'));
}

async function checkVersion() {
  const version = (await run(path.join(BIN, 'postgres.exe'), ['--version'])).stdout.trim();
  say(version);
  if (!version.includes(` ${VERSION}`)) stop(`Expected version ${VERSION}.`);
  return version;
}

const control = (...args) => run(path.join(BIN, 'pg_ctl.exe'), [...args, '-D', DATA], { allowFail: true, always: true, timeout: 90_000, outFile: CONTROL_LOG });

async function start() {
  if (await portInUse()) stop(`Port ${PORT} is already in use.`);
  await run(path.join(BIN, 'pg_ctl.exe'), ['start', '-w', '-t', '60', '-D', DATA, '-l', SERVER_LOG], { outFile: CONTROL_LOG });
  const listening = (await run(path.join(SYSTEM32, 'netstat.exe'), ['-ano', '-p', 'TCP'])).stdout.split('\n')
    .filter((line) => line.includes(`:${PORT} `) && line.includes('LISTENING')).map((line) => line.trim().split(/\s+/)[1]);
  const listening6 = (await run(path.join(SYSTEM32, 'netstat.exe'), ['-ano', '-p', 'TCPv6'])).stdout.includes(`]:${PORT} `);
  if (listening.length !== 1 || listening[0] !== `${HOST}:${PORT}` || listening6) {
    stop(`The server does not listen on this PC only: ${listening.join(', ')}`);
  }
  say(`The server is running and listens on ${listening[0]} only.`);
}

// Tells PostgreSQL to stop and, if it still runs after 30 seconds, to stop at once (plan 3.1).
// The test stage calls this directly: a later surprise in the folder must not keep the server running.
// Returns whether the server stopped normally.
async function stopServer() {
  const running = async () => fs.existsSync(DATA) && (await control('status')).status === 0;
  let normal = true;
  if (await running()) await control('stop', '-w', '-t', '30', '-m', 'fast');
  if (await running()) {
    normal = false;
    await control('stop', '-w', '-t', '30', '-m', 'immediate');
  }
  const left = (await run(path.join(SYSTEM32, 'tasklist.exe'), ['/FI', 'IMAGENAME eq postgres.exe', '/FO', 'CSV', '/NH'], { always: true, allowFail: true })).stdout;
  if (await running() || fs.existsSync(path.join(DATA, 'postmaster.pid')) || await portInUse() || /postgres\.exe/i.test(left)) {
    stop('THE SERVER MAY STILL BE RUNNING. Run the stop stage again. If that fails, end postgres.exe in Task Manager.');
  }
  say('The server is stopped.');
  return normal;
}

async function stopStage() {
  checkTrialFolder({ created: true });
  await stopServer();
}

// ---------------------------------------------------------------- tests
async function test() {
  checkTrialFolder({ created: true });
  if (fs.existsSync(SERVER_LOG)) stop('This instance was started before. Each instance is used once (plan 3.1).');
  const commit = await checkScripts();
  await checkRights(ROOT);
  const runId = `${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z-${randomBytes(4).toString('hex')}`;
  const out = path.join(EVIDENCE, runId);
  // The run folder must be new and real (F1): without "recursive", mkdir refuses anything that exists.
  fs.mkdirSync(EVIDENCE, { recursive: true });
  refuseLinks(EVIDENCE);
  await checkRights(EVIDENCE);
  fs.mkdirSync(out);
  await checkRights(out);

  // The copies are compared with the reviewed list, and the copies are what runs.
  const copies = path.join(out, 'scripts');
  fs.mkdirSync(path.join(copies, 'sql'), { recursive: true });
  const places = new Map(scriptNames().map((name) => [name, path.join(copies, name === PLAN ? 'PLAN.md' : name)]));
  for (const [name, copy] of places) fs.copyFileSync(path.join(SCRIPTS, name), copy, fs.constants.COPYFILE_EXCL);
  compareWithList(reviewedList(), places);
  fs.copyFileSync(path.join(SCRIPTS, LIST), path.join(copies, LIST), fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(CREATE_MEMORY, path.join(out, 'memory-create.json'), fs.constants.COPYFILE_EXCL);
  const meta = { runId, commit, zipSha256: ZIP_SHA256, version: await checkVersion(), started: new Date().toISOString(), problems: [] };
  const fingerprints = Object.fromEntries([...places].map(([name, copy]) => [name, sha256(fs.readFileSync(copy))]));
  fs.writeFileSync(path.join(out, 'identity.json'), JSON.stringify({ ...meta, fingerprints }, null, 2), { flag: 'wx' });
  await checkPc();

  const token = randomBytes(32).toString('hex'); // kept in memory only
  const results = new Map();
  const scripts = [];
  const connection = (user) => ['-w', '-h', HOST, '-p', String(PORT), '-U', user];
  const psql = async (file, user, database, { phase, withToken = false } = {}) => {
    const name = [path.basename(file, '.sql'), database, phase].filter(Boolean).join('.');
    const outFile = path.join(out, `${name}.txt`);
    const entry = { name, status: 'not finished' };
    scripts.push(entry);
    const { status } = await run(path.join(BIN, 'psql.exe'),
      ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(phase ? ['-v', `phase=${phase}`] : []), ...connection(user), '-d', database, '-f', path.join(copies, 'sql', file)],
      { outFile, allowFail: true, env: withToken ? { PPG_TRIAL_TOKEN: token } : {} });
    entry.status = status;
    readLines(fs.readFileSync(outFile, 'utf8'), results);
    say(`${name}: ${status === 0 ? 'finished' : `STOPPED with code ${status}`}`);
    if (status !== 0) stop(`${file} did not finish. See ${name}.txt.`);
  };
  const tool = async (program, args) => {
    const entry = { name: program, status: 'not finished' };
    scripts.push(entry);
    entry.status = (await run(path.join(BIN, `${program}.exe`), args, { outFile: path.join(out, `${program}.txt`) })).status;
  };

  watch = startWatch(readPc);
  try {
    await start();
    const signIn = await run(path.join(BIN, 'psql.exe'), ['-X', '-A', '-t', ...connection('postgres'), '-d', 'postgres', '-c', 'SELECT session_user'], { allowFail: true });
    if (signIn.status !== 0 || signIn.stdout.trim() !== 'postgres') stop('Windows sign-in does not work. The trial never uses another method (plan 3.2).');
    await psql('00_cluster.sql', 'postgres', 'postgres');

    // Is the design isolating Organizations at all?
    await psql('10_schema.sql', 'postgres', 'trial_t19');
    await psql('30_t19_base.sql', 'postgres', 'trial_t19', { withToken: true });
    await psql('31_setup_check.sql', 'ppg_app', 'trial_t19', { withToken: true });
    if (judge(results)[0].result !== 'PASS') stop('The setup check failed. No test was run.');

    await psql('10_schema.sql', 'postgres', 'trial_t25');
    await psql('20_t25_install.sql', 'postgres', 'trial_t25');
    await psql('21_t25_1_to_4.sql', 'postgres', 'trial_t25');
    await psql('22_t25_6.sql', 'postgres', 'trial_t25');
    // Both tools switch the server's 2-minute limit off for themselves. The runner limits them to 10 minutes.
    await tool('pg_dump', [...connection('postgres'), '-Fc', '-f', DUMP, 'trial_t25']);
    await tool('pg_restore', [...connection('postgres'), '--exit-on-error', '-d', 'trial_t25_restore', DUMP]);
    await psql('23_t25_restore_check.sql', 'postgres', 'trial_t25_restore');

    await psql('32_t19_i.sql', 'postgres', 'trial_t19');
    await psql('33_t19_f2_setup.sql', 'postgres', 'trial_t19');
    // The matched comparison (S3-02) is not run in "zero": old statistics stay there whatever the data.
    const estimates = async (phase) => {
      await psql('34_t19_estimates.sql', 'ppg_app', 'trial_t19', { phase, withToken: true });
      if (phase !== 'zero') await psql('39_t19_hidden_change.sql', 'postgres', 'trial_t19', { phase, withToken: true });
    };
    await estimates('before');
    if (remedyRequired(results)) {
      await psql('35_t19_iii_zero.sql', 'postgres', 'trial_t19');
      await estimates('zero');
      await psql('36_t19_iii_clear.sql', 'postgres', 'trial_t19');
      await estimates('cleared');
      await psql('38_t19_cleanup.sql', 'postgres', 'trial_t19');
    }
    await psql('37_t19_v.sql', 'ppg_app', 'trial_t19');
  } catch (error) {
    // The evidence is saved after every kind of error.
    if (!(error instanceof Stop)) console.error(error);
    meta.problems.push(error instanceof Stop ? error.message : `Unexpected error: ${error.message}`);
  } finally {
    // The server is stopped in every case, also after a memory problem.
    try {
      if (!await stopServer()) meta.problems.push('The server did not stop normally.');
    } catch (error) {
      // Also when a stop command could not even start (S2-04).
      const warning = error instanceof Stop ? error.message : `THE SERVER MAY STILL BE RUNNING (${error.message}). Run the stop stage again. If that fails, end postgres.exe in Task Manager.`;
      console.error(warning);
      meta.problems.push(warning);
    }
    watch.end();
    if (watch.problem && !meta.problems.includes(watch.problem)) meta.problems.push(watch.problem);
  }

  meta.finished = new Date().toISOString();
  const { problems, tests } = saveEvidence({ out, meta, results, scripts, readings: watch.readings, token, serverLog: SERVER_LOG });
  for (const t of tests) say(`${t.test.padEnd(9)} ${t.result.padEnd(13)} ${t.reason}`);
  say(`Evidence: ${out}`);
  if (problems.length) stop(`INCOMPLETE. This run supports no decision. ${problems.join(' ')}`);
  say('COMPLETE. The Product Owner decides what the results mean for D8 and D18.');
}

// ---------------------------------------------------------------- start
const stages = { check, download, create, test, stop: stopStage };
const [stage, ...flags] = process.argv.slice(2);
try {
  if (!Object.hasOwn(stages, stage ?? '')) stop(`Choose one stage: ${Object.keys(stages).join(', ')}`);
  if (stage !== 'check' && !flags.includes('--installation-approved')) {
    stop('This stage needs written Product Owner approval and the flag --installation-approved. Nothing was changed.');
  }
  await stages[stage]();
} catch (error) {
  if (!(error instanceof Stop)) throw error;
  console.error(`STOPPED: ${error.message}`);
  process.exitCode = 1;
}
