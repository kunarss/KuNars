// Run with Node 22.13+ (built-in SQLite). All identities and records are synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { onRequest as collection } from '../functions/api/workspace/notes/index.js';
import { onRequest as item } from '../functions/api/workspace/notes/[id].js';

const studentA = '11111111-1111-4111-8111-111111111111';
const studentB = '22222222-2222-4222-8222-222222222222';
const noteId = '33333333-3333-4333-8333-333333333333';
function setup(t) {
  const sqlite = new DatabaseSync(':memory:');
  const sql = readFileSync(
    new URL('../databases/d1/002_private_notes.sql', import.meta.url),
    'utf8'
  );
  sqlite.exec(sql);
  sqlite.exec(sql);
  t.after(() => sqlite.close());
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.href, 'https://testproj.supabase.co/auth/v1/user');
    assert.equal(options.redirect, 'manual');
    const who = options.headers.Authorization.slice(7);
    return [studentA, studentB].includes(who)
      ? Response.json({ id: who })
      : new Response(null, { status: 401 });
  });
  const db = {
    prepare(sql) {
      const stmt = sqlite.prepare(sql);
      return {
        bind(...args) {
          return {
            first: () => stmt.get(...args),
            all: () => ({ results: stmt.all(...args) }),
          };
        },
      };
    },
  };
  return async (method, token, id, data) => {
    const response = await (id ? item : collection)({
      params: id ? { id } : {},
      env: {
        VITE_SUPABASE_URL: 'https://testproj.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'synthetic',
        KN_PRODUCTIVITY: db,
      },
      request: new Request(
        'https://example.test/api/workspace/notes' + (id ? '/' + id : ''),
        {
          method,
          headers: {
            ...(token && { Authorization: 'Bearer ' + token }),
            'Content-Type': 'application/json',
          },
          body: data ? JSON.stringify(data) : undefined,
        }
      ),
    });
    assert.match(response.headers.get('cache-control'), /no-store/);
    return { status: response.status, data: await response.json() };
  };
}
const content = { id: noteId, title: 'Lab prep', body: 'My private draft' };
test('verified owners, isolated listing and item operations', async (t) => {
  const send = setup(t);
  assert.equal((await send('GET')).status, 401);
  assert.equal((await send('GET', 'expired')).status, 401);
  assert.equal(
    (await send('POST', studentA, null, { ...content, owner_id: studentB }))
      .status,
    201
  );
  assert.equal((await send('GET', studentA)).data.notes.length, 1);
  assert.deepEqual((await send('GET', studentB)).data.notes, []);
  assert.equal((await send('GET', studentB, noteId)).status, 404);
  assert.equal(
    (await send('PATCH', studentB, noteId, { ...content, revision: 1 })).status,
    404
  );
  assert.equal(
    (await send('DELETE', studentB, noteId, { revision: 1 })).status,
    404
  );
  assert.equal((await send('GET', studentA, noteId)).data.body, content.body);
  assert.equal(
    (await send('DELETE', studentA, noteId, { revision: 1 })).status,
    200
  );
  assert.equal((await send('GET', studentA, noteId)).status, 404);
});
test('safe retries and independent device revisions', async (t) => {
  const send = setup(t);
  await send('POST', studentA, null, content);
  assert.equal((await send('POST', studentA, null, content)).data.revision, 1);
  const updated = { ...content, body: 'Saved on tablet', revision: 1 };
  assert.equal(
    (await send('PATCH', studentA, noteId, updated)).data.revision,
    2
  );
  assert.equal(
    (await send('PATCH', studentA, noteId, updated)).data.revision,
    2
  );
  assert.equal(
    (await send('PATCH', studentA, noteId, { ...content, revision: 1 })).status,
    409
  );
  assert.equal(
    (await send('DELETE', studentA, noteId, { revision: 1 })).status,
    409
  );
  assert.equal(
    (await send('GET', studentA, noteId)).data.body,
    'Saved on tablet'
  );
});
test('validation, rate limit and isolation of write budgets', async (t) => {
  const send = setup(t);
  assert.equal(
    (
      await send('POST', studentA, null, {
        ...content,
        body: 'a'.repeat(16001),
      })
    ).status,
    400
  );
  assert.equal(
    (
      await send('POST', studentA, null, {
        ...content,
        body: 'a'.repeat(110000),
      })
    ).status,
    413
  );
  await send('POST', studentA, null, content);
  // Exercise the burst budget within one SQLite clock minute.
  let limited = false;
  for (let i = 1; i <= 100; i++) {
    const response = await send('PATCH', studentA, noteId, {
      ...content,
      body: 'Edit ' + i,
      revision: i,
    });
    if (response.status === 429) {
      limited = true;
      break;
    }
    assert.equal(response.status, 200);
  }
  assert.equal(limited, true);
  assert.equal((await send('POST', studentB, null, content)).status, 201);
});
