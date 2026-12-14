import assert from 'node:assert/strict';
import { connect } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// A malformed address is the caller's mistake: "not found", never a server error. Sent as
// raw requests, because browsers and fetch() would repair the address first.
describe('malformed web addresses', () => {
  let t: TestServer;
  let alice: string;

  before(async () => {
    t = await startTestServer();
    alice = await t.login('alice@example.test');
  });
  after(async () => {
    await t.close();
  });

  const request = (method: string, target: string, token?: string): Promise<{ status: number; headers: string; body: string }> =>
    new Promise((resolve, reject) => {
      const socket = connect(Number(new URL(t.baseUrl).port), '127.0.0.1', () => {
        const auth = token ? `Authorization: Bearer ${token}\r\n` : '';
        socket.write(`${method} ${target} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n${auth}\r\n`);
      });
      let text = '';
      socket.on('data', (chunk) => (text += chunk));
      socket.on('error', reject);
      socket.on('close', () => {
        const [headers, ...body] = text.split('\r\n\r\n');
        resolve({ status: Number(headers.split(' ')[1]), headers: headers.toLowerCase(), body: body.join('\r\n\r\n') });
      });
    });
  const audits = () => (t.db.prepare('SELECT COUNT(*) AS n FROM audit_events').get() as { n: number }).n;

  for (const target of ['//', '///', '/\\', '//[', '//%', '//:99999/', 'http://[', 'http://:80/', 'http://', '*', '//other.example/api/me', '/\\other.example/api/me']) {
    it(`answers "not found" for ${target}`, async () => {
      const before = audits();
      for (const method of ['GET', 'POST']) {
        const r = await request(method, target, alice);
        assert.equal(r.status, 404);
        assert.match(r.body, /"code":"not_found"/);
        assert.ok(!r.body.includes('localhost') && !r.body.includes('    at '), 'nothing about the server may be shown');
        assert.match(r.headers, /x-content-type-options: nosniff/);
      }
      assert.equal(audits(), before);
    });
  }

  it('leaves a request that is not valid HTTP to Node.js, which refuses it', async () => {
    assert.equal((await request('GET', 'no-slash', alice)).status, 400);
  });

  it('still answers normal addresses, with a query or in the full form', async () => {
    const full = `${t.baseUrl}/api/me`;
    for (const target of ['/', '/?x=1', '/app.js']) assert.equal((await request('GET', target)).status, 200, target);
    for (const target of ['/api/me', '/api/me?x=%', '/api/me#part', full]) {
      const r = await request('GET', target, alice);
      assert.equal(r.status, 200, target);
      assert.match(r.body, /alice@example\.test/);
    }
  });

  it('still requires a sign-in, also when the address is written in an unusual way', async () => {
    for (const target of ['/api/me', '/api/../api/me', '/api/organizations', `${t.baseUrl}/api/organizations`]) {
      assert.equal((await request('GET', target)).status, 401, target);
    }
  });
});
