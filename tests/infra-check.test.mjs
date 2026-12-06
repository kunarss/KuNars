import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../functions/api/infrastructure/check.js', import.meta.url), 'utf8');
const { onRequest } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const db = version => ({prepare: () => ({first: async () => ({version})})});
const env = {KN_INFRA_CHECK:'enabled', VITE_SUPABASE_URL:'https://test123.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY:'test-key', KN_ACADEMIC:db('academic-1'), KN_PRODUCTIVITY:db('productivity-1')};
const req = (token, method='GET') => new Request('https://preview.example/api/infrastructure/check',{method,headers:token?{Authorization:`Bearer ${token}`}:{}});
test('staging probe rejects anonymous and disabled calls', async () => {
  assert.equal((await onRequest({request:req(),env})).status,401);
  assert.equal((await onRequest({request:req('test'),env:{...env,KN_INFRA_CHECK:''}})).status,404);
  assert.equal((await onRequest({request:req('test','POST'),env})).status,405);
});
test('auth verification, database marker check and failure handling', async t => {
  const stub = t.mock.method(globalThis,'fetch',async () => Response.json({id:'12345678-1234-1234-1234-123456789abc'}));
  const ok=await onRequest({request:req('test'),env});
  assert.equal(ok.status,200); assert.equal((await ok.json()).ok,true); assert.equal(ok.headers.get('Cache-Control'),'no-store');
  assert.equal(stub.mock.calls[0].arguments[0].href,'https://test123.supabase.co/auth/v1/user');
  assert.equal((await onRequest({request:req('test'),env:{...env,KN_PRODUCTIVITY:db('academic-1')}})).status,503);
  assert.equal((await onRequest({request:req('test'),env:{...env,KN_PRODUCTIVITY:undefined}})).status,503);
  stub.mock.mockImplementation(async()=>new Response('',{status:401}));
  assert.equal((await onRequest({request:req('test'),env})).status,401);
  stub.mock.mockImplementation(async()=>{throw Error('offline')});
  assert.equal((await onRequest({request:req('test'),env})).status,503);
});
