// The database watcher, for disposable test installations with made-up data only (question 2, 30 December 2026; its condition 3 was declared met on 1 January 2027). A separate
// process beside PPG that compares the whole PostgreSQL server with an approved baseline: every database, account, right, setting,
// connection rule, open connection and catalog row.
//
//   node scripts/pg-watch.ts baseline --throwaway <folder> --reason <text>   write a proposed baseline; it approves nothing
//   node scripts/pg-watch.ts check    --throwaway <folder>                   look once; exits 1 if anything is found
//   node scripts/pg-watch.ts watch    --throwaway <folder> [--every <seconds>] [--inside <test database>] [--closed-door] [--guarded]
//
// It runs only on a throwaway instance. PPG asks it there (src/stop.ts, M3 part 1); B6 is BLOCKED. Its account (db/install/watch_role.sql) can
// read settings and catalogs, no table of ppg. A finding stays until the Product Owner approves a new baseline (D-056).
//
// It uses neither PostgreSQL's change counters nor the reload time (mitigation 2), and it never looks for commands in the
// server's log (mitigation 3): of the log it only checks that the part already seen is still the same.
//
// A superuser connection is always a reason to stop (Decision 1). A signed maintenance window only tells the expected ones from the
// others; it never lets PPG go on. How PPG stops is in src/stop.ts; how it could come back is in pg-gate.ts (not authorized for PPG).
// While it runs, PPG can ask it at any time. It looks anew for every question and signs the answer.
//
// There are two kinds of looks. The quick one, several times a second and for every question, sees who is connected, whether a
// settings or rules file was written, and THAT something was written in the accounts, rights and databases or in any catalog of ppg
// and postgres, the guard included. The complete comparison, every few seconds, says WHAT it was, and reads everything else.
// Until it has judged what was written, nothing is clear.
//
// While it looks, no save can end, and once it isn't clear, hangs or is gone, none can: it holds locks in PPG's database that the
// guard at the end of every save asks about (db/install/save_guard.sql). It isn't clear either when its last complete
// comparison is too old, although it still looks. The guard lets a save through only while PPG serves, too: its own record says so
// and its own line to the watcher is open. A save that PostgreSQL can't be kept from finishing is listed by its number.
//
// --inside: the one registered test database that PPG itself uses instead of ppg (M3 part 1). The watcher then looks into it as into ppg,
// and the quick looks and the locks are there. It belongs to the baseline, like ppg.
// --closed-door (Decision 6, PROPOSED): it is never clear while the connection rules would let a superuser in.
// --guarded: it is never clear while one of PPG's accounts could save something without the guard (Decision 9, authorized with PPG
//   itself on 1 January 2027, in disposable installations only). --inside always means this too: PPG doesn't serve without the guard.
// The two switches exist only because those decisions are open; the older tests need an open door and a table without the guard.
//
// PostgreSQL lets its account change its own password and its own default settings, and nobody can forbid that. So nobody else gets in:
// the account may have six connections, and the watcher holds all six. Without all of them it isn't clear. It also knows them by number:
// any other one of ppg_watch is a finding. And its answer names them, because PPG looks at this account itself, too (src/stop.ts).
//
// What it can't do: whoever controls this Windows account controls the watcher too. It doesn't see refused connections, data that is
// only read, or a connection of another account, an account, a right or an object that comes and goes between two quick looks.
import { execFile, spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, type KeyObject, sign as signBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { connect, createServer, type Socket } from 'node:net';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import pg from 'pg';
import { clearanceProblem, MAX_LOOK_MS, pipeOf, readSigned, recordProblem } from '../src/stop.ts';
import * as L from './pg-lifecycle.ts';

export { clearanceProblem, MAX_LOOK_MS, pipeOf, readSigned, recordProblem }; // PPG reads the same way

/** What was seen: key -> [content, version]. The version changes when a row or file is written, even with equal content. */
export type Lines = Map<string, [string, string]>;
export type Session = { account: string | null; db: string | null; address: string | null; kind: string; superuser?: boolean | null;
  starting?: boolean; badge?: string | null; pid?: number; started?: Date; own?: boolean };
export type Window = { id: string; badge: string };
/** approver: the Product Owner's public key; without one, no window is ever valid. program: PostgreSQL's own program folder. service: PPG's own record. inside: the test database PPG uses. */
export type Options = { port: number; password: string; data: string; log: string; register: string; folder: string; service?: string; app?: string; program?: string; approver?: string; inside?: string; closedDoor?: boolean; guarded?: boolean };
type Rec = { runId: string; database: string; oid: number | null; version?: string; createdAt: string; dropping?: string };

const INSIDE = ['postgres', 'template1', 'ppg'];
const SLOTS = 6; // the connections it holds: all that its account may have (watch_role.sql)
const [LOOKING, CLEAR] = ['7300118, 1', '7300119']; // two of the three locks of save_guard.sql; the second number of CLEAR is the time of the look
/** The number of the third lock, from the fingerprint of PPG's first question. Only PPG knows the question itself. */
export const ticketLock = (fingerprint: string) => String(BigInt.asIntN(64, BigInt(`0x${fingerprint.slice(0, 16)}`)));
/** The saves that keep the first lock: past the guard, and not over. The lock table holds short transaction numbers, the rest wants the full ones. */
const ENDING = `SELECT (n - mod(n - min(x.transactionid::text::bigint), 4294967296))::text AS id
  FROM pg_locks l JOIN pg_locks x ON x.pid = l.pid AND x.locktype = 'transactionid' AND x.mode = 'ExclusiveLock' AND x.granted, (SELECT pg_snapshot_xmax(pg_current_snapshot())::text::bigint AS n) s
  WHERE l.locktype = 'advisory' AND l.objsubid = 2 AND (l.classid, l.objid) = (${LOOKING}) AND l.mode = 'ShareLock' AND l.granted GROUP BY l.pid, n`;
const sha256 = (x: string | Buffer) => createHash('sha256').update(x).digest('hex');

// ---------------------------------------------------------------- the 24 hidden settings (SD7.15) and their proposed values
const path = (p: string) => resolve(p).replaceAll('\\', '/').toLowerCase();
/** PostgreSQL 18.7's own default, except the paths and unix_socket_directories, which pg-dev.ts sets. */
export const HIDDEN: Record<string, string | ((data: string) => string)> = {
  shared_preload_libraries: '', session_preload_libraries: '', output_plugin_libraries: 'pgoutput, test_decoding', oauth_validator_libraries: '',
  jit_provider: 'llvmjit', dynamic_library_path: '$libdir', extension_control_path: '$system',
  config_file: (d) => path(join(d, 'postgresql.conf')), hba_file: (d) => path(join(d, 'pg_hba.conf')),
  ident_file: (d) => path(join(d, 'pg_ident.conf')), data_directory: (d) => path(d), external_pid_file: '',
  log_directory: 'log', log_filename: 'postgresql-%Y-%m-%d_%H%M%S.log', unix_socket_directories: '',
  ssl_ciphers: 'HIGH:MEDIUM:+3DES:!aNULL', ssl_tls13_ciphers: '', ssl_groups: 'X25519:prime256v1', ssl_dh_params_file: '',
  ssl_min_protocol_version: 'TLSv1.2', ssl_max_protocol_version: '', ssl_passphrase_command: '', krb_server_keyfile: '',
  primary_conninfo: '',
};
export function hiddenProblems(now: Lines, data: string) {
  return Object.entries(HIDDEN).flatMap(([name, want]) => {
    const seen = now.get(`setting|${name}`)?.[0];
    if (seen === undefined) return [`setting|${name}: can't be read, so it isn't checked`];
    const [got, wanted] = typeof want === 'string' ? [seen, want] : [path(seen), want(data)];
    return got === wanted ? [] : [`setting|${name}: is ${JSON.stringify(seen)}, approved is ${JSON.stringify(wanted)}`];
  });
}

// ---------------------------------------------------------------- what is read: the whole server
/** Their values can hold a password, so only a fingerprint of them is kept. */
export const SECRET = ['primary_conninfo', 'ssl_passphrase_command', 'archive_command', 'restore_command', 'archive_cleanup_command', 'recovery_end_command'];
const WHO = "CASE s.setrole WHEN 0 THEN 'every account' ELSE s.setrole::regrole::text END";
const ACL = (col: string) => `coalesce((SELECT string_agg(a::text, ' ' ORDER BY a::text) FROM unnest(${col}) a), 'default')`;
const SHARED = [
  `SELECT 'role|' || r.rolname, format('superuser %s, inherit %s, create role %s, create db %s, login %s, replication %s, bypass rls %s, limit %s, until %s',
     r.rolsuper, r.rolinherit, r.rolcreaterole, r.rolcreatedb, r.rolcanlogin, r.rolreplication, r.rolbypassrls, r.rolconnlimit, r.rolvaliduntil), a.xmin::text
   FROM pg_roles r JOIN pg_authid a ON a.rolname = r.rolname`,
  `SELECT format('membership|%s in %s, given by %s', m.member::regrole, m.roleid::regrole, m.grantor::regrole),
     format('admin %s, inherit %s, set %s', m.admin_option, m.inherit_option, m.set_option), format('%s:%s', m.oid, m.xmin) FROM pg_auth_members m`,
  `SELECT 'role settings|' || ${WHO}, array_to_string(s.setconfig, '; '), s.xmin::text FROM pg_db_role_setting s WHERE s.setdatabase = 0`,
  `SELECT 'database|' || d.datname, format('owner %s, access %s, template %s, connections %s, limit %s, tablespace %s, login trigger %s', d.datdba::regrole,
     ${ACL('d.datacl')}, d.datistemplate, d.datallowconn, d.datconnlimit, (SELECT spcname FROM pg_tablespace t WHERE t.oid = d.dattablespace),
     d.dathasloginevt), format('%s:%s', d.oid, d.xmin) FROM pg_database d`,
  `SELECT format('database settings|%s|%s', d.datname, ${WHO}), array_to_string(s.setconfig, '; '), s.xmin::text
   FROM pg_db_role_setting s JOIN pg_database d ON d.oid = s.setdatabase`,
  `SELECT 'tablespace|' || t.spcname, format('owner %s, access %s, options %s, location %s', t.spcowner::regrole, ${ACL('t.spcacl')}, t.spcoptions,
     pg_tablespace_location(t.oid)), t.xmin::text FROM pg_tablespace t`,
  // Everything in any database that was given to ppg_watch or belongs to it. It can change its own defaults for new objects,
  // and no right can forbid that. PPG reads the same (src/stop.ts).
  "SELECT 'rights|ppg_watch', string_agg(concat_ws(':', d.dbid, d.classid, d.objid, d.objsubid, d.deptype), ' ' ORDER BY d.dbid, d.classid, d.objid, d.objsubid, d.deptype), "
    + "string_agg(d.xmin::text, ' ' ORDER BY d.dbid, d.classid, d.objid, d.objsubid, d.deptype) FROM pg_shdepend d WHERE d.refclassid = 'pg_authid'::regclass AND d.refobjid = 'ppg_watch'::regrole",
  `SELECT 'right on a setting|' || p.parname, ${ACL('p.paracl')}, p.xmin::text FROM pg_parameter_acl p`,
  "SELECT 'replication slot|' || slot_name, format('%s %s %s', slot_type, database, plugin), '' FROM pg_replication_slots",
  "SELECT format('subscription|%s|%s', subdbid, subname), format('owner %s, enabled %s', subowner::regrole, subenabled), '' FROM pg_subscription",
  "SELECT 'replication origin|' || roname, '', '' FROM pg_replication_origin",
  "SELECT format('comment|%s %s', classoid::regclass, objoid), description, xmin::text FROM pg_shdescription",
  "SELECT format('security label|%s %s %s', classoid::regclass, objoid, provider), label, xmin::text FROM pg_shseclabel",
  "SELECT 'shared catalogs', string_agg(relname, ' ' ORDER BY relname), '' FROM pg_class WHERE relisshared AND relkind = 'r'",
  `SELECT 'setting|' || s.name, CASE WHEN s.name = ANY ('{${SECRET.join()}}') AND s.setting <> ''
     THEN 'set, SHA-256 ' || encode(sha256(convert_to(s.setting, 'UTF8')), 'hex') ELSE coalesce(s.setting, '') END
     || CASE WHEN s.pending_restart THEN ' (another value waits for a restart)' ELSE '' END, '' FROM pg_settings s`,
  `SELECT 'marker|' || n, coalesce(current_setting(n, true), ''), '' FROM unnest(ARRAY['ppg.instance_purpose', 'ppg.disposable_instance']) n`,
];

// Every row of every catalog of one database, so that nothing has to be listed by hand. Left out, with the reason:
const LEFT_OUT = new Set([
  'pg_statistic', 'pg_statistic_ext_data', 'pg_largeobject', // data, not structure; closed to this account
  'pg_depend', // follows from the other catalogs
  'pg_user_mapping', // closed to this account; read through pg_user_mappings below
]);
const VOLATILE = new Set(['relpages', 'reltuples', 'relallvisible', 'relallfrozen', 'relfrozenxid', 'relminmxid', 'relfilenode']); // pg_class: upkeep
type Cat = { name: string; key: string[] | null; cols: string[]; named: string | null; rel: string | null; readable: boolean };
async function catalogs(c: pg.Client): Promise<Cat[]> {
  return (await c.query(`
    SELECT c.relname::text AS name, has_table_privilege(c.oid, 'SELECT') AS readable,
      (SELECT array_agg(a.attname::text ORDER BY k.ord) FROM pg_index i, unnest(i.indkey) WITH ORDINALITY k(n, ord), pg_attribute a
       WHERE i.indrelid = c.oid AND i.indisprimary AND a.attrelid = c.oid AND a.attnum = k.n) AS key,
      array_agg(a.attname::text ORDER BY a.attnum) AS cols,
      min(a.attname::text) FILTER (WHERE a.atttypid = 'name'::regtype AND a.attnum <= 2) AS named,
      min(a.attname::text) FILTER (WHERE a.attname ~ 'relid$' AND a.atttypid = 'oid'::regtype AND a.attname !~ 'frel|confrel|constrrel') AS rel
    FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
    WHERE c.relnamespace = 'pg_catalog'::regnamespace AND c.relkind = 'r' AND NOT c.relisshared GROUP BY c.oid, c.relname`)).rows.filter((x: Cat) => !LEFT_OUT.has(x.name));
}
async function insideLines(c: pg.Client): Promise<Lines> {
  const lines: Lines = new Map();
  for (const t of await catalogs(c)) {
    if (!t.readable || !t.key) { lines.set(t.name, [t.readable ? 'has no key' : "can't be read", '']); continue; }
    const q = (x: string) => `t.${pg.escapeIdentifier(x)}`;
    const from = `FROM pg_catalog.${pg.escapeIdentifier(t.name)} t`;
    const row = `md5(ROW(${t.cols.filter((x) => !VOLATILE.has(x)).map(q).join()})::text)`;
    const order = t.key.map(q).join();
    const owner = t.cols.find((x) => x.endsWith('owner'));
    const acl = t.cols.find((x) => x.endsWith('acl'));
    const label = [t.name === 'pg_proc' ? 't.oid::regprocedure' : t.name === 'pg_class' ? 't.oid::regclass' : t.named && q(t.named),
      t.rel && `${q(t.rel)}::regclass`, ...t.key.map((k) => `${q(k)}::text`)].filter(Boolean).join();
    const { rows } = await c.query({ rowMode: 'array', text: `
      SELECT concat_ws(' ', ${label}), concat_ws(', ', ${[owner && `'owner ' || ${q(owner)}::regrole`, acl && `'access ' || ${ACL(q(acl))}`, row].filter(Boolean).join()}),
        t.xmin::text ${from} WHERE ${q(t.key[0])}::oid >= 16384
      UNION ALL SELECT 'built in', md5(string_agg(${row}, '' ORDER BY ${order})), md5(string_agg(t.xmin::text, ' ' ORDER BY ${order}))
        ${from} WHERE ${q(t.key[0])}::oid < 16384 HAVING count(*) > 0` });
    for (const [k, content, version] of rows) lines.set(`${t.name}|${k}`, [content, version]);
  }
  for (const r of (await c.query('SELECT srvname, usename FROM pg_user_mappings')).rows) lines.set(`pg_user_mapping|${r.srvname} ${r.usename}`, ['', '']);
  return lines;
}
/** The server and one database, as the account behind c sees them, in one read-only moment. */
export async function readDatabase(c: pg.Client, db: string, shared: boolean): Promise<Lines> {
  const lines: Lines = new Map();
  if (shared) for (const text of SHARED) for (const [k, content, version] of (await c.query({ text, rowMode: 'array' })).rows) lines.set(k, [content, version]);
  for (const [k, v] of await insideLines(c)) lines.set(`in ${db}|${k}`, v);
  return lines;
}

// ---------------------------------------------------------------- what a quick look reads: that something was written, not what
/** For every catalog one number made of all its rows' keys and versions. Writing, adding or removing a row changes it. */
export type Prints = Map<string, string>;
const print = (...cols: string[]) => `coalesce(sum(hash_record_extended(ROW(t.xmin, ${cols.map((x) => `t.${pg.escapeIdentifier(x)}`).join()}), 0)), 0)::text`;
const knownDb = (inside = 'ppg') => `t.setdatabase = 0 OR t.setdatabase IN (SELECT oid FROM pg_database WHERE datname IN ('ppg', 'postgres', 'template0', 'template1', '${inside}'))`;
const server = (known: string) => [`'accounts', ${print('rolname')} FROM pg_authid t`, `'memberships', ${print('oid')} FROM pg_auth_members t`, `'tablespaces', ${print('oid')} FROM pg_tablespace t`,
  `'settings of accounts', ${print('setdatabase', 'setrole')} FROM pg_db_role_setting t WHERE ${known}`, `'rights on settings', ${print('oid')} FROM pg_parameter_acl t`,
  `'rights of ppg_watch', ${print('dbid', 'classid', 'objid', 'objsubid', 'deptype')} FROM pg_shdepend t WHERE t.refclassid = 'pg_authid'::regclass AND t.refobjid = 'ppg_watch'::regrole`,
  // The names of these two begin alike: registered test databases come and go.
  `'databases', ${print('oid')} FROM pg_database t`, `'databases, settings', ${print('setdatabase', 'setrole')} FROM pg_db_role_setting t WHERE NOT (${known})`];
const printTexts = new Map<string, string>(); // one long question for each database, made once
async function readPrints(c: pg.Client, db: string, test?: string): Promise<Prints> {
  if (!printTexts.has(db)) {
    const inside = (await catalogs(c)).filter((t) => t.readable && t.key).map((t) => `'${t.name} in ${db}', ${print(...t.key!)} FROM pg_catalog.${pg.escapeIdentifier(t.name)} t`);
    printTexts.set(db, [...(db === 'postgres' ? server(knownDb(test)) : []), ...inside].map((x) => `SELECT ${x}`).join(' UNION ALL '));
  }
  return new Map((await c.query({ name: 'prints', text: printTexts.get(db)!, rowMode: 'array' })).rows as [string, string][]); // named: PostgreSQL plans it once for each connection
}

// ---------------------------------------------------------------- decisions (pure, tested in test/pg-watch.test.ts)
/**
 * What a quick look adds to what the last complete comparison judged. moved: the kinds that were written since, and what had been
 * judged of them. Gives the kinds that are as before again although nobody could say what it was.
 */
export function moves(judged: Prints, now: Prints, moved: Prints): string[] {
  const back: string[] = [];
  for (const [k, v] of now) {
    const was = judged.get(k);
    if (was === undefined) continue; // nothing was compared yet, so nothing is clear either
    if (v !== was) { if (!moved.has(k)) moved.set(k, was); continue; }
    if (moved.get(k) === v && !k.startsWith('databases')) back.push(k);
    moved.delete(k);
  }
  return back;
}
const short = (s: string) => (s.length > 160 ? `${s.slice(0, 157)}...` : s);
export function compare(base: Lines, now: Lines): string[] {
  const found: string[] = [];
  for (const [k, [content, version]] of base) {
    const n = now.get(k);
    if (!n) found.push(`${k}: gone; approved is ${short(content)}`);
    else if (n[0] !== content) found.push(`${k}: is ${short(n[0])}; approved is ${short(content)}`);
    else if (n[1] !== version) found.push(`${k}: reads as approved, but it was written again since (changed and put back, or a new password)`);
  }
  for (const [k, [content]] of now) if (!base.has(k)) found.push(`${k}: not in the approved baseline: ${short(content)}`);
  return found;
}

// ---------------------------------------------------------------- what the Product Owner signed
// Ed25519. The private key is kept encrypted with a passphrase that only the Product Owner types; to check, the public key is enough.
export function sign(body: object, privateKey: string | KeyObject, passphrase = '') {
  const text = JSON.stringify(body);
  return JSON.stringify({ text, signature: signBytes(null, Buffer.from(text), { key: privateKey as string, passphrase }).toString('base64') });
}
/** The maintenance window that is open now: signed, begun and not over. badge is the SHA-256 of the application name its connections carry. */
export function openWindow(file: string | null, approver: string | undefined, now: number): Window | null {
  const w = readSigned(file, approver);
  if (w?.use !== 'window' || !w.id || !/^[0-9a-f]{64}$/.test(w.badge)) return null;
  return Date.parse(w.from) <= now && now < Date.parse(w.until) ? { id: w.id, badge: w.badge } : null;
}

const BACKGROUND = new Set(['autovacuum launcher', 'autovacuum worker', 'logical replication launcher', 'background writer', 'checkpointer', 'walwriter',
  'walsummarizer', 'archiver', 'startup', 'io worker', 'parallel worker', 'logger']);
/**
 * null: as authorized (proposed list). "maintenance|...": a superuser or ppg_migrator with the badge of the open window.
 * "session|...": anything else, a superuser above all. Both stop PPG. What can't be determined counts as a superuser.
 */
export function sessionProblem(s: Session, isTestDb: (db: string) => boolean, window: Window | null, inside = INSIDE): string | null {
  if (BACKGROUND.has(s.kind)) return null;
  const who = `${s.account} in ${s.db} from ${s.address ?? 'no address'} (${s.kind})`;
  const which = `process ${s.pid}, since ${s.started?.toISOString()}`;
  if (s.kind === 'client backend' && ['127.0.0.1', '::1'].includes(s.address ?? '')) {
    const db = s.db ?? '';
    const allowed = new Map([...['ppg_app', 'ppg_login'].map((a) => [a, db === 'ppg' || isTestDb(db)] as const), ['ppg_backup', db === 'ppg'], ['ppg_watch', s.own === true && inside.includes(db)]]);
    if (s.superuser === false && allowed.get(s.account ?? '')) return null;
    if (window && s.badge === window.badge && (s.superuser === true || s.account === 'ppg_migrator')) return `maintenance|${who}, window ${window.id}, ${which}`;
  }
  return `session|${who}${s.superuser === false ? '' : `: ${s.superuser ? 'a superuser connection' : "it can't be determined whether this is a superuser"}; ${which}`}`;
}
/** Accounts that no rule of PPG makes a superuser. The baseline and every look at the connections watch that this stays so. */
const KNOWN = new Set(['ppg_app', 'ppg_login', 'ppg_migrator', 'ppg_backup', 'ppg_watch']);
/** null: pg_hba.conf lets in only the known accounts, by name. A line that isn't understood counts as an open door. */
export function doorProblem(hba: string): string | null {
  for (const line of hba.split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim()).filter(Boolean)) {
    if (/^host\s+\S+\s+\S+\s+\S+\s+reject$|^local\s+\S+\s+\S+\s+reject$/.test(line)) continue;
    const [type, , users = ''] = line.split(/\s+/);
    if (!/^(host|local)$/.test(type) || /["\\@]/.test(line) || !users.split(',').every((u) => KNOWN.has(u))) return `door|the connection rules may let a superuser in: ${short(line)}`;
  }
  return null;
}
/** Nobody looked for a while: the watcher was held up, or the computer slept. */
export const gapProblem = (ms: number) => (ms > 3000 ? `watch|nobody looked at the connections for ${Math.round(ms / 1000)} s` : null);
export const clockProblem = (wallMs: number, runningMs: number) => (Math.abs(wallMs - runningMs) > 5000 ? "clock|the computer's clock was changed, or the computer slept" : null);
/** The part of the log that was already seen must still be there, unchanged. Its text isn't interpreted. */
export function logProblem(before: { size: number; sha: string } | undefined, log: Buffer): string | null {
  if (!before) return null;
  if (log.length < before.size) return `log|the server's log is shorter than before (${log.length} of ${before.size} bytes)`;
  return sha256(log.subarray(0, before.size)) === before.sha ? null : "log|an already recorded part of the server's log was changed";
}

// ---------------------------------------------------------------- the register of test databases (the harness's run records)
const PENDING_MS = 60_000;
function readRegister(dir: string) {
  const open: Rec[] = [];
  const dropped = new Set<number>();
  for (const f of existsSync(dir) ? readdirSync(dir) : []) {
    if (!/^[0-9a-f]{32}(\.dropped)?\.json$/.test(f)) continue;
    const r: Rec = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    if (f.endsWith('.dropped.json')) dropped.add(r.oid!); else open.push(r);
  }
  return { open, dropped };
}
/** Takes the registered test databases out of now and returns what is wrong with any database that isn't in the baseline. */
export function testDatabases(now: Lines, base: Lines, open: Rec[], at: number) {
  // The harness announces a creation and a drop before it starts; for a minute the database may look unfinished.
  const recent = (since?: string) => since !== undefined && at - Date.parse(since) < PENDING_MS;
  const busy = (r?: Rec) => !!r && (r.oid === null ? recent(r.createdAt) : recent(r.dropping));
  const oids = [...now].filter(([k]) => k.startsWith('database|')).map(([, v]) => Number(v[1].split(':')[0]));
  const found: { text: string; oid: number | null }[] = [];
  const names = new Set<string>();
  let pending = 0;
  const byName = new Map(open.map((r) => [r.database, r]));
  for (const key of [...now.keys()].filter((k) => k.startsWith('database|') && !base.has(k))) {
    const name = key.slice('database|'.length);
    const [content, version] = now.get(key)!;
    const settings = [...now].filter(([k]) => k.startsWith(`database settings|${name}|`));
    now.delete(key);
    settings.forEach(([k]) => now.delete(k));
    const r = byName.get(name);
    const oid = Number(version.split(':')[0]);
    if (busy(r) && (r!.oid === null || r!.oid === oid)) { pending++; continue; }
    const want = 'owner postgres, access postgres=CTc/postgres ppg_app=c/postgres ppg_backup=c/postgres ppg_login=c/postgres ppg_migrator=c/postgres, '
      + 'template f, connections t, limit -1, tablespace pg_default, login trigger f';
    const problem = !r ? 'not an expected database'
      : L.nameProblem(name) ?? (r.oid === null ? 'its creation was never finished' : null)
      ?? (r.oid !== oid ? `not the registered one (OID ${oid}, registered is ${r.oid})` : null)
      ?? (content !== want ? `is ${content}` : null)
      ?? (settings.length !== 1 || settings[0][0] !== `database settings|${name}|every account` || settings[0][1][0] !== `ppg.test_run=${r.runId}`
        ? `has other settings: ${settings.map(([k, v]) => `${k.split('|')[2]}: ${v[0]}`).join(' / ') || 'none'}` : null)
      ?? (r.version !== version ? 'was written again since it was registered (changed and put back?)' : null);
    if (problem) found.push({ text: `database|${name}: ${short(problem)}`, oid });
    else names.add(name);
  }
  for (const r of open) {
    if (base.has(`database|${r.database}`)) continue; // the one PPG uses: compared with the baseline, like ppg
    if (names.has(r.database) || found.some((f) => f.text.startsWith(`database|${r.database}:`))) continue;
    if (busy(r)) { pending ||= 1; continue; }
    found.push({ text: `database|${r.database}: registered, but it isn't on the server`, oid: null });
  }
  return { found, names, pending, oids };
}

// ---------------------------------------------------------------- the watcher
function configLines(o: Options): Lines {
  const lines: Lines = new Map();
  for (const f of ['postgresql.conf', 'postgresql.auto.conf', 'pg_hba.conf', 'pg_ident.conf']) {
    const s = statSync(join(o.data, f), { bigint: true });
    lines.set(`file|${f}`, [sha256(readFileSync(join(o.data, f))), `${s.ino}:${s.mtimeNs}:${s.ctimeNs}`]); // mtime can be set back by anybody; ctime also changes when the file is renamed
  }
  return lines;
}
/** PostgreSQL's own program files, and who has rights on the folders (the folder itself, not every file in it). */
const hashes = new Map<string, [string, string]>(); // a file is read again only when its version changed
async function windowsLines(o: Options): Promise<Lines> {
  const lines: Lines = new Map();
  for (const d of o.program ? ['bin', 'lib', 'share/extension'] : []) {
    for (const e of readdirSync(join(o.program!, d), { recursive: true, withFileTypes: true })) {
      if (!e.isFile()) continue;
      const f = join(e.parentPath, e.name);
      const s = statSync(f, { bigint: true });
      const version = `${s.size}:${s.ino}:${s.mtimeNs}`;
      if (hashes.get(f)?.[1] !== version) hashes.set(f, [sha256(await readFile(f)), version]);
      lines.set(`program file|${relative(o.program!, f).replaceAll('\\', '/')}`, hashes.get(f)!);
    }
  }
  const folders = { data: o.data, log: dirname(o.log), register: o.register, watcher: o.folder, ...(o.program ? { program: o.program } : {}) };
  await Promise.all(Object.entries(folders).filter(([, d]) => existsSync(d)).map(async ([name, d]) => {
    const { stdout } = await promisify(execFile)(join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'icacls.exe'), [d], { windowsHide: true });
    const rights = stdout.replace(d, '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.includes(':(')).sort().join('; ');
    lines.set(`folder rights|${name}`, [rights || "can't be read", '']);
  }));
  return lines;
}
/** One file after the other, with a pause in between: PPG's questions are answered in between, and PPG stops after a second without an answer. */
async function fileLines(o: Options): Promise<Lines> {
  const lines = configLines(o);
  for (const d of o.app ? ['src', 'public', 'node_modules', 'package.json', 'package-lock.json'] : []) {
    const p = join(o.app!, d);
    if (!existsSync(p)) continue;
    const files = statSync(p).isDirectory() ? readdirSync(p, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)) : [p];
    for (const f of files) lines.set(`app file|${relative(o.app!, f).replaceAll('\\', '/')}`, [sha256(await readFile(f)), '']);
  }
  return lines;
}

// ---------------------------------------------------------------- the helper that listens to the database folders (BL-06)
// Node's own fs.watch asks Windows for every kind of message, about 200 for one new database, and Windows drops some of them as
// soon as many databases are made. Windows PowerShell can ask for names only (2 messages for a database that comes and goes) and
// gives them more room. If Windows drops one all the same, it says so, and that stays an alarm. The helper ends with its parent.
const LISTEN = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$parent = Get-Process -Id $env:PPG_LISTEN_PARENT
foreach ($d in $env:PPG_LISTEN_TO -split '\\|') {
  $w = New-Object IO.FileSystemWatcher $d
  $w.NotifyFilter = 'FileName, DirectoryName'
  $w.InternalBufferSize = [int]$env:PPG_LISTEN_ROOM
  foreach ($e in 'Created', 'Deleted', 'Renamed', 'Error') { Register-ObjectEvent $w $e -SourceIdentifier ($e + '|' + $d) | Out-Null }
  $w.EnableRaisingEvents = $true
}
[Console]::WriteLine('open')
while (-not $parent.HasExited) {
  $e = Wait-Event -Timeout 1
  [Console]::WriteLine('alive')
  while ($e) {
    foreach ($x in @($e)) {
      [Console]::WriteLine($x.SourceIdentifier + '|' + $x.SourceEventArgs.Name + '|' + $x.SourceEventArgs.OldName)
      Remove-Event -EventIdentifier $x.EventIdentifier
    }
    $e = Get-Event
  }
}`;
/** room and text are only changed by the tests: Windows made to drop messages, and a helper that says nothing. */
export function listenTo(dirs: string[], changed: (dir: string, name: string) => void, room = 65_536, text = LISTEN) {
  const p = spawn(join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', text],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PPG_LISTEN_PARENT: String(process.pid), PPG_LISTEN_TO: dirs.join('|'), PPG_LISTEN_ROOM: String(room) } });
  let heard = performance.now();
  let [lost, ended, said] = ['', '', ''];
  const open = new Promise<void>((done) => {
    createInterface(p.stdout).on('line', (l) => {
      heard = performance.now();
      const [kind, dir, name, old] = l.split('|');
      if (kind === 'open') done();
      else if (kind === 'Error') lost = `watcher|messages about ${basename(dir)} were lost`;
      else if (dir) for (const n of [name, old]) if (n) changed(dir, n);
    });
    p.stderr.on('data', (d) => { said += d; });
    p.on('error', (e) => { ended = `watcher|the database folders can't be watched: ${e.message}`; done(); });
    p.on('exit', () => { ended ||= `watcher|the database folders aren't watched any more${said ? `: ${said.trim().split('\n')[0]}` : ''}`; done(); });
  });
  return {
    pid: p.pid,
    open: Promise.race([open, sleep(20_000, undefined, { ref: false })]),
    problem: () => ended || lost || (performance.now() - heard > 15_000 ? 'watcher|the helper that watches the database folders is silent' : ''),
    settled: () => { lost = ''; }, // by a new baseline; an ended helper isn't
    close: () => { p.kill(); },
  };
}

export function startWatcher(o: Options) {
  if (o.inside !== undefined && L.nameProblem(o.inside)) throw new L.Refused(L.nameProblem(o.inside)!); // its name goes into SQL
  const inside = [...INSIDE, ...(o.inside ? [o.inside] : [])];
  const main = o.inside ?? 'ppg'; // PPG's own database: the quick looks and the two locks are there
  const at = (f: string) => join(o.folder, f);
  const text = (f: string) => (existsSync(at(f)) ? readFileSync(at(f), 'utf8') : null);
  mkdirSync(o.folder, { recursive: true });
  const clients = new Map<string, pg.Client>();
  const opening = new Set<Promise<void>>(); // its connections that are just being opened
  const mine = new Set<string>(); // every connection it ever had, by number and beginning: Windows soon gives a number again
  const numbers = new WeakMap<pg.Client, number>();
  const made = new Set<string>(); // database folders that appeared or vanished, by OID
  const latched = new Set<string>();
  const maintenance = new Set<string>(); // superusers with the badge of an open window: expected, and still a reason to stop
  const waiting = new Map<string, number>(); // connections that haven't signed in yet
  // A new key at every start, kept in memory only. Its public half is the watcher's name, so PPG notices that another one answers.
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const id = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  let clock = [Date.now(), performance.now()];
  let current = '';
  let base: Lines | null = null;
  let written = '';
  let [lookedAt, glancedAt] = ['', ''];
  let compared = 0; // when the last full look ended, by a clock that nobody can set
  let [cantLook, cantGlance, cantHold]: string[][] = [[], [], []]; // true only while it lasts
  const judged: Prints = new Map(); // what the last complete comparison saw, for the quick looks to go on from
  let judging: Prints | undefined; // the same, just finished; it counts from the next quick look on, so that no look begun earlier is measured by it
  const moved: Prints = new Map(); // what was written since. Never clear until a complete comparison has judged it
  const ending = new Map<string, string>(); // saves that were in PostgreSQL's last step when a look couldn't wait for them any longer, by transaction number
  let clearAt = 0; // the second number of the lock CLEAR it holds; 0: it holds none
  let ticket = ''; // the number of the third lock it holds; '': it holds none
  let full = false; // it has held all its connections at once
  let [doorFile, doorServer]: string[][] = [[], []];
  let knockedAt = -Infinity;
  let state = {}; // what the last look said
  let lastGlance = 0;
  let serverTime = ''; // PostgreSQL's own clock at the last look, to compare with its log and its COMMITs: two programs' clocks differ
  let running = false;
  let last: { head?: string; log?: { size: number; sha: string } } = {};
  try { last = JSON.parse(text('status.json') ?? '{}'); } catch { /* the same as missing: reported below */ }
  let { head, log } = last;
  let lostState = existsSync(at('record.jsonl')) && (!head || !log) ? 'record|the last state is missing, so its end and the log cannot be compared' : '';
  const windowNow = () => openWindow(text('window.json'), o.approver, Date.now());
  // A database that is made and dropped between two looks still makes and removes a folder.
  const eye = listenTo(['base', 'pg_tblspc'].map((d) => join(o.data, d)), (dir, name) => {
    if (name !== 'pgsql_tmp') made.add(dir.endsWith('base') ? name : `pg_tblspc/${name}`);
  });
  async function open(c: pg.Client) {
    await c.connect();
    await c.query('SET search_path = pg_catalog, pg_temp');
    const { pid, started } = (await c.query('SELECT pid, backend_start AS started FROM pg_stat_activity WHERE pid = pg_backend_pid()')).rows[0];
    mine.add(`${pid} ${+started}`);
    numbers.set(c, pid);
  }
  async function client(db: string, purpose = db) {
    let c = clients.get(purpose);
    for (const begun = performance.now(); !c;) {
      // A superuser can hold up the glance by locking the list of accounts. After a second without an answer it counts as failed.
      c = new pg.Client({ host: '127.0.0.1', port: o.port, user: 'ppg_watch', password: o.password, database: db, application_name: 'ppg_watch', connectionTimeoutMillis: 10_000,
        statement_timeout: ['glance', 'saves'].includes(purpose) ? 1000 : 10_000 });
      c.on('error', () => {
        clients.delete(purpose);
        // A server that restarts between two glances may come back with other rules, so this stays a finding and the door is tried again.
        if (purpose === 'saves') [clearAt, ticket] = [0, ''];
        if (running && ['glance', 'saves'].includes(purpose)) latched.add('watch|the connection to the server was lost, so nobody looked for a moment');
        knockedAt = -Infinity;
      });
      const opened = open(c);
      opening.add(opened);
      try { await opened; clients.set(purpose, c); } catch (e) {
        await c.end().catch(() => {});
        // At its start, the connections of a watcher that has just ended can still be there. Later, a place that is taken is a stranger's.
        if (full || (e as { code?: string }).code !== '53300' || performance.now() - begun > 5000) throw e;
        c = undefined;
        await sleep(100);
      } finally { opening.delete(opened); }
    }
    return c;
  }
  let turn: Promise<unknown> = Promise.resolve();
  /** One at a time: a proposed baseline and a complete comparison use the same connections. */
  function look() {
    const one = turn.then(lookOnce, lookOnce).catch(async (e) => { await hangUp(inside); throw e; });
    turn = one;
    return one;
  }
  async function lookOnce() {
    const lines = await fileLines(o);
    for (const [k, v] of await windowsLines(o)) lines.set(k, v);
    const prints: Prints = new Map();
    const ways: string[] = [];
    if (!o.inside) await client('postgres', 'spare'); // it does nothing: without it, one place would be free
    await Promise.all(inside.map(async (db) => {
      const c = await client(db);
      await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      for (const [k, v] of await readDatabase(c, db, db === 'postgres')) lines.set(k, v);
      if (db !== 'template1') for (const [k, v] of await readPrints(c, db, o.inside)) prints.set(k, v); // of the very same moment
      if (db === main && o.guarded) ways.push(...(await c.query('SELECT account, way FROM ppg_guard.ways_around')).rows.map((r) => `guard|${r.account} could save without the guard: ${r.way}`));
      await c.query('COMMIT');
    }));
    return { lines, prints, ways };
  }
  const hangUp = async (which = [...clients.keys()]) => { for (const k of which) { const c = clients.get(k); clients.delete(k); await c?.end().catch(() => {}); } };

  /** Writes the status at every look, and a line into the record when something is new. */
  function publish() {
    const window = windowNow();
    const late = running && lookedAt && performance.now() - compared > MAX_LOOK_MS ? [`watcher|the whole server wasn't compared for ${MAX_LOOK_MS / 1000} s`] : [];
    const seen = () => [...latched, ...new Set([...cantLook, ...cantGlance, ...cantHold, ...doorFile, ...doorServer, ...late, eye.problem()])].filter(Boolean);
    const unjudged = [...moved.keys()].map((k) => `written|${k}: the complete comparison hasn't judged yet what it was`);
    const saves = [...ending].map(([n, how]) => `save|transaction ${n} was ending when a look couldn't wait for it any longer: ${({ 'in progress': 'not over yet', committed: 'saved', aborted: 'undone' } as Record<string, string>)[how] ?? how}`);
    const said = () => ({ baseline: current, findings: seen(), maintenance: [...maintenance], window: window?.id, unjudged, saves });
    if (JSON.stringify(said()) !== written) {
      const lines = (text('record.jsonl') ?? '').split('\n').filter(Boolean);
      const end = lines.length ? sha256(lines.at(-1)!) : '';
      if (head !== undefined && head !== end) latched.add('record|its end is missing or was replaced');
      written = JSON.stringify(said());
      const line = JSON.stringify({ n: lines.length + 1, prev: end, at: new Date().toISOString(), server: serverTime, watcher: id, ...said() });
      appendFileSync(at('record.jsonl'), `${line}\n`);
      head = sha256(line);
    }
    const findings = seen();
    full ||= clients.size === SLOTS;
    const clear = findings.length === 0 && maintenance.size === 0 && moved.size === 0 && judged.size > 0 && window === null && lookedAt !== '' && clients.size === SLOTS;
    state = { at: lookedAt, glance: glancedAt, watcher: id, baseline: current, clear, findings: findings.length, maintenance: maintenance.size, unjudged: moved.size, head, log, connections: [...clients.values()].map((c) => numbers.get(c)) };
    writeFileSync(at('status.json.new'), JSON.stringify(state));
    // Never half-written: PPG would take that for a stop. If it can't be replaced, the old answer grows too old, and PPG stops.
    for (let i = 0; i < 5; i++) try { renameSync(at('status.json.new'), at('status.json')); break; } catch { /* in use: once more */ }
    return { clear, findings, maintenance: [...maintenance], unjudged, saves };
  }

  /**
   * PPG serves: the last line of its own record is a start with this very watcher, and PPG's own line to it is open. If not, the
   * database lets no save through, however clear everything is: not after a crash, an orderly end or a stop for PPG's own reasons either.
   * Gives the number of the third lock, or '' if PPG doesn't serve.
   */
  function serving() {
    try { const l = JSON.parse(readFileSync(o.service!, 'utf8').trimEnd().split('\n').at(-1)!); return l.kind === 'started' && l.watcher === id && [...lines.values()].includes(l.line) ? ticketLock(l.line) : ''; } catch { return ''; }
  }

  /** A quick look, several times a second: who is connected, what was written in the catalogs, and the settings and rules files. One at a time. */
  let busy: Promise<ReturnType<typeof publish>> | undefined;
  const glance = () => (busy ??= glanceOnce().finally(() => { busy = undefined; }));
  async function glanceOnce() {
    const now = performance.now();
    const gap = running && full && lastGlance ? gapProblem(now - lastGlance) : null; // before it has all its connections, it was never clear
    if (gap) latched.add(gap);
    lastGlance = now;
    judging?.forEach((v, k) => judged.set(k, v));
    judging = undefined;
    cantHold = [];
    let holding = false;
    let looked = 0;
    if (running) try {
      // Waits for the saves that are ending; the guard gives each of them half a second. New ones wait until the look is over.
      // The look counts from here, before anything is read.
      const r = await (await client(main, 'saves')).query(`SELECT pg_advisory_lock(${LOOKING}); SELECT ((extract(epoch FROM clock_timestamp()) * 1000)::bigint % 2147483647)::int AS ms`);
      holding = true;
      looked = (r as unknown as pg.QueryResult[])[1].rows[0].ms;
    } catch (e) { cantHold = [`watcher|can't hold up the saves while it looks: ${(e as Error).message}`]; }
    let seen: Promise<Prints> | undefined;
    try {
      seen = readPrints(await client(main, 'saves'), main);
      seen.catch(() => {}); // awaited below
      const c = await client('postgres', 'glance');
      const sessions: (Session & { server: string })[] = (await c.query('SELECT s.*, clock_timestamp()::text AS server FROM ppg_watch.sessions() s')).rows;
      serverTime = sessions[0]?.server ?? '';
      await Promise.allSettled(opening); // one of its own that was just being opened has its number only now
      const prints = new Map([...await readPrints(c, 'postgres', o.inside), ...await seen]);
      for (const k of moves(judged, prints, moved)) latched.add(`change|${k}: something was written, and everything is as before again`);
      if (cantHold.length) for (const r of (await c.query(ENDING)).rows) if (!ending.has(r.id)) ending.set(r.id, 'in progress');
      const open = [...ending].filter(([, how]) => how === 'in progress').map(([n]) => n);
      if (open.length) for (const r of (await c.query("SELECT i AS id, coalesce(pg_xact_status(i::xid8), 'not known any more') AS how FROM unnest($1::text[]) i", [open])).rows) ending.set(r.id, r.how);
      const window = windowNow();
      let tests: Set<string> | undefined;
      const isTestDb = (db: string) => (tests ??= new Set(readRegister(o.register).open.map((r) => r.database))).has(db);
      const still = new Set<string>();
      for (const s of sessions) {
        if (s.starting && !BACKGROUND.has(s.kind)) {
          const key = `process ${s.pid}, since ${s.started?.toISOString()}`;
          still.add(key);
          if (!waiting.has(key)) waiting.set(key, now);
          if (now - waiting.get(key)! > 5000) latched.add(`session|somebody from ${s.address ?? 'no address'} hasn't signed in after 5 s, so it can't be determined who it is; ${key}`);
          continue;
        }
        s.own = mine.has(`${s.pid} ${+s.started!}`);
        const p = sessionProblem(s, isTestDb, window, inside);
        if (p) (p.startsWith('maintenance|') ? maintenance : latched).add(p);
      }
      for (const key of waiting.keys()) if (!still.has(key)) waiting.delete(key);
      const changed = base ? compare(new Map([...base].filter(([k]) => k.startsWith('file|'))), configLines(o)) : [];
      changed.forEach((f) => latched.add(f));
      if (o.closedDoor) {
        doorFile = [doorProblem(readFileSync(join(o.data, 'pg_hba.conf'), 'utf8')) ?? []].flat();
        if (changed.length) knockedAt = -Infinity;
      }
      cantGlance = [];
      glancedAt = new Date().toISOString();
    } catch (e) {
      cantGlance = [`watcher|can't check: ${(e as Error).message}`];
      await hangUp(['glance']);
      await seen?.catch(() => {}); // the way for the saves is told on the same connection
      serverTime = '';
    }
    const said = publish();
    if (!running) return said;
    try {
      // First what was seen, then the way for the saves that wait: they must meet the new state.
      const ours = said.clear ? serving() : '';
      const now = ours ? looked : 0;
      const steps = [now !== clearAt && now && `lock(${CLEAR}, ${now})`, now !== clearAt && clearAt && `unlock(${CLEAR}, ${clearAt})`,
        ours !== ticket && ours && `lock(${ours})`, ours !== ticket && ticket && `unlock(${ticket})`, holding && `unlock(${LOOKING})`].filter(Boolean);
      await (await client(main, 'saves')).query(steps.map((x) => `SELECT pg_advisory_${x}`).join('; '));
      [clearAt, ticket] = [now, ours];
    } catch (e) {
      cantHold = [`watcher|can't tell the saves what it saw: ${(e as Error).message}`];
      [clearAt, ticket] = [0, ''];
      await hangUp(['saves']); // both locks end with the connection, so nothing is saved
    }
    return cantHold.length && said.clear ? publish() : said;
  }

  /** A look that begins only now. One that was already under way could have missed what happened before the question. */
  let next: ReturnType<typeof glance> | undefined;
  const lookNow = () => (next ??= Promise.resolve(busy).then(() => { next = undefined; return glance(); }));
  const lines = new Map<Socket, string>(); // the open lines, each with the fingerprint of its first question
  const answering = createServer((s) => {
    let rest = '';
    lines.set(s, '');
    s.on('close', () => lines.delete(s));
    s.on('error', () => {});
    s.setEncoding('utf8').on('data', async (d) => {
      const questions = (rest + d).split('\n');
      rest = questions.pop()!;
      if (rest.length > 100 || questions.some((q) => q.length > 100)) { s.destroy(); return; }
      if (!questions.length) return;
      if (questions[0].startsWith('baseline ')) {
        s.end(JSON.stringify(await propose(questions[0].slice('baseline '.length)).then((sha) => ({ sha }), (e: Error) => ({ problem: e.message }))));
        return;
      }
      if (!lines.get(s)) lines.set(s, sha256(questions[0]));
      await lookNow();
      for (const question of questions) s.write(`${sign({ question, ...state }, privateKey)}\n`);
    });
  }).on('error', (e) => { latched.add(`watcher|its line for PPG can't be opened: ${e.message}`); });

  /**
   * Asks the running server itself whether it would let in an account that isn't known: it may use another rules file, or read
   * a line otherwise than doorProblem does. A server with a closed door refuses before it asks for a password.
   */
  async function knock() {
    const found: string[] = [];
    const others = [...base!].filter(([k, v]) => k.startsWith('role|') && !KNOWN.has(k.slice(5)) && /superuser t|login t/.test(v[0])).map(([k]) => k.slice(5));
    for (const user of others) for (const host of ['127.0.0.1', '::1']) for (const database of [...inside, 'replication']) {
      let code = 'ECONNRESET';
      // On Windows a refused connection is sometimes cut before the reason arrives. Then it asks again; only a clear refusal counts.
      for (let i = 0; i < 5 && code === 'ECONNRESET'; i++) {
        const c = new pg.Client({ host, port: o.port, user, password: 'not a password', connectionTimeoutMillis: 5000, ...(database === 'replication' ? { database: 'ppg', replication: 'true' } : { database }) } as pg.ClientConfig);
        c.on('error', () => {});
        code = await c.connect().then(() => 'signed in', (e) => e.code ?? e.message);
        await c.end().catch(() => {});
      }
      if (code !== '28000') found.push(`door|the running server doesn't refuse ${user} in ${database} from ${host} (${code})`);
    }
    return found;
  }

  /** Writes a proposed baseline. It counts only when its SHA-256 stands in baseline.approved, which this program never writes. */
  async function propose(reason: string) {
    const { lines: now, ways } = await look();
    const t = testDatabases(now, new Map([...now].filter(([k]) => /^database\|(ppg|postgres|template0|template1|ppg_test_template)$/.test(k) || k === `database|${o.inside}`)), readRegister(o.register).open, Date.now());
    const problems = [...t.found.map((f) => f.text), ...hiddenProblems(now, o.data), ...ways];
    if (problems.length || t.pending) throw new Error(`no baseline from this state: ${problems.join('; ') || 'a test database is being made'}`);
    const body = JSON.stringify({ created: new Date().toISOString(), reason, lines: Object.fromEntries([...now].sort(([a], [b]) => (a < b ? -1 : 1))) }, null, 1);
    writeFileSync(at(`baseline-${sha256(body)}.json`), body, { flag: 'wx' });
    return sha256(body);
  }
  /** The same from another program. A watcher that already runs makes it, with its own connections: a second one of ppg_watch would be a finding. */
  async function baseline(reason: string) {
    if (running) return propose(reason);
    if (reason.length > 90 || reason.includes('\n')) throw new Error('the reason has to be one line of at most 90 characters');
    const said = await new Promise<string | null>((done) => {
      let text = '';
      const s = connect(pipeOf(o.folder)).setEncoding('utf8').setTimeout(60_000, () => s.destroy());
      s.on('connect', () => s.write(`baseline ${reason}\n`)).on('data', (d) => { text += d; })
        .on('error', (e: NodeJS.ErrnoException) => { if (e.code === 'ENOENT') done(null); }).on('close', () => done(text));
    });
    if (said === null) try { return await propose(reason); } finally { await hangUp(); } // none runs
    const { sha, problem }: { sha?: string; problem?: string } = JSON.parse(said || '{}');
    if (!sha) throw new Error(problem ?? 'the running watcher gave no answer');
    return sha;
  }

  /** The full look: the whole server against the approved baseline. */
  async function check() {
    const passing: string[] = [];
    const notes: string[] = [];
    const recordText = text('record.jsonl') ?? '';
    const broken = recordProblem(recordText, head);
    const approved = text('baseline.approved')?.trim() ?? '';
    const body = /^[0-9a-f]{64}$/.test(approved) ? text(`baseline-${approved}.json`) : null;
    if (approved !== current) {
      // A newly approved baseline settles the old findings. After a restart of the watcher, the same one doesn't.
      for (const x of [latched, maintenance, judged, moved, ending]) x.clear();
      judging = undefined;
      base = null;
      [lookedAt, cantLook] = ['', []]; // clear again only after a full look at the new baseline
      try {
        const line = JSON.parse(recordText.split('\n').filter(Boolean).at(-1) ?? '{}');
        if (line.baseline === approved) {
          for (const f of line.findings) if (!f.startsWith('watcher|')) latched.add(f);
          for (const f of line.maintenance ?? []) maintenance.add(f);
        }
      } catch { /* recordProblem reports the damaged line */ }
      made.clear();
      clock = [Date.now(), performance.now()];
      knockedAt = -Infinity;
      eye.settled();
      current = approved;
    }
    if (broken) latched.add(broken);
    if (lostState) latched.add(lostState);
    lostState = '';
    const drift = clockProblem(Date.now() - clock[0], performance.now() - clock[1]);
    if (drift) latched.add(drift);
    const begun = [new Date().toISOString(), performance.now()] as const; // it counts from its beginning: what is written while it reads can escape it
    try {
      await eye.open;
      const bytes = readFileSync(o.log);
      const p = logProblem(log, bytes);
      if (p) latched.add(p);
      log = { size: bytes.length, sha: sha256(bytes) };
      if (body === null || sha256(body) !== approved) throw new Error('there is no approved baseline, or it was changed');
      base ??= new Map(Object.entries(JSON.parse(body).lines)) as Lines;

      let now = await look();
      let t = testDatabases(now.lines, base, readRegister(o.register).open, Date.now());
      if (t.found.length) {
        // The list of databases and the register are read one after the other, so one look can catch a registered database
        // half-way. It counts if a second look says the same, or if nobody registered that database at all.
        const first = t.found;
        await sleep(300);
        now = await look();
        const r = readRegister(o.register);
        t = testDatabases(now.lines, base, r.open, Date.now());
        const known = new Set([...r.dropped, ...r.open.map((x) => x.oid)]);
        const both = [...first, ...t.found];
        t.found = both.filter((f, i) => both.findIndex((x) => x.text === f.text) === i
          && ((f.oid !== null && !known.has(f.oid)) || (first.some((x) => x.text === f.text) && both.slice(first.length).some((x) => x.text === f.text))));
      }
      for (const f of [...t.found.map((x) => x.text), ...compare(base, now.lines), ...hiddenProblems(now.lines, o.data), ...now.ways]) latched.add(f);
      if (t.pending) notes.push('a test database is being made');
      else {
        const r = readRegister(o.register);
        const known = new Set([...r.dropped, ...r.open.map((x) => x.oid), ...t.oids].map(String)); // those still there were judged above
        for (const f of made) if (!known.has(f)) latched.add(`folder|${f}: a database or tablespace folder was made or removed that nobody registered`);
        made.clear();
      }
      notes.push(`${t.names.size} registered test databases; the inside of those, of template0 and of ppg_test_template isn't read`);
      // At every new baseline, changed file and lost connection, and once an hour. Each attempt stands in the server's log.
      if (o.closedDoor && (doorServer.length || performance.now() - knockedAt > 3_600_000)) {
        knockedAt = performance.now();
        doorServer = await knock();
      }
      judging = now.prints;
      [lookedAt, compared] = begun;
    } catch (e) {
      passing.push(`watcher|can't check: ${(e as Error).message}`);
    }
    cantLook = passing;
    return { ...await lookNow(), notes };
  }
  /** Looks until the returned function is called: a complete comparison every everyMs, a quick look every glanceMs. */
  function run(everyMs: number, glanceMs: number, show: (r: ReturnType<typeof publish>) => void) {
    running = true;
    answering.listen(pipeOf(o.folder));
    const loops = [[check, everyMs], [glance, glanceMs]].map(async ([f, ms]) => { while (running) { show(await (f as typeof glance)()); await sleep(ms as number); } });
    return async () => { running = false; answering.close(); for (const s of lines.keys()) s.destroy(); await Promise.all(loops); };
  }
  async function close() {
    eye.close();
    await hangUp();
  }
  return { baseline, check, glance, run, close, helper: eye.pid };
}

// ---------------------------------------------------------------- command line
if (import.meta.main) {
  const args = process.argv.slice(2);
  const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const root = flag('--throwaway');
  if (!root || !L.isInside(root, L.TIERC_ROOT)) {
    console.error('STOPPED: the watcher is approved for no instance. It runs only with --throwaway <a folder in PPG_TierC>.');
    process.exit(1);
  }
  const w = startWatcher({ port: 55433, password: readFileSync(join(root, 'secrets', 'watch.pw'), 'utf8').trim(), data: join(root, 'data'),
    log: join(root, 'log', 'server.log'), register: join(root, 'test-runs'), folder: join(root, 'watch'), service: join(root, 'service', 'service.jsonl'), app: L.APP,
    program: join(L.DEV_HOME, 'pgsql'), approver: existsSync(join(root, 'watch', 'approver.pub')) ? readFileSync(join(root, 'watch', 'approver.pub'), 'utf8') : undefined,
    inside: flag('--inside'), closedDoor: args.includes('--closed-door'), guarded: args.includes('--guarded') || args.includes('--inside') });
  let last = '';
  const show = (r: { clear: boolean; findings: string[]; maintenance: string[]; unjudged: string[]; saves: string[] }) => {
    const text = [r.clear ? 'CLEAR' : `NOT CLEAR: ${r.findings.length} findings`, ...r.findings, ...r.maintenance, ...r.unjudged, ...r.saves].join('\n  ');
    if (text !== last) console.log(`${new Date().toISOString()} ${text}`);
    last = text;
  };
  if (args[0] === 'baseline') {
    console.log(`Proposed baseline ${await w.baseline(flag('--reason') ?? 'no reason given')}. It counts when this SHA-256 stands in baseline.approved.`);
  } else if (args[0] === 'check') {
    const r = await w.check();
    show(r);
    process.exitCode = r.clear ? 0 : 1;
  } else if (args[0] === 'watch') {
    const stop = w.run(Math.max(1, Number(flag('--every') ?? 5)) * 1000, 250, show);
    await new Promise((r) => process.on('SIGINT', r));
    await stop();
  } else console.error('Use one of: baseline, check, watch.');
  await w.close();
}
