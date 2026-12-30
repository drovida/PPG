import assert from 'node:assert/strict';
import { connect, createServer } from 'node:net';
import type { AddressInfo, Socket } from 'node:net';
import { testDatabase } from '../helpers.ts';

// A small relay between PPG and PostgreSQL that can break a connection at an exact moment. Only for tests.

/** The end of the text keeps "READ COMMITTED" apart from it. */
export const COMMIT = 'COMMIT\0';
/**
 * What to do when PPG sends a text for the first time from now on, for example COMMIT:
 * "unsent" breaks the connection before the text reaches PostgreSQL; "unanswered" lets it arrive and drops the answer;
 * "hold" keeps the text back, and "hold answer" the answer, until the test ends PPG. `then: 'down'` also refuses every connection after it.
 */
export type Rule = { at: string; how: 'pass' | 'unsent' | 'unanswered' | 'hold' | 'hold answer'; then?: 'down' };

export async function startRelay(target: number) {
  const open = new Set<Socket>();
  let rules: Rule[] = [];
  let down = false;
  let reached = () => {};
  const server = createServer((client) => {
    if (down) return client.destroy();
    const database = connect(target, '127.0.0.1');
    let waiting: Rule | null = null; // its text was sent, and the answer is still to come
    let held = false;
    const end = () => {
      client.destroy();
      database.destroy();
    };
    const finish = (rule: Rule) => {
      if (rule.then === 'down') setDown(true);
      if (rule.how.startsWith('hold')) held = true;
      else end();
      reached();
    };
    for (const s of [client, database]) {
      open.add(s);
      s.on('error', end).on('close', () => {
        open.delete(s);
        end();
      });
    }
    client.on('data', (data) => {
      if (held) return;
      const [rule] = rules;
      if (rule && data.includes(rule.at)) {
        rules = rules.slice(1);
        if (rule.how === 'unsent' || rule.how === 'hold') return finish(rule);
        if (rule.how !== 'pass') waiting = rule;
      }
      database.write(data);
    });
    database.on('data', (data) => {
      if (held) return;
      if (waiting) return finish(waiting);
      client.write(data);
    });
  });
  function setDown(value: boolean) {
    down = value;
    if (down) for (const s of open) s.destroy();
  }
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    port: (server.address() as AddressInfo).port,
    /** Takes the rules one after another. The answer comes when the last of them (that is not "pass") was carried out. */
    expect(...wanted: Rule[]): Promise<void> {
      rules = wanted;
      let left = wanted.filter((r) => r.how !== 'pass').length;
      return new Promise((resolve) => {
        reached = () => {
          if (--left <= 0) resolve();
        };
        if (!left) resolve();
      });
    },
    /** Every connection is cut and every new one refused, as when PostgreSQL has stopped. */
    down: () => setDown(true),
    up: () => {
      rules = [];
      down = false;
    },
    async close(): Promise<void> {
      for (const s of open) s.destroy();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
export type Relay = Awaited<ReturnType<typeof startRelay>>;

/** Another program holds a lock (`lock` takes it), the request has to wait for it, and `meanwhile` happens. Then the request goes on. */
export async function during<T>(lock: string, request: () => Promise<T>, meanwhile: () => unknown): Promise<T> {
  const [other, watch] = [testDatabase(), testDatabase()];
  try {
    other.exec('BEGIN');
    other.exec(lock);
    const answer = request();
    const end = Date.now() + 4_000;
    while (!watch.prepare("SELECT 1 AS x FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'").get()) {
      assert.ok(Date.now() < end, 'the request never had to wait');
      await new Promise((done) => setTimeout(done, 20));
    }
    await meanwhile();
    other.exec('ROLLBACK');
    return await answer;
  } finally {
    other.close();
    watch.close();
  }
}
