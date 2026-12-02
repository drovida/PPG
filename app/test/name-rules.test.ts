import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startTestServer } from './helpers.ts';
import type { TestServer } from './helpers.ts';

// Review finding L2: organization and FCP names must not hide characters that make two
// names look the same or change how a name is displayed. Synthetic names only.
describe('organization and FCP name rules', () => {
  let t: TestServer;
  let admin: string;
  let alice: string;
  let orgId: string;

  before(async () => {
    t = await startTestServer();
    admin = await t.login('admin@example.test');
    alice = await t.login('alice@example.test');
    orgId = (await t.api('POST', '/api/organizations', { token: admin, body: { name: 'Name Rules Org', adminEmail: 'alice@example.test' } })).json.organization.id;
  });
  after(async () => {
    await t.close();
  });

  const createOrg = (name: string) =>
    t.api('POST', '/api/organizations', { token: admin, body: { name, adminEmail: 'bob@example.test' } });
  const createUnit = (name: string) => t.api('POST', `/api/organizations/${orgId}/units`, { token: alice, body: { name } });

  const bad: [string, string][] = [
    ['a zero-width space', 'Org​Alpha'],
    ['a zero-width joiner', 'Org‍Alpha'],
    ['a right-to-left override', 'Org ‮ahpla'],
    ['a direction isolate', 'Org ⁦Alpha⁩'],
    ['a leading byte-order mark', '﻿Org Alpha'],
    ['a no-break space', 'Org Alpha'],
    ['an ideographic space', 'Org　Alpha'],
    ['a line separator', 'Org Alpha'],
    ['a paragraph separator', 'Org Alpha'],
    ['a C1 control character', 'Org\u0085Alpha'],
    ['a tab', 'Org\tAlpha'],
    ['a newline', 'Org\nAlpha'],
    ['a private-use character', 'Org  Alpha'],
    ['a lone surrogate', 'Org \uD800 Alpha'],
  ];

  for (const [label, name] of bad) {
    it(`rejects ${label} in an organization or FCP name, without repeating the name`, async () => {
      for (const r of [await createOrg(name), await createUnit(name)]) {
        assert.equal(r.status, 400);
        assert.equal(r.json.error.code, 'invalid_field');
        assert.match(r.json.error.message, /invisible or unsupported characters/);
        assert.ok(!r.json.error.message.includes('Alpha'), 'the message must not repeat the submitted name');
      }
    });
  }

  it('accepts names with accents and ordinary punctuation', async () => {
    for (const name of ['Église Évangélique de Kigali', 'Ishuri ry’Abana – Nyamirambo', "FCP Saint-Joseph (Huye) #2"]) {
      const r = await createUnit(name);
      assert.equal(r.status, 201, `expected ${name} to be accepted`);
      assert.equal(r.json.unit.name, name);
    }
  });

  it('stores names in one Unicode form, so a decomposed accent is a duplicate', async () => {
    const composed = await createOrg('Paroisse Bénie');
    assert.equal(composed.status, 201);
    const decomposed = await createOrg('Paroisse Bénie');
    assert.equal(decomposed.status, 409);
  });

  it('collapses repeated spaces and trims ordinary spaces, so look-alike names are duplicates', async () => {
    const first = await createUnit('  Kicukiro   Branch  ');
    assert.equal(first.status, 201);
    assert.equal(first.json.unit.name, 'Kicukiro Branch');
    assert.equal((await createUnit('Kicukiro Branch')).status, 409);
  });

  it('still rejects a name that is too short after trimming', async () => {
    assert.equal((await createUnit('   A   ')).status, 400);
  });
});
