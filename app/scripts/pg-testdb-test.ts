// Test 7c again, and the runs K4 and K5: do PPG's own test databases set off a false alarm, and is every other database still found?
// With PPG itself, the real watcher and the guard. Synthetic data only.
//
//   node scripts/pg-watch-test.ts --throwaway <new folder in PPG_TierC> --ppg --only K
//
// The recorded test 7c of 19 December 2026 (two tries, two false alarms) measured counters of PostgreSQL, a mitigation that the Product
// Owner refused. It stays a FAIL. This asks the same question of the watcher, with the same step: L.createTestDb from template0, twice.
// New is only the line in the register of test databases, which is how the watcher knows that a database is an approved one.
//
// A test database is made by a superuser, and a superuser's connection always stops PPG (Decision 1). So PPG has its orderly end first, and
// the work is done in a signed maintenance window. What happens when PPG still serves is K6.
import { setTimeout as sleep } from 'node:timers/promises';
import type pg from 'pg';
import * as L from './pg-lifecycle.ts';
import type { Tools } from './pg-optionb-test.ts';
import type { Service } from './pg-stop-test.ts';

const EXTRA = 'ppg_extra'; // nobody registers it

export async function testDatabases(t: Tools, s: Service) {
  const { result } = t.x;
  const RUNS: string = t.x.runs;
  t.x.mark();
  let c!: pg.Client; // a superuser with the badge of the open window
  const profile: L.Profile = async () => L.tierCProblem(await L.facts(c), { dataDir: t.x.dataDir, serverStartedAfter: t.x.startedAfter() });
  const make = () => L.provisionTestDb(c, profile, RUNS, 'template0');
  const drop = (r: L.RunRecord) => L.dropRegistered(RUNS, r, () => L.disposableChange(c, profile, 'drop', r.database));
  const extra = (change: 'create_empty' | 'drop') => L.disposableChange(c, profile, change, EXTRA);
  /** Waits for a complete comparison that began after this moment. */
  async function compared() {
    const from = Date.now();
    if (await t.until(() => Date.parse(t.status().at) > from, 30_000) === null) throw new Error(`no complete comparison: ${t.now().findings.join('; ')}`);
  }
  let from = 0;
  const begin = () => { from = t.recordLines().length; };
  /** Everything the watcher found since begin(), also what is gone again. The announced maintenance isn't a finding. */
  const found = (): string[] => [...new Set<string>([...t.recordLines().slice(from), t.now()].flatMap((l: { findings: string[] }) => l.findings))];
  async function open() {
    t.openWindow();
    c = await t.superuser('postgres', { application_name: t.badge });
  }
  const close = async () => { await c.end(); t.closeWindow(); };
  /** A new approved state while the window is open. */
  async function rebase(why: string) {
    const sha = await t.propose(why);
    if (await t.until(() => t.status().baseline === sha && t.status().at && t.status().findings === 0, 40_000) === null) throw new Error(`findings right after a new baseline: ${t.now().findings.join('; ')}`);
    begin();
  }
  const list = (x: string[]) => x.join('; ') || 'no finding';

  // ---------------------------------------------------------------- 7c and K4: registered test databases, twice each
  let p = await s.fresh('K');
  const before = await s.save(p, 'before');
  begin();
  await s.end(p);
  await open();
  const kept: L.RunRecord[] = [];
  const alarms: string[] = [];
  for (let i = 0; i < 2; i++) { kept.push(await make()); await compared(); alarms.push(...found()); }
  result('7C.again_with_the_watcher', before && alarms.length === 0, `PPG had its orderly end. A test database is made from template0 exactly as in the recorded test 7c, and the watcher compares everything; twice. False alarms: ${alarms.length ? list(alarms) : '0 of 2'}. The recorded test 7c (counters of PostgreSQL, 2 of 2 false alarms) stays a FAIL`);
  const steps: string[] = [];
  for (let i = 0; i < 2; i++) {
    const r = await make();
    await compared();
    steps.push(`made: ${list(found())}`);
    await drop(r);
    await compared();
    steps.push(`dropped: ${list(found())}`);
  }
  result('K4.registered', found().length === 0, `a registered test database is made, one complete comparison, dropped, one more; twice: ${steps.join(' / ')}`);
  await close();
  const alone = await s.refused();
  p = await s.fresh('K4', false);
  let saves = 0;
  let good = true;
  for (const end = Date.now() + 12_000; Date.now() < end; await sleep(100)) if (await s.save(p, 'K4')) saves++; else good = false;
  result('K4.ppg_afterwards', alone.served === 0 && good && p.code === null, `after the maintenance PPG doesn't start by itself (${alone.why}). With a made-up first start it serves beside the two registered test databases: ${saves} saves in 12 s, none refused: ${good}, and it goes on: ${p.code === null}`);

  // ---------------------------------------------------------------- K5: a database that nobody registered
  await s.end(p);
  await open();
  const rounds: { kind: string; ms: number | null; stays: boolean; what: string }[] = [];
  for (const kind of ['made, and dropped after it was found', 'made and dropped at once']) for (let i = 0; i < 2; i++) {
    await rebase(`K5 ${rounds.length}`);
    const at = performance.now();
    await extra('create_empty');
    if (kind.endsWith('once')) await extra('drop');
    const hit = () => found().find((f) => /^(database\|ppg_extra|folder\|\d+: a database)/.test(f));
    await t.until(hit, 15_000);
    const ms = hit() ? Math.round(performance.now() - at) : null;
    if (!kind.endsWith('once')) await extra('drop');
    await compared();
    rounds.push({ kind, ms, stays: t.now().findings.some((f: string) => f === hit()), what: hit() ?? 'NOT FOUND' });
  }
  await close();
  const after = await s.refused();
  result('K5.unregistered', rounds.every((r) => r.ms !== null && r.ms <= 15_000 && r.stays) && after.served === 0, `a database that nobody registered. ${rounds.map((r) => `${r.kind}: found after ${r.ms} ms, and it stays found after the database is gone: ${r.stays}`).join(' / ')}. Allowed are 15000 ms. Named: ${rounds[0].what} / ${rounds[3].what}. PPG then starts: ${after.served ? 'YES' : `no (${after.why})`}`);

  // ---------------------------------------------------------------- DP-10 (b): a real change at the same moment
  await open();
  const inside: pg.Client = await t.superuser(s.inside, { application_name: t.badge });
  const changes: [string, string, string, RegExp][] = [
    ['a right on a table', 'GRANT SELECT (email) ON ppg_identity.users TO ppg_app', 'REVOKE SELECT (email) ON ppg_identity.users FROM ppg_app', /ppg_identity\.users|pg_attribute|structure/],
    ['the right to ignore row security', 'ALTER ROLE ppg_app BYPASSRLS', 'ALTER ROLE ppg_app NOBYPASSRLS', /^role\|ppg_app|written again/],
    ['membership of the owner', 'GRANT ppg_owner TO ppg_app', 'REVOKE ppg_owner FROM ppg_app', /ppg_owner/],
    ['a setting of every test database at once', "ALTER ROLE ALL SET row_security = 'off'", 'ALTER ROLE ALL RESET row_security', /every account/],
  ];
  const seen: string[] = [];
  let all = true;
  for (const [what, change, undo, expect] of changes) {
    await rebase(what);
    const [r] = await Promise.all([make(), inside.query(change)]);
    await compared();
    const [hits, others] = [found().filter((f) => expect.test(f)), found().filter((f) => !expect.test(f))];
    all &&= hits.length > 0 && !found().some((f) => f.includes(r.database) || f.startsWith('folder|'));
    seen.push(`${what}: ${hits[0]?.slice(0, 160) ?? 'NOT FOUND'}${others.length ? ` (also: ${list(others).slice(0, 200)})` : ''}`);
    await inside.query(undo);
    await drop(r);
  }
  await inside.end();
  await rebase('K end');
  for (const r of kept) await drop(r);
  await compared();
  result('DP10.b_a_real_change_at_the_same_time', all && found().length === 0, `a registered test database is made, and at the same moment a superuser gives ppg_app what it may not have. ${seen.join(' / ')}. The test database itself is never named`);
  await close();

  // ---------------------------------------------------------------- K6, DP-10 (a): a test database while PPG serves
  p = await s.fresh('K6');
  begin();
  c = await t.superuser('postgres');
  const r = await make();
  await t.until(() => p.code === 3, 4000);
  await compared();
  const names = found();
  const reason = t.service().last?.reasons?.[0];
  const left = await s.stoppedProblem();
  await drop(r);
  await c.end();
  result('K6.while_ppg_serves', p.code === 3 && !left && names.length > 0 && names.every((f) => /a superuser connection/.test(f)), `a superuser makes a registered test database while PPG serves. PPG stops, as Decision 1 wants: ${reason}. The watcher names only the superuser's connections, never the database: ${list(names)}. So point (a) of DP-10 (PPG goes on) can't hold beside Decision 1, with or without DP-10`);
}
