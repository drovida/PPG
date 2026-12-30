// The PostgreSQL instances for the move of Feature 01 (A-7; ADR-001 §12 step 1, §13, §14.1).
//
//   node scripts/pg-dev.ts install --zip <path to postgresql-18.7-4-windows-x64-binaries.zip>
//   node scripts/pg-dev.ts init         create the cluster (once)
//   node scripts/pg-dev.ts start        start it by hand (D-073: never a Windows service)
//   node scripts/pg-dev.ts status       check that it is set up as the ADR says; exits 1 if not
//   node scripts/pg-dev.ts setup        B1: roles, the ppg database, schemas, change logging (once; db/install)
//   node scripts/pg-dev.ts verify       B1's read-only checks; exits 1 if one fails
//   node scripts/pg-dev.ts fingerprint  dump the roles and the ppg schema; prints the dump's SHA-256
//   node scripts/pg-dev.ts window-open  B2: give ppg_migrator its login and memberships for a change window
//   node scripts/pg-dev.ts migrate      B2: apply the approved migrations in db/migrations, as ppg_migrator
//   node scripts/pg-dev.ts window-close B2: take the login, sessions, memberships and password away again
//   node scripts/pg-dev.ts stop
//
// Add --throwaway <folder> to any command except install to use a disposable instance in that folder
// instead: port 55433, marker ppg.disposable_instance. Only there:
//   node scripts/pg-dev.ts t25 --throwaway <folder>   T25, which changes the database and undoes it
//   node scripts/pg-dev.ts migrate --throwaway <folder> --migrations <folder>   test migrations
//   node scripts/pg-dev.ts app-passwords --throwaway <folder>   new passwords for ppg_app and ppg_login (M2)
// This script never deletes a folder.
//
// On the development instance, a window is opened only with the Product Owner's approval of the
// migrations it runs, and those migrations' hashes are added to db/migrations/approved.sha256 (ADR §8.5.4).
//
// The development instance lives in %USERPROFILE%\PPG_Dev, outside the repository and outside OneDrive.
// Synthetic data only. This script never touches app/.data, which holds real records.
// Passwords are generated here and kept only in <instance>\secrets (this Windows user only): the superuser's
// in pgpass.conf, the migrator's in migrator.pgpass while a window is open, and those of PPG's two accounts in
// ppg_app.env and ppg_login.env. They are never printed.
import { spawnSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { closeSync, createReadStream, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, appendFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { approvedList } from './approved-list.ts';

const ZIP_SIZE = 389_514_203;
const ZIP_SHA256 = 'c9bf7cec5fc3943bd89a3212db22d23394b1b14fa021432395bd1cbd05e77347'; // EDB's published checksum
const VERSION = '18.7';
const DEV_PORT = 55432; // the development port (ADR §14.1 Tier P checks it)

const args = process.argv.slice(2);
const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const THROWAWAY = flag('--throwaway');
const HOME = join(homedir(), 'PPG_Dev');
const REPO = resolve(import.meta.dirname, '..', '..');
const SQL = join(import.meta.dirname, '..', 'db', 'install');
const ROOT = THROWAWAY ? resolve(THROWAWAY) : HOME;
const inside = (dir: string, parent: string) => (dir + sep).toLowerCase().startsWith((parent + sep).toLowerCase());
if (THROWAWAY && (inside(ROOT, HOME) || inside(HOME, ROOT) || inside(ROOT, REPO) || inside(REPO, ROOT))) {
  stop('A throwaway instance must be outside PPG_Dev and outside the repository.');
}
const PORT = THROWAWAY ? 55433 : DEV_PORT;
// The marker Tier P requires (development) or Tier C requires (throwaway); never set on a pilot or production instance.
const MARKER = THROWAWAY ? ['ppg.disposable_instance', 'on'] : ['ppg.instance_purpose', 'development'];
const BIN = join(HOME, 'pgsql', 'bin');
const DATA = join(ROOT, 'data');
const SECRETS = join(ROOT, 'secrets');
const PGPASS = join(SECRETS, 'pgpass.conf');
const MIGRATOR_PGPASS = join(SECRETS, 'migrator.pgpass'); // a separate store from the superuser's (§8.5.4 item 1)
const MIGRATIONS = join(import.meta.dirname, '..', 'db', 'migrations');
const LOG = join(ROOT, 'log');
const SYSTEM32 = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');

function stop(message: string): never {
  console.error(`STOPPED: ${message}`);
  process.exit(1);
}

function run(exe: string, args: string[], opts: { env?: NodeJS.ProcessEnv; logFile?: string; allowFail?: boolean; input?: string } = {}) {
  // A log file instead of pipes, so that pg_ctl returns while the server keeps running.
  const fd = opts.logFile ? openSync(opts.logFile, 'a') : undefined;
  const r = spawnSync(exe, args, {
    env: opts.env ?? process.env,
    encoding: 'utf8',
    windowsHide: true,
    input: opts.input, // secrets go through stdin, never the command line
    stdio: fd === undefined ? [opts.input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] : ['ignore', fd, fd],
  });
  if (fd !== undefined) closeSync(fd);
  if (r.error) stop(`${exe} could not start: ${r.error.message}`);
  if (r.status !== 0 && !opts.allowFail) stop(`${exe} failed (exit ${r.status}). ${(r.stderr ?? '').trim()}`);
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

async function sha256(file: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer);
  return hash.digest('hex');
}

/** Only this Windows user may read the folder (no inherited rights). */
function lockDown(dir: string) {
  const user = `${process.env.USERDOMAIN}\\${process.env.USERNAME}`;
  run(join(SYSTEM32, 'icacls.exe'), [dir, '/inheritance:r', '/grant:r', `${user}:(OI)(CI)F`]);
}

function checkVersion() {
  const v = run(join(BIN, 'postgres.exe'), ['--version']).stdout.trim();
  if (!v.endsWith(` ${VERSION}`)) stop(`Expected PostgreSQL ${VERSION}, found: ${v}`);
  console.log(v);
}

async function install(zip: string | undefined) {
  if (THROWAWAY) stop('install puts the programs in PPG_Dev; a throwaway instance uses them from there.');
  if (!zip) stop('Give the zip with --zip <path>.');
  if (existsSync(join(HOME, 'pgsql'))) stop(`${join(HOME, 'pgsql')} already exists.`);
  if (statSync(zip).size !== ZIP_SIZE) stop('The zip has the wrong size.');
  if ((await sha256(zip)) !== ZIP_SHA256) stop("The zip's SHA-256 doesn't match EDB's published checksum.");
  mkdirSync(HOME, { recursive: true });
  // pgAdmin and debug symbols aren't needed.
  run(join(SYSTEM32, 'tar.exe'), ['-xf', zip, '-C', HOME, '--exclude', 'pgsql/pgAdmin 4/*', '--exclude', 'pgsql/symbols/*']);
  checkVersion();
}

// ADR-001 §3.2c, the complete file. The first matching line decides; nothing falls through.
const PG_HBA = `# PPG development instance: ADR-001 §3.2c. Written by scripts/pg-dev.ts.
# TYPE   DATABASE                    USER                               ADDRESS        METHOD
# 1. Replication: nobody
host     replication                 all                                all            reject
local    replication                 all                                               reject
# 2. PPG roles: only their databases, only from loopback
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_app                            127.0.0.1/32   scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_app                            ::1/128        scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_login                          127.0.0.1/32   scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_login                          ::1/128        scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_migrator                       127.0.0.1/32   scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_migrator                       ::1/128        scram-sha-256
host     ppg                         ppg_backup                         127.0.0.1/32   scram-sha-256
host     ppg                         ppg_backup                         ::1/128        scram-sha-256
# 3. Explicit rejects for PPG roles anywhere else, placed before any broader rule
host     all                         ppg_app,ppg_login,ppg_migrator,ppg_backup   all   reject
local    all                         ppg_app,ppg_login,ppg_migrator,ppg_backup         reject
# 4. Superuser (setup, break-glass, test harness), loopback only
host     all                         postgres                           127.0.0.1/32   scram-sha-256
host     all                         postgres                           ::1/128        scram-sha-256
# 5. Everything else
host     all                         all                                all            reject
local    all                         all                                               reject
`;

function init() {
  if (!existsSync(BIN)) stop('Run install first.');
  if (existsSync(DATA)) stop(`${DATA} already exists; it is never overwritten.`);
  // A Tier C run folder (pg-cluster.ts) is new too: it holds only the run.token written right after its creation.
  if (THROWAWAY && existsSync(ROOT) && readdirSync(ROOT).join() !== 'run.token') stop(`${ROOT} already exists; a throwaway instance needs a new folder.`);
  mkdirSync(SECRETS, { recursive: true });
  lockDown(SECRETS);
  mkdirSync(LOG, { recursive: true });
  const password = randomBytes(24).toString('base64url');
  const pwfile = join(SECRETS, 'initdb.pw');
  writeFileSync(pwfile, password + '\n');
  try {
    // Data checksums are on by default in PostgreSQL 18. Locale C, as in the trial and Feature 01:
    // case-insensitive comparison folds ASCII only (ADR §12a item 4, chosen at step 3).
    run(join(BIN, 'initdb.exe'), ['-D', DATA, '-U', 'postgres', '--pwfile', pwfile, '--auth=scram-sha-256', '-E', 'UTF8', '--locale=C']);
  } finally {
    rmSync(pwfile);
  }
  writeFileSync(PGPASS, ['localhost', '127.0.0.1', '::1'].map((h) => `${h.replace(/:/g, '\\:')}:${PORT}:*:postgres:${password}\n`).join(''));
  writeFileSync(join(DATA, 'pg_hba.conf'), PG_HBA);
  appendFileSync(join(DATA, 'postgresql.conf'), [
    '', `# PPG ${THROWAWAY ? 'throwaway' : 'development'} instance (ADR-001 §13, §14.1). Written by scripts/pg-dev.ts.`,
    "listen_addresses = 'localhost'", `port = ${PORT}`, "unix_socket_directories = ''",
    'max_connections = 20', 'shared_buffers = 128MB', 'work_mem = 4MB',
    "password_encryption = 'scram-sha-256'",
    // Until setup applies ADR §11's logging settings (db/install/01_cluster.sql), log no statements.
    // A statement that fails is never written to the log in any case.
    "log_statement = 'none'", "log_min_error_statement = 'panic'", 'log_min_duration_statement = -1', 'log_min_duration_sample = -1',
    `${MARKER[0]} = '${MARKER[1]}'`, '',
  ].join('\n'));
  console.log(`Created ${DATA}. The superuser password is in ${PGPASS} (this user only).`);
}

const pgEnv = () => ({ ...process.env, PGPASSFILE: PGPASS, PGHOST: 'localhost', PGPORT: String(PORT), PGUSER: 'postgres', PGDATABASE: 'postgres' });
const psql = (sql: string, db = 'postgres') =>
  run(join(BIN, 'psql.exe'), ['-X', '-At', '-v', 'ON_ERROR_STOP=1', '-d', db, '-c', sql], { env: pgEnv() }).stdout.trim();

function start() {
  if (!existsSync(DATA)) stop('Run init first.');
  run(join(BIN, 'pg_ctl.exe'), ['start', '-w', '-t', '60', '-D', DATA, '-l', join(LOG, 'server.log')], { logFile: join(LOG, 'pg_ctl.log') });
  console.log('Started.');
}

function stopServer() {
  run(join(BIN, 'pg_ctl.exe'), ['stop', '-m', 'fast', '-w', '-t', '60', '-D', DATA], { logFile: join(LOG, 'pg_ctl.log') });
  console.log('Stopped.');
}

function status() {
  checkVersion();
  const problems: string[] = [];
  const expect = (what: string, actual: string, wanted: string) => {
    console.log(`${actual === wanted ? 'OK  ' : 'FAIL'} ${what}: ${actual}`);
    if (actual !== wanted) problems.push(what);
  };
  expect('port', psql('SHOW port'), String(PORT));
  expect('listen_addresses', psql('SHOW listen_addresses'), 'localhost');
  expect('instance marker', psql(`SELECT current_setting('${MARKER[0]}', true)`), MARKER[1]);
  expect('data checksums', psql('SHOW data_checksums'), 'on');
  expect('password_encryption', psql('SHOW password_encryption'), 'scram-sha-256');
  expect('pg_hba rules with errors', psql('SELECT count(*) FROM pg_hba_file_rules WHERE error IS NOT NULL'), '0');
  expect('pg_hba rules loaded', psql('SELECT count(*) FROM pg_hba_file_rules'), '16');
  expect('first rule', psql('SELECT type || \' \' || array_to_string(database, \',\') || \' \' || auth_method FROM pg_hba_file_rules ORDER BY rule_number LIMIT 1'), 'host replication reject');
  // Listening on loopback only, never on 0.0.0.0 or [::].
  const lines = run(join(SYSTEM32, 'netstat.exe'), ['-ano']).stdout.split('\n').filter((l) => l.includes(`:${PORT} `) && l.includes('LISTENING'));
  const addresses = lines.map((l) => l.trim().split(/\s+/)[1]).sort().join(' ');
  expect('listening on', addresses, `127.0.0.1:${PORT} [::1]:${PORT}`);
  if (problems.length) stop(`Not set up as ADR-001 says: ${problems.join(', ')}`);
  console.log('All checks passed.');
}

const psqlFile = (db: string, file: string, extra: string[] = [], allowFail = false) =>
  run(join(BIN, 'psql.exe'), ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', ...extra, '-d', db, '-f', join(SQL, file)], { env: pgEnv(), allowFail });

function setup() {
  psqlFile('postgres', '01_cluster.sql');
  psqlFile('ppg', '02_ppg.sql', ['-1']);
  console.log('B1 setup applied.');
}

function verify() {
  const lines = psqlFile('ppg', 'checks.sql').stdout.split(/\r?\n/).filter(Boolean);
  // After migration 0002 (B3): T2 and the B3 part of T3a, against the table registry.
  if (psql("SELECT to_regclass('ppg_meta.table_classification') IS NOT NULL", 'ppg') === 't') {
    lines.push(...psqlFile('ppg', 'checks_schema.sql', ['-1']).stdout.split(/\r?\n/).filter(Boolean));
  }
  lines.forEach((l) => console.log(l));
  const failed = lines.filter((l) => !l.startsWith('PASS|'));
  if (failed.length || !lines.length) stop(`${failed.length} of ${lines.length} checks failed.`);
  console.log(`All ${lines.length} checks passed.`);
}

function t25() {
  if (!THROWAWAY) stop('T25 changes the database, so it runs only with --throwaway.');
  const r = psqlFile('ppg', 't25.sql', [], true);
  const lines = `${r.stdout}\n${r.stderr}`.split(/\r?\n/)
    .map((l) => l.replace(/^.*?((RESULT|RECORD)\|)/, '$1')).filter((l) => /^(RESULT|RECORD)\|/.test(l));
  lines.forEach((l) => console.log(l));
  if (r.status !== 0) stop(`psql stopped (exit ${r.status}): ${r.stderr.trim().split(/\r?\n/).at(-1)}`);
  const results = lines.filter((l) => l.startsWith('RESULT|'));
  const failed = results.filter((l) => l.split('|')[2] !== 'pass');
  if (failed.length || !results.length) stop(`${failed.length} of ${results.length} T25 results failed.`);
  console.log(`All ${results.length} T25 results passed; ${lines.length - results.length} recorded.`);
}

/** Roles and the ppg schema as pg_dump writes them; equal hashes mean the same setup. No data, no password hashes. */
function fingerprint() {
  const key = ['--restrict-key', 'ppgfingerprint']; // fixed, so that two dumps can be compared
  const roles = run(join(BIN, 'pg_dumpall.exe'), ['--roles-only', '--no-role-passwords', ...key], { env: pgEnv() }).stdout;
  const schema = run(join(BIN, 'pg_dump.exe'), ['--schema-only', ...key, '-d', 'ppg'], { env: pgEnv() }).stdout;
  const out = join(LOG, `fingerprint-${new Date().toISOString().replace(/[:.]/g, '')}.sql`);
  writeFileSync(out, roles + schema);
  console.log(`${createHash('sha256').update(roles + schema).digest('hex')}  ${out}`);
}

const sha256Of = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

/** The SCRAM-SHA-256 hash PostgreSQL stores (RFC 5803 form), so the password itself never reaches the server. */
function scramVerifier(password: string) {
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  const storedKey = createHash('sha256').update(createHmac('sha256', salted).update('Client Key').digest()).digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();
  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

/** §11: a new password, set as a SCRAM hash with statement logging off. */
function newPassword(role: string): string {
  const password = randomBytes(24).toString('base64url');
  run(join(BIN, 'psql.exe'), ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', 'postgres'], {
    env: pgEnv(), input: `SET log_statement = 'none';\nALTER ROLE ${role} PASSWORD '${scramVerifier(password)}';\n`,
  });
  return password;
}

/** The passwords of PPG's two accounts, each in a file of its own that only this Windows user may read (PO-R4-05, safeguard 5). */
function appPasswords() {
  if (!THROWAWAY) stop('PPG runs on PostgreSQL only in disposable installations so far.');
  for (const [role, setting] of [['ppg_app', 'PPG_PG_PASSWORD'], ['ppg_login', 'PPG_PG_LOGIN_PASSWORD']]) {
    writeFileSync(join(SECRETS, `${role}.env`), `${setting}=${newPassword(role)}\n`);
  }
  console.log(`New passwords for ppg_app and ppg_login, in ${SECRETS} (for node --env-file).`);
}

function windowOpen() {
  if (existsSync(MIGRATOR_PGPASS)) stop('A window is already open: close it first (window-close).');
  psqlFile('postgres', 'window_open.sql');
  const password = newPassword('ppg_migrator'); // a new one for every window
  writeFileSync(MIGRATOR_PGPASS, ['localhost', '127.0.0.1', '::1'].map((h) => `${h.replace(/:/g, '\\:')}:${PORT}:*:ppg_migrator:${password}\n`).join(''));
  console.log('Window open: ppg_migrator can log in, with its memberships, until window-close.');
}

function windowClose() {
  psqlFile('postgres', 'window_close.sql');
  if (existsSync(MIGRATOR_PGPASS)) rmSync(MIGRATOR_PGPASS);
  console.log('Window closed: no login, no session, no membership, no password.');
}

function migrate() {
  if (flag('--migrations') && !THROWAWAY) stop('Another migrations folder is for throwaway instances only.');
  const dir = flag('--migrations') ? resolve(flag('--migrations')!) : MIGRATIONS;
  if (!existsSync(MIGRATOR_PGPASS)) stop('No change window is open (window-open).');
  const env = { ...pgEnv(), PGPASSFILE: MIGRATOR_PGPASS, PGUSER: 'ppg_migrator', PGDATABASE: 'ppg' };
  const psqlM = (extra: string[], allowFail = false) =>
    run(join(BIN, 'psql.exe'), ['-X', '-q', '-At', '-w', '-v', 'ON_ERROR_STOP=1', ...extra], { env, allowFail });

  const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const badNames = files.filter((f) => !/^\d{4}_[a-z0-9_]+\.sql$/.test(f));
  if (badNames.length) stop(`Not a migration file name: ${badNames.join(', ')}`);
  const approved = approvedList(readFileSync(join(dir, 'approved.sha256'), 'utf8'), THROWAWAY !== undefined);
  const hasRegistry = psqlM(['-c', "SET ROLE ppg_owner; SELECT to_regclass('ppg_meta.schema_migrations') IS NOT NULL"]).stdout.trim() === 't';
  const applied = new Map(hasRegistry
    ? psqlM(['-c', "SET ROLE ppg_owner; SELECT name || ' ' || sha256 FROM ppg_meta.schema_migrations ORDER BY name"])
        .stdout.split(/\r?\n/).filter(Boolean).map((l) => l.split(' ') as [string, string])
    : []);

  // An applied migration never changes, and none is skipped.
  for (const [name, hash] of applied) {
    if (!files.includes(name)) stop(`${name} was applied, but its file is missing.`);
    if (sha256Of(join(dir, name)) !== hash) stop(`${name} has changed since it was applied.`);
  }
  const pending = files.filter((f) => !applied.has(f));
  const last = [...applied.keys()].sort().at(-1);
  const skipped = pending.filter((f) => last !== undefined && f < last);
  if (skipped.length) stop(`Older than the last applied migration (${last}): ${skipped.join(', ')}`);
  // Every pending file must be approved with exactly this content, before anything runs.
  const unapproved = pending.filter((f) => approved.get(f) !== sha256Of(join(dir, f)));
  if (unapproved.length) stop(`Not on the approved list with this content (approved.sha256): ${unapproved.join(', ')}`);
  if (!pending.length) return console.log('Nothing to apply.');

  for (const f of pending) {
    // One transaction per migration: the checks before it, the migration, and its registry row.
    const r = psqlM(['-1', '-v', `name=${f}`, '-v', `sha=${sha256Of(join(dir, f))}`, '-f', join(SQL, 'migrate_before.sql'),
      '-f', join(dir, f), '-f', join(SQL, 'migrate_after.sql')], true);
    if (r.status !== 0) stop(`${f} failed and was undone: ${r.stderr.trim().split(/\r?\n/).at(-1)}`);
    console.log(`Applied ${f}.`);
  }
}

switch (args[0]) {
  case 'install': await install(flag('--zip')); break;
  case 'app-passwords': appPasswords(); break;
  case 'window-open': windowOpen(); break;
  case 'window-close': windowClose(); break;
  case 'migrate': migrate(); break;
  case 'init': init(); break;
  case 'start': start(); break;
  case 'stop': stopServer(); break;
  case 'status': status(); break;
  case 'setup': setup(); break;
  case 'verify': verify(); break;
  case 't25': t25(); break;
  case 'fingerprint': fingerprint(); break;
  default: stop('Use one of: install --zip <path>, init, start, status, setup, verify, fingerprint, t25, '
    + 'app-passwords, window-open, migrate [--migrations <folder>], window-close, stop [--throwaway <folder>].');
}
