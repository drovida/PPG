// The PostgreSQL development instance for the move of Feature 01 (A-7; ADR-001 §12 step 1, §13).
//
//   node scripts/pg-dev.ts install --zip <path to postgresql-18.7-4-windows-x64-binaries.zip>
//   node scripts/pg-dev.ts init      create the cluster (once)
//   node scripts/pg-dev.ts start     start it by hand (D-073: never a Windows service)
//   node scripts/pg-dev.ts status    check that it is set up as the ADR says; exits 1 if not
//   node scripts/pg-dev.ts stop
//
// Everything lives in %USERPROFILE%\PPG_Dev, outside the repository and outside OneDrive.
// Synthetic data only. This script never touches app/.data, which holds real records.
// The superuser password is generated here and kept only in PPG_Dev\secrets\pgpass.conf,
// readable by this Windows user only. It is never printed.
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { closeSync, createReadStream, existsSync, mkdirSync, openSync, rmSync, statSync, writeFileSync, appendFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const ZIP_SIZE = 389_514_203;
const ZIP_SHA256 = 'c9bf7cec5fc3943bd89a3212db22d23394b1b14fa021432395bd1cbd05e77347'; // EDB's published checksum
const VERSION = '18.7';
const PORT = 55432; // the development port (ADR §14.1 Tier P checks it)

const ROOT = join(homedir(), 'PPG_Dev');
const BIN = join(ROOT, 'pgsql', 'bin');
const DATA = join(ROOT, 'data');
const SECRETS = join(ROOT, 'secrets');
const PGPASS = join(SECRETS, 'pgpass.conf');
const LOG = join(ROOT, 'log');
const SYSTEM32 = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');

function stop(message: string): never {
  console.error(`STOPPED: ${message}`);
  process.exit(1);
}

function run(exe: string, args: string[], opts: { env?: NodeJS.ProcessEnv; logFile?: string; allowFail?: boolean } = {}) {
  // A log file instead of pipes, so that pg_ctl returns while the server keeps running.
  const fd = opts.logFile ? openSync(opts.logFile, 'a') : undefined;
  const r = spawnSync(exe, args, {
    env: opts.env ?? process.env,
    encoding: 'utf8',
    windowsHide: true,
    stdio: fd === undefined ? ['ignore', 'pipe', 'pipe'] : ['ignore', fd, fd],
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
  if (!zip) stop('Give the zip with --zip <path>.');
  if (existsSync(join(ROOT, 'pgsql'))) stop(`${join(ROOT, 'pgsql')} already exists.`);
  if (statSync(zip).size !== ZIP_SIZE) stop('The zip has the wrong size.');
  if ((await sha256(zip)) !== ZIP_SHA256) stop("The zip's SHA-256 doesn't match EDB's published checksum.");
  mkdirSync(ROOT, { recursive: true });
  // pgAdmin and debug symbols aren't needed.
  run(join(SYSTEM32, 'tar.exe'), ['-xf', zip, '-C', ROOT, '--exclude', 'pgsql/pgAdmin 4/*', '--exclude', 'pgsql/symbols/*']);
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
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_migrator                       127.0.0.1/32   scram-sha-256
host     ppg,/^ppg_test_[0-9a-f]+$   ppg_migrator                       ::1/128        scram-sha-256
host     ppg                         ppg_backup                         127.0.0.1/32   scram-sha-256
host     ppg                         ppg_backup                         ::1/128        scram-sha-256
# 3. Explicit rejects for PPG roles anywhere else, placed before any broader rule
host     all                         ppg_app,ppg_migrator,ppg_backup    all            reject
local    all                         ppg_app,ppg_migrator,ppg_backup                   reject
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
    '', '# PPG development instance (ADR-001 §13, §14.1). Written by scripts/pg-dev.ts.',
    "listen_addresses = 'localhost'", `port = ${PORT}`, "unix_socket_directories = ''",
    'max_connections = 20', 'shared_buffers = 128MB', 'work_mem = 4MB',
    "password_encryption = 'scram-sha-256'",
    // Statements, and with them session tokens, stay out of the server log.
    // shortcut: the full logging settings of ADR §6.3 and §8.3 come with step 1's security objects.
    "log_statement = 'none'", "log_min_error_statement = 'panic'", 'log_min_duration_statement = -1', 'log_min_duration_sample = -1',
    // The marker Tier P requires; never set on a pilot or production instance.
    "ppg.instance_purpose = 'development'", '',
  ].join('\n'));
  console.log(`Created ${DATA}. The superuser password is in ${PGPASS} (this user only).`);
}

const pgEnv = () => ({ ...process.env, PGPASSFILE: PGPASS, PGHOST: 'localhost', PGPORT: String(PORT), PGUSER: 'postgres', PGDATABASE: 'postgres' });
const psql = (sql: string) => run(join(BIN, 'psql.exe'), ['-X', '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], { env: pgEnv() }).stdout.trim();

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
  expect('development marker', psql("SELECT current_setting('ppg.instance_purpose', true)"), 'development');
  expect('data checksums', psql('SHOW data_checksums'), 'on');
  expect('password_encryption', psql('SHOW password_encryption'), 'scram-sha-256');
  expect('pg_hba rules with errors', psql('SELECT count(*) FROM pg_hba_file_rules WHERE error IS NOT NULL'), '0');
  expect('pg_hba rules loaded', psql('SELECT count(*) FROM pg_hba_file_rules'), '14');
  expect('first rule', psql('SELECT type || \' \' || array_to_string(database, \',\') || \' \' || auth_method FROM pg_hba_file_rules ORDER BY rule_number LIMIT 1'), 'host replication reject');
  // Listening on loopback only, never on 0.0.0.0 or [::].
  const lines = run(join(SYSTEM32, 'netstat.exe'), ['-ano']).stdout.split('\n').filter((l) => l.includes(`:${PORT} `) && l.includes('LISTENING'));
  const addresses = lines.map((l) => l.trim().split(/\s+/)[1]).sort().join(' ');
  expect('listening on', addresses, `127.0.0.1:${PORT} [::1]:${PORT}`);
  if (problems.length) stop(`Not set up as ADR-001 says: ${problems.join(', ')}`);
  console.log('All checks passed.');
}

const [command, ...rest] = process.argv.slice(2);
switch (command) {
  case 'install': await install(rest.includes('--zip') ? rest[rest.indexOf('--zip') + 1] : undefined); break;
  case 'init': init(); break;
  case 'start': start(); break;
  case 'stop': stopServer(); break;
  case 'status': status(); break;
  default: stop('Use one of: install --zip <path>, init, start, status, stop.');
}
