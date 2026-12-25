import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type pg from 'pg';
import { appDir } from '../src/config.ts';
import { createPool, withAnonymous, withTenant } from '../src/pg.ts';

// The parts of the connection layer that can be checked without a database (ADR-001 §10). T20 itself needs PostgreSQL 18:
// scripts/pg-pool-test.ts.
const BEGIN = 'BEGIN ISOLATION LEVEL READ COMMITTED';
const ctx = { token: 'made-up-token', organizationId: 'org', unitId: 'unit' };

/** A connection that records what it is sent. A statement listed in failing is refused; the COMMIT after it becomes a ROLLBACK. */
function fake(...failing: string[]) {
  const sent: { text: string; values: unknown[]; queryMode: string }[] = [];
  const released: unknown[] = [];
  let failed = false;
  const client = Object.assign(new EventEmitter(), {
    query: async (q: (typeof sent)[number]) => {
      sent.push(q);
      if (failing.includes(q.text)) {
        failed = true;
        throw new Error(`refused: ${q.text}`);
      }
      return { command: q.text === 'COMMIT' && failed ? 'ROLLBACK' : q.text.split(' ')[0], rows: [] };
    },
    release: (destroy: unknown) => { released.push(destroy); },
  });
  return { pool: { connect: async () => client } as unknown as pg.Pool, client, sent, released, texts: () => sent.map((q) => q.text) };
}

describe('PostgreSQL connection layer', () => {
  it('is the only file in src that uses the PostgreSQL driver', () => {
    const driver = /\b(?:from|import|require)\s*\(?\s*['"`]pg(?:[-/][^'"`]*)?['"`]/;
    const files = readdirSync(join(appDir, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
    assert.deepEqual(files.filter((f) => driver.test(readFileSync(join(appDir, 'src', f), 'utf8'))), ['pg.ts']);
  });

  it('always connects as ppg_app, on this machine, with at most 5 connections', async () => {
    const good = { port: 55433, database: 'ppg', password: 'made-up' };
    const pool = createPool({ ...good, user: 'postgres', host: 'example.test', max: 50 } as typeof good);
    const { user, host, max } = pool.options;
    assert.deepEqual({ user, host, max }, { user: 'ppg_app', host: '127.0.0.1', max: 5 });
    await pool.end();
    for (const missing of [{ port: 0 }, { database: '' }, { password: '' }]) {
      assert.throws(() => createPool({ ...good, ...missing }), /all required/);
    }
  });

  it('sets the context first, commits, clears the connection and hands it back', async () => {
    const f = fake();
    assert.equal(await withTenant(f.pool, ctx, async (db) => { await db.query('SELECT $1', [7]); return 'value'; }), 'value');
    const [begin, context, ...rest] = f.texts();
    assert.equal(begin, BEGIN);
    assert.equal(context.match(/set_config\('ppg\.\w+', \$\d, true\)/g)?.length, 3, 'three settings, each for this transaction only');
    assert.deepEqual(rest, ['SELECT $1', 'COMMIT', 'RESET ALL']);
    assert.deepEqual(f.sent[1].values, ['made-up-token', 'org', 'unit']);
    assert.ok(f.sent.every((q) => q.queryMode === 'extended'), 'one statement per call');
    assert.deepEqual(f.released, [false]);
    assert.equal(f.client.listenerCount('error'), 0);
  });

  it('sends empty settings for whatever the request does not name', async () => {
    const f = fake();
    await withTenant(f.pool, { token: 'made-up-token' }, async () => {});
    await withAnonymous(f.pool, async () => {});
    assert.deepEqual(f.sent.filter((q) => q.values.length === 3).map((q) => q.values), [['made-up-token', '', ''], ['', '', '']]);
  });

  it('undoes the work when the application fails, and keeps the healthy connection', async () => {
    const f = fake();
    await assert.rejects(withTenant(f.pool, ctx, async () => { throw new Error('application'); }), /^Error: application$/);
    assert.deepEqual(f.texts().slice(2), ['ROLLBACK', 'RESET ALL']);
    assert.deepEqual(f.released, [false]);
  });

  it('never reuses a connection after an error, wherever it happens', async () => {
    for (const failing of [BEGIN, 'work', 'COMMIT']) {
      const f = fake(failing);
      await assert.rejects(withTenant(f.pool, ctx, (db) => db.query('work')), new RegExp(`refused: ${failing}`));
      assert.deepEqual(f.released, [true], failing);
      assert.ok(!f.texts().includes('RESET ALL'), failing);
    }
    const reset = fake('RESET ALL'); // the work is already saved, so the caller gets its answer
    assert.equal(await withTenant(reset.pool, ctx, async () => 'saved'), 'saved');
    assert.deepEqual(reset.released, [true]);
    const lost = fake('next'); // the connection breaks between two statements: the caller learns why
    await assert.rejects(withTenant(lost.pool, ctx, async (db) => {
      lost.client.emit('error', new Error('timed out'));
      await db.query('next');
    }), /^Error: timed out$/);
    assert.deepEqual(lost.released, [true]);
  });

  it('reports a failure that the work hid, instead of a false success', async () => {
    const f = fake('work');
    await assert.rejects(withTenant(f.pool, ctx, async (db) => { await db.query('work').catch(() => {}); }), /nothing was saved/);
    assert.deepEqual(f.released, [true]);
  });

  it('refuses a statement after the transaction has ended', async () => {
    const f = fake();
    let late: () => Promise<unknown> = async () => {};
    await withTenant(f.pool, ctx, async (db) => { late = () => db.query('late'); });
    await assert.rejects(late(), /has ended/);
    assert.ok(!f.texts().includes('late'));
  });
});
