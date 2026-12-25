import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = await mkdtemp(join(tmpdir(), 'requests-http-'));
let createRequestRoutes;
try {
  const outfile = join(dir, 'routes.mjs');
  await build({ stdin: { contents: "export { createRequestRoutes } from './src/server/modules/requests/presentation/request.routes.ts';", resolveDir: process.cwd() }, outfile, bundle: true, platform: 'node', format: 'esm' });
  ({ createRequestRoutes } = await import(pathToFileURL(outfile).href));
} finally { await rm(dir, { recursive: true, force: true }); }
test('request HTTP authorization, validation and conflict mapping', async () => {
  const calls = [];
  const app = createRequestRoutes({
    authenticate: async (c,next) => { if (!c.req.header('Authorization')) return c.json({error:'unauthorized'},401); c.set('user',{id:'u'}); await next(); },
    tenant: async (c,next) => { if (c.req.param('familyId') !== 'f') return c.json({error:'forbidden'},403); c.set('tenant',{familyId:'f',role:'member'}); await next(); },
    service: () => ({
      list: async (...args) => { calls.push(args); return []; },
      create: async (...args) => { calls.push(args); return args[2]?.title === 'Milk' && args[2]?.itemId === 'milk' ? 'ok' : 'invalid_request'; },
      transition: async (...args) => { calls.push(args); return args[3] === 'purchase' ? 'ok' : 'request_conflict'; },
    }),
  });
  const headers = { Authorization:'test', 'Content-Type':'application/json' };
  const req = (path, method='GET', body, h=headers) => app.request(path,{method,headers:h,...(body === undefined ? {} : {body:JSON.stringify(body)})},{});
  assert.equal((await req('/f/requests','GET',undefined,{})).status,401);
  assert.equal((await req('/g/requests')).status,403);
  assert.equal((await req('/f/requests','POST',{title:'Milk'},{...headers,Origin:'https://evil.example'})).status,403);
  assert.equal((await req('/f/requests','POST',{title:'Milk'},{Authorization:'test'})).status,415);
  assert.equal(calls.length,0);
  assert.deepEqual(await (await req('/f/requests')).json(),{requests:[]});
  assert.deepEqual(calls.at(-1),['f','u','open',undefined]);
  assert.equal((await req('/f/requests?status=purchased')).status,200);
  assert.deepEqual(calls.at(-1),['f','u','purchased',undefined]);
  assert.equal((await req('/f/requests?status=all')).status,400);
  assert.equal((await req('/f/requests?status=open&categoryId=dairy')).status,200);
  assert.deepEqual(calls.at(-1),['f','u','open','dairy']);
  assert.equal((await req('/f/requests','POST',{title:'x'})).status,400);
  assert.equal((await req('/f/requests','POST',{title:'Milk',itemId:'milk'})).status,201);
  assert.equal((await req('/f/requests/r/claim','POST',{})).status,404);
  assert.equal((await req('/f/requests/r/release','POST',{})).status,404);
  assert.equal((await req('/f/requests/r/purchased','POST',{})).status,200);
  assert.equal((await req('/f/requests/r','DELETE')).status,409);
  assert.deepEqual(calls.at(-1),['f','u','r','delete',undefined]);
});
