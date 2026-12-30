import { isMainThread, MessageChannel, receiveMessageOnPort, Worker, workerData } from 'node:worker_threads';
import pg from 'pg';

// The PostgreSQL database of one group of tests, for preparing and reading rows. Only for tests:
// PPG itself never uses this. scripts/pg-groups.ts creates the database and names it in PPG_TEST_PG.
// The tests were written for node:sqlite, which answers at once. So this looks the same to them: a
// second thread talks to PostgreSQL, and the test waits for it.

export type Target = { group: string; port: number; database: string; runId: string; superuserPassword: string; appPassword: string; loginPassword: string };
export const target: Target = JSON.parse(process.env.PPG_TEST_PG!);

/** The superuser, or one of PPG's own two accounts. */
export type Role = 'postgres' | 'ppg_app' | 'ppg_login';
type Row = Record<string, any>;
type Answer = { rows: Row[]; changes: number; error?: { message: string; code?: string } };

export class TestDatabase {
  isTransaction = false;
  #signal = new Int32Array(new SharedArrayBuffer(4));
  #port: MessagePort;
  #worker: Worker;

  constructor(role: Role = 'postgres') {
    const { port1, port2 } = new MessageChannel();
    this.#port = port1 as unknown as MessagePort;
    this.#worker = new Worker(new URL(import.meta.url), { workerData: { port: port2, signal: this.#signal, role }, transferList: [port2] });
    this.#worker.unref();
  }

  #ask(sql: string, values: unknown[] = []): Answer {
    Atomics.store(this.#signal, 0, 0);
    this.#port.postMessage({ sql, values });
    if (Atomics.wait(this.#signal, 0, 0, 30_000) === 'timed-out') throw new Error('The test database did not answer in 30 seconds');
    const answer = receiveMessageOnPort(this.#port as any)!.message as Answer;
    if (answer.error) throw Object.assign(new Error(answer.error.message), { code: answer.error.code });
    return answer;
  }

  exec(sql: string): void {
    this.#ask(sql === 'BEGIN IMMEDIATE' ? 'BEGIN' : sql);
    if (sql.startsWith('BEGIN')) this.isTransaction = true;
    if (sql === 'COMMIT' || sql === 'ROLLBACK') this.isTransaction = false;
  }

  prepare(sql: string) {
    let n = 0;
    const text = sql.replace(/\?/g, () => `$${++n}`);
    return {
      all: (...values: unknown[]) => this.#ask(text, values).rows,
      get: (...values: unknown[]) => this.#ask(text, values).rows[0],
      run: (...values: unknown[]) => ({ changes: this.#ask(text, values).changes }),
    };
  }

  close(): void {
    this.#ask('close');
    this.#port.close();
  }
}

if (!isMainThread && workerData?.signal) {
  const { port, signal, role } = workerData as { port: MessagePort & { on: Function }; signal: Int32Array; role: Role };
  // The same forms as SQLite gives: a time as text, a count as a number, yes and no as 1 and 0.
  const forms: Record<number, (v: string) => unknown> = { 1184: (v) => new Date(v).toISOString(), 20: Number, 16: (v) => (v === 't' ? 1 : 0) };
  const client = new pg.Client({
    host: '127.0.0.1',
    port: target.port,
    database: target.database,
    user: role,
    password: { postgres: target.superuserPassword, ppg_app: target.appPassword, ppg_login: target.loginPassword }[role],
    types: { getTypeParser: (oid: number) => forms[oid] ?? ((v: string) => v) } as any,
  });
  const ready = (async () => {
    await client.connect();
    const { rows } = await client.query(`SELECT current_database() AS database, current_setting('ppg.test_run', true) AS run,
      current_setting('ppg.test_used', true) AS used, current_setting('ppg.disposable_instance', true) AS disposable`);
    const { database, run, used, disposable } = rows[0];
    if (database !== target.database || run !== target.runId || used !== target.group || disposable !== 'on') {
      throw new Error("This is not the test database of this group of tests");
    }
    await client.query('SET search_path = ppg, ppg_identity, ppg_audit');
  })();
  ready.catch(() => {});

  // PPG's own account cannot even see these two schemas. With only the short name, PostgreSQL would say
  // "does not exist", which would hide a right that is there by mistake.
  const full = (sql: string) =>
    role === 'postgres' ? sql
      : sql.replace(/\baudit_events\b/g, 'ppg_audit.audit_events').replace(/\b(users|sessions|memberships|unit_memberships)\b/g, 'ppg_identity.$1');

  const asSqlite = (row: Row): Row => {
    if ('occurred_at' in row) {
      // unit_id is new in the audit trail on PostgreSQL (ADR-001 §3.4). It is shown when it is filled, so a test notices it.
      if (row.unit_id === null) delete row.unit_id;
      // The same JSON, but PostgreSQL writes it with other spaces.
      if (row.details) row.details = JSON.stringify(JSON.parse(row.details));
    }
    return row;
  };
  port.on('message', async ({ sql, values }: { sql: string; values: unknown[] }) => {
    let answer: Answer = { rows: [], changes: 0 };
    try {
      await ready;
      if (sql === 'close') await client.end();
      else {
        const results = await client.query(full(sql), values.length ? values : undefined);
        const last = Array.isArray(results) ? results.at(-1) : results;
        answer = { rows: last.rows.map(asSqlite), changes: last.rowCount ?? 0 };
      }
    } catch (err) {
      answer.error = { message: (err as Error).message, code: (err as { code?: string }).code };
    }
    port.postMessage(answer);
    Atomics.store(signal, 0, 1);
    Atomics.notify(signal, 0);
    if (sql === 'close') port.close();
  });
}
