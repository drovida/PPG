import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { RWANDA, startTestServer, testDatabase } from '../helpers.ts';
import type { TestServer } from '../helpers.ts';

// What PPG answers when PostgreSQL is busy or a connection breaks: never "done" when it may not be saved.
describe('PostgreSQL is busy or breaks', () => {
  let t: TestServer;
  let alice: string;
  let A: string;
  const errors: string[] = [];
  const original = console.error;
  const add = (name: string, code: string) => t.api('POST', `/api/organizations/${A}/units`, { token: alice, body: { name, code } });
  const codes = () => t.db.prepare('SELECT code FROM units ORDER BY code').all().map((r) => r.code);

  before(async () => {
    t = await startTestServer();
    const admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    A = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Partner A (synthetic)', adminEmail: 'alice@example.test', ...RWANDA } })).json.organization.id;
    console.error = (...args) => errors.push(args.join(' '));
  });
  after(async () => {
    console.error = original;
    await t?.close();
  });

  it('answers "busy" when a table stays locked or no connection becomes free, saves nothing, and then works again', async () => {
    const other = testDatabase();
    try {
      other.exec('BEGIN');
      other.exec('LOCK TABLE ppg.units IN EXCLUSIVE MODE');
      // Four requests use all connections (the fifth of ppg_app is for PPG's own look) and wait for the lock. The others get none.
      const answers = await Promise.all(['RW9401', 'RW9402', 'RW9403', 'RW9404', 'RW9405', 'RW9406'].map((code) => add(`FCP ${code}`, code)));
      assert.deepEqual(answers.map((r) => [r.status, r.json.error.code]), Array(6).fill([503, 'busy']));
    } finally {
      other.exec('ROLLBACK');
      other.close();
    }
    assert.deepEqual(codes(), []);
    assert.equal((await add('FCP after', 'RW9407')).status, 201);
  });

  it('never says "added" when the connection breaks while saving, and logs that it is not certain', async () => {
    errors.length = 0;
    t.db.exec(`CREATE FUNCTION public.test_cut() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN PERFORM pg_terminate_backend(pg_backend_pid()); PERFORM pg_sleep(1); RETURN NULL; END $$;
               CREATE CONSTRAINT TRIGGER test_cut AFTER INSERT ON units DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.test_cut();`);
    const r = await add('FCP cut', 'RW9408');
    assert.deepEqual([r.status, r.json.error.code], [500, 'internal_error']);
    assert.match(errors.join('\n'), /It is not known whether it was saved/);
    t.db.exec('DROP TRIGGER test_cut ON units; DROP FUNCTION public.test_cut();');
    assert.deepEqual(codes(), ['RW9407']);
    assert.equal((await add('FCP after the cut', 'RW9409')).status, 201); // a new connection, without a restart
  });
});
