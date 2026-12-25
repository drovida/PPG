// T20 (ADR-001 §10, §14.2) on a throwaway instance: src/pg.ts, the connection layer. After COMMIT or ROLLBACK the request's
// settings are empty, a session SET is cleared, and a reused connection is READ COMMITTED again; a connection with an error is
// never reused; users who share the pool never see each other's FCPs; no token reaches an error or the server's log.
//
//   node scripts/pg-pool-test.ts --throwaway <folder>
//
// The instance must be a throwaway with every migration in db/migrations applied and no rows in it. It refuses the development
// instance. ppg_app gets a password for the run and loses it at the end. Synthetic data only. The committed test rows are
// deleted at the end; for their audit rows the append-only trigger is switched off inside that one transaction.
import { spawnSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { inspect } from 'node:util';
import * as L from './pg-lifecycle.ts';
import { createPool, withAnonymous, withTenant, type Db } from '../src/pg.ts';

const args = process.argv.slice(2);
const folder = args.includes('--throwaway') ? args[args.indexOf('--throwaway') + 1] : undefined;
if (!folder) stop('Give the throwaway folder with --throwaway <folder>.');
const ROOT = resolve(folder);
const PORT = 55433;

function stop(message: string): never {
  console.error(`STOPPED: ${message}`);
  process.exit(1);
}
let failures = 0;
function result(id: string, ok: boolean, detail: string) {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}|${id}|${detail}`);
}
// As pg-dev.ts: the SCRAM-SHA-256 hash PostgreSQL stores, so the password itself never reaches the server.
function scramVerifier(password: string) {
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  const storedKey = createHash('sha256').update(createHmac('sha256', salted).update('Client Key').digest()).digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();
  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

const c = await L.connect(PORT, L.passwordIn(join(ROOT, 'secrets')), 'ppg');
const one = async (sql: string, params: unknown[] = []) => Object.values((await c.query(sql, params)).rows[0] ?? {})[0];
const ROWS = `SELECT (SELECT count(*) FROM ppg_identity.users) + (SELECT count(*) FROM ppg_identity.sessions) + (SELECT count(*) FROM ppg_identity.memberships)
  + (SELECT count(*) FROM ppg_identity.unit_memberships) + (SELECT count(*) FROM ppg.organizations) + (SELECT count(*) FROM ppg.units)
  + (SELECT count(*) FROM ppg_audit.audit_events)`;

// ---------------------------------------------------------------- refuse anything but the right throwaway instance
if (await one("SELECT current_setting('ppg.disposable_instance', true) = 'on' AND current_setting('port') <> '55432'") !== true) {
  stop('This is not a throwaway instance.');
}
const applied = await one("SELECT to_regclass('ppg_meta.schema_migrations') IS NOT NULL")
  ? (await c.query('SELECT name, sha256 FROM ppg_meta.schema_migrations ORDER BY name')).rows.map((m) => `${m.sha256}  ${m.name}`).join('\n') : '';
const files = readdirSync(L.MIGRATIONS).filter((f) => f.endsWith('.sql')).sort();
if (applied !== files.map((f) => `${L.sha256Of(join(L.MIGRATIONS, f))}  ${f}`).join('\n')) {
  stop('Apply every migration in db/migrations here first (pg-dev.ts window-open, migrate, window-close).');
}
if (Number(await one(ROWS)) !== 0) stop('This instance already holds rows, and this test deletes all rows at its end; use a new throwaway instance.');

const KEYS = ['pa', 'adminA', 'alice', 'bob'];
const T = Object.fromEntries(KEYS.map((k) => [k, randomBytes(32).toString('hex')]));
const U: Record<string, string> = {};
const appPw = randomBytes(24).toString('base64url');
const errors: unknown[] = []; // every error this run caused, for the secrets check
const logged: string[] = []; // what the connection layer wrote to the console
const consoleError = console.error;
console.error = (...a: unknown[]) => { logged.push(a.map(String).join(' ')); };
const pool = createPool({ port: PORT, database: 'ppg', password: appPw });

const STATE = `SELECT pg_backend_pid() AS pid, coalesce(current_setting('ppg.session_token', true), '') AS token,
  coalesce(current_setting('ppg.org_id', true), '') AS org, coalesce(current_setting('ppg.unit_id', true), '') AS unit,
  current_setting('transaction_isolation') AS isolation, current_setting('default_transaction_isolation') AS default_isolation,
  current_setting('statement_timeout') AS statement_timeout`;
type State = Record<'token' | 'org' | 'unit' | 'isolation' | 'default_isolation' | 'statement_timeout', string> & { pid: number };
const state = async (db: Db): Promise<State> => (await db.query(STATE)).rows[0];
/** The state of the connection the pool gives next, read without the connection layer, so nothing hides what is left on it. */
async function next(): Promise<State> {
  const cl = await pool.connect();
  try { return (await cl.query(STATE)).rows[0]; } finally { cl.release(); }
}
const clean = (s: State) => s.token === '' && s.org === '' && s.unit === ''
  && s.isolation === 'read committed' && s.default_isolation === 'read committed' && s.statement_timeout === '5s';
const show = (s: State) => `token ${s.token ? 'SET' : 'empty'}, Organization ${s.org ? 'SET' : 'empty'}, FCP ${s.unit ? 'SET' : 'empty'}, `
  + `${s.isolation} (default ${s.default_isolation}), statement_timeout ${s.statement_timeout}`;
const codes = async (db: Db) => (await db.query('SELECT code FROM ppg.units ORDER BY code')).rows.map((r) => r.code).join();
async function errorOf(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
    return 'none';
  } catch (e) {
    errors.push(e);
    return (e as { code?: string }).code ?? (e as Error).message;
  }
}
async function gone(pid: number) {
  for (let i = 0; i < 40; i++) {
    if (await one('SELECT count(*)::int FROM pg_stat_activity WHERE pid = $1', [pid]) === 0) return true;
    await sleep(50);
  }
  return false;
}

try {
  // ---------------------------------------------------------------- committed synthetic fixture
  await c.query('BEGIN');
  for (const k of KEYS) {
    U[k] = String(await one(`INSERT INTO ppg_identity.users (email, display_name, password_hash, is_platform_admin)
      VALUES ($1, $2, 'not-a-hash', $3) RETURNING id`, [`t20-${k.toLowerCase()}@example.test`, `T20 test ${k}`, k === 'pa']));
    await c.query("INSERT INTO ppg_identity.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')",
      [createHash('sha256').update(T[k], 'utf8').digest('hex'), U[k]]);
  }
  const org = async (name: string) => String(await one(`INSERT INTO ppg.organizations (name, name_key, country, created_by)
    VALUES ($1, lower($1), 'RW', $2) RETURNING id`, [name, U.pa]));
  const orgA = await org('T20 Synthetic Org A'), orgB = await org('T20 Synthetic Org B');
  for (const [k, o, role] of [['adminA', orgA, 'org_admin'], ['alice', orgA, 'member'], ['bob', orgB, 'org_admin']]) {
    await c.query('INSERT INTO ppg_identity.memberships (user_id, organization_id, role, created_by) VALUES ($1, $2, $3, $4)', [U[k], o, role, U.pa]);
  }
  await c.query('COMMIT');
  await c.query("SET log_statement = 'none'");
  await c.query(`ALTER ROLE ppg_app PASSWORD '${scramVerifier(appPw)}'`);
  await c.query('RESET log_statement');

  const ALICE = { token: T.alice, organizationId: orgA }, ADMIN = { token: T.adminA, organizationId: orgA }, BOB = { token: T.bob, organizationId: orgB };
  const add = (db: Db, o: string, name: string, code: string) =>
    db.query('INSERT INTO ppg.units (organization_id, name, code) VALUES ($1, $2, $3)', [o, name, code]);

  // ---------------------------------------------------------------- the role, and saving and undoing work
  const role = await withAnonymous(pool, async (db) => (await db.query(`SELECT current_user AS name, rolsuper OR rolbypassrls AS bypass,
    current_setting('statement_timeout') || ', ' || current_setting('idle_in_transaction_session_timeout') || ', ' || current_setting('transaction_timeout') AS timeouts
    FROM pg_roles WHERE rolname = current_user`)).rows[0]);
  result('T20.role', role.name === 'ppg_app' && role.bypass === false && role.timeouts === '5s, 10s, 15s',
    `connected as ${role.name}, bypasses row-level security: ${role.bypass}; timeouts ${role.timeouts} (D-103)`);
  await withTenant(pool, ADMIN, async (db) => { await add(db, orgA, 'T20 FCP A1', 'RW9501'); await add(db, orgA, 'T20 FCP A2', 'RW9502'); });
  await withTenant(pool, BOB, (db) => add(db, orgB, 'T20 FCP B1', 'RW9601'));
  const undone = await errorOf(() => withTenant(pool, ADMIN, async (db) => { await add(db, orgA, 'T20 FCP A3', 'RW9503'); throw new Error('application error'); }));
  const saved = String(await one("SELECT string_agg(code, ',' ORDER BY code) FROM ppg.units"));
  result('T20.save_and_undo', undone === 'application error' && saved === 'RW9501,RW9502,RW9601',
    `committed FCPs ${saved}; the FCP added before an application error was undone`);
  const A1 = String(await one("SELECT id FROM ppg.units WHERE code = 'RW9501'"));

  // ---------------------------------------------------------------- T20: settings empty after COMMIT and after ROLLBACK
  const WITH_FCP = { ...ALICE, unitId: A1 };
  const isAlice = (s: State) => s.token === T.alice && s.org === orgA && s.unit === A1 && s.isolation === 'read committed';
  const during = await withTenant(pool, WITH_FCP, state);
  const committed = await next();
  result('T20.after_commit', isAlice(during) && committed.pid === during.pid && clean(committed),
    `during the request all three were set; after COMMIT, same connection ${committed.pid === during.pid}: ${show(committed)}`);
  let before = during;
  await errorOf(() => withTenant(pool, WITH_FCP, async (db) => { before = await state(db); throw new Error('application error'); }));
  const rolledBack = await next();
  result('T20.after_rollback', isAlice(before) && rolledBack.pid === before.pid && clean(rolledBack),
    `after ROLLBACK, same connection ${rolledBack.pid === before.pid}: ${show(rolledBack)}`);

  // ---------------------------------------------------------------- T20: a session SET is cleared; READ COMMITTED on reuse
  // The worst case: faulty code sets another user's token and new defaults for the whole session, not the transaction.
  const FAULTS: [string, unknown[]][] = [
    ["SELECT set_config('ppg.session_token', $1, false), set_config('ppg.org_id', $2, false), set_config('ppg.unit_id', $3, false)", [T.bob, orgB, A1]],
    ["SET statement_timeout = '1min'", []], ['SET SESSION CHARACTERISTICS AS TRANSACTION ISOLATION LEVEL SERIALIZABLE', []]];
  const faulty = await withTenant(pool, ALICE, async (db) => { for (const [sql, v] of FAULTS) await db.query(sql, v); return state(db); });
  const reset = await next();
  const nobody = await withAnonymous(pool, codes);
  result('T20.session_set_cleared', faulty.token === T.bob && faulty.statement_timeout === '1min' && reset.pid === faulty.pid && clean(reset) && nobody === '',
    `after session-wide SETs of Bob's token, a timeout and SERIALIZABLE, same connection ${reset.pid === faulty.pid}: ${show(reset)}; the next request sees ${nobody || 'no FCP'}`);

  // The same faults on a connection handed back without the layer do stay: so the test above can fail, and BEGIN is tested too.
  const raw = await pool.connect();
  for (const [sql, v] of FAULTS) await raw.query(sql, v);
  raw.release();
  const dirty = await next();
  const reused = await withTenant(pool, ALICE, async (db) => ({ s: await state(db), seen: await codes(db) }));
  const afterReuse = await next();
  result('T20.control', !clean(dirty) && dirty.token === T.bob && dirty.isolation === 'serializable', `without the layer the faults stay: ${show(dirty)}`);
  result('T20.isolation_on_reuse', reused.s.pid === dirty.pid && reused.s.isolation === 'read committed' && reused.seen === 'RW9501,RW9502' && clean(afterReuse),
    `on that same connection the layer's transaction is ${reused.s.isolation} and Alice sees her own FCPs (${reused.seen}); afterwards: ${show(afterReuse)}`);

  // ---------------------------------------------------------------- a connection with an error is never used again (A-4)
  const destroyed = async (id: string, want: string, work: (db: Db, pid: number) => Promise<unknown>) => {
    let pid = 0;
    const got = await errorOf(() => withTenant(pool, ALICE, async (db) => { pid = (await state(db)).pid; await work(db, pid); }));
    const ended = await gone(pid);
    const s = await next();
    result(`T20.destroyed.${id}`, got === want && ended && s.pid !== pid && clean(s),
      `error ${got}; that connection is ${ended ? 'closed' : 'STILL OPEN'}; the next request got ${s.pid !== pid ? 'another one' : 'THE SAME ONE'}`);
  };
  await destroyed('refused_statement', '42501', (db) => db.query('SELECT * FROM ppg_identity.users'));
  await destroyed('two_statements', '42601', (db) => db.query("SELECT 1; SET statement_timeout = '1min'"));
  await destroyed('statement_timeout', '57014', async (db) => { await db.query("SET LOCAL statement_timeout = '200ms'"); await db.query('SELECT pg_sleep(3)'); });
  await destroyed('idle_timeout', '25P03', async (db) => {
    await db.query("SET LOCAL idle_in_transaction_session_timeout = '200ms'");
    await sleep(600);
    await db.query('SELECT 1');
  });
  await destroyed('lost_connection', '57P01', async (db, pid) => { await one('SELECT pg_terminate_backend($1)', [pid]); await sleep(200); await db.query('SELECT 1'); });
  await destroyed('hidden_failure', 'PostgreSQL: nothing was saved, because a statement failed',
    (db) => errorOf(() => db.query('SELECT * FROM ppg_identity.users')));
  const idle = await next();
  await one('SELECT pg_terminate_backend($1)', [idle.pid]);
  await sleep(200);
  const seenAfter = await withTenant(pool, ALICE, codes);
  result('T20.destroyed.idle_connection', seenAfter === 'RW9501,RW9502' && logged.length === 1 && logged[0].includes('57P01'),
    `an idle connection was lost; PPG logged "${logged[0]}" and the next request worked`);

  // ---------------------------------------------------------------- users who share the pool stay apart
  const WANT = { alice: 'RW9501,RW9502', bob: 'RW9601', nobody: '' };
  const served = new Map<number, Set<string>>();
  const wrong: string[] = [];
  const REQUESTS = 600;
  await Promise.all(Array.from({ length: REQUESTS }, async (_, i) => {
    const who = (['alice', 'bob', 'nobody'] as const)[Math.floor(Math.random() * 3)];
    const work = async (db: Db) => {
      const first = await codes(db);
      await db.query('SELECT pg_sleep($1)', [Math.random() / 200]);
      const { pid } = await state(db);
      const seen = [first, await codes(db)];
      served.set(pid, (served.get(pid) ?? new Set()).add(who));
      if (seen.some((s) => s !== WANT[who])) wrong.push(`${who} saw ${seen.join(' then ')}`);
      if (i % 7 === 0) throw new Error('application error');
    };
    const e = await errorOf(() => who === 'nobody' ? withAnonymous(pool, work) : withTenant(pool, who === 'alice' ? ALICE : BOB, work));
    if (e !== (i % 7 === 0 ? 'application error' : 'none')) wrong.push(`${who}: ${e}`);
  }));
  result('T20.shared_pool', wrong.length === 0 && served.size <= 5 && [...served.values()].every((s) => s.size === 3),
    wrong.length ? `wrong: ${wrong.slice(0, 5).join('; ')}` : `${REQUESTS} requests at once on ${served.size} connections, each used by Alice, Bob and nobody: everyone saw only their own FCPs`);

  // ---------------------------------------------------------------- a wrong Organization ID or token gives nothing
  const BAD: [string, string, string | undefined][] = [
    ['no Organization', T.alice, undefined], ['not a UUID', T.alice, 'not-a-uuid'], ['SQL text', T.alice, `${orgA}' OR true --`],
    ['an unknown Organization', T.alice, randomUUID()], ["another user's Organization", T.alice, orgB],
    ['the platform administrator', T.pa, orgA], ['an unknown token', randomBytes(32).toString('hex'), orgA], ['no token', '', orgA]];
  const leaks: string[] = [];
  for (const [label, token, organizationId] of BAD) {
    const seen = await withTenant(pool, { token, organizationId }, codes);
    if (seen !== '') leaks.push(`${label}: ${seen}`);
  }
  result('T20.bad_context', leaks.length === 0, leaks.length ? leaks.join('; ') : `no FCP for: ${BAD.map(([l]) => l).join(', ')}`);

  // ---------------------------------------------------------------- after the end, and secrets
  let late: Db | undefined;
  await withTenant(pool, ALICE, async (db) => { late = db; });
  const lateError = await errorOf(() => late!.query('SELECT 1'));
  result('T20.after_the_end', lateError === 'PostgreSQL: this transaction has ended', `a statement after the end: ${lateError}`);

  await errorOf(() => withTenant(pool, { token: `${T.alice}\0`, organizationId: orgA }, codes)); // PostgreSQL refuses the token itself
  const secrets = [...Object.values(T), appPw];
  const everything = [...errors.map((e) => `${inspect(e, { depth: 8, showHidden: true })}${(e as Error).stack}`), ...logged,
    readFileSync(join(ROOT, 'log', 'server.log'), 'utf8')].join('\n');
  result('T20.no_secrets', !secrets.some((s) => everything.includes(s)) && everything.includes('ppg_app@ppg'),
    `no token and no password in ${errors.length} errors, the console or the server's log`);
} finally {
  console.error = consoleError;
  await pool.end();
  await c.query('ROLLBACK').catch(() => {});
  await c.query('ALTER ROLE ppg_app PASSWORD NULL');
  await c.query('BEGIN');
  await c.query('DELETE FROM ppg.units');
  await c.query('DELETE FROM ppg_identity.memberships');
  await c.query('DELETE FROM ppg_identity.sessions');
  await c.query('ALTER TABLE ppg_audit.audit_events DISABLE TRIGGER audit_events_append_only');
  await c.query('DELETE FROM ppg_audit.audit_events');
  await c.query('ALTER TABLE ppg_audit.audit_events ENABLE TRIGGER audit_events_append_only');
  await c.query('DELETE FROM ppg.organizations');
  await c.query('DELETE FROM ppg_identity.users');
  await c.query('COMMIT');
}

const left = Number(await one(ROWS));
result('T20.nothing_left', left === 0, `${left} rows left`);
const verify = spawnSync(process.execPath, [join(import.meta.dirname, 'pg-dev.ts'), 'verify', '--throwaway', ROOT], { encoding: 'utf8', windowsHide: true });
result('T20.verify_after', verify.status === 0, `${verify.stdout}${verify.stderr}`.split(/\r?\n/).filter((l) => l && !l.startsWith('PASS|')).join(' '));
await c.end();

console.log(failures ? `${failures} T20 checks failed.` : 'All T20 checks passed.');
process.exitCode = failures ? 1 : 0;
