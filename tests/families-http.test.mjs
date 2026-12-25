import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = await mkdtemp(join(tmpdir(), 'family-http-'));
let createFamilyRoutes;
try {
  const outfile = join(dir, 'routes.mjs');
  await build({ stdin: { contents: "export { createFamilyRoutes } from './src/server/modules/families/presentation/family.routes.ts';", resolveDir: process.cwd() }, outfile, bundle: true, platform: 'node', format: 'esm' });
  ({ createFamilyRoutes } = await import(pathToFileURL(outfile).href));
} finally { await rm(dir, { recursive: true, force: true }); }
function app(role = 'responsible', overrides = {}) {
  return createFamilyRoutes({
    authenticate: async (c, next) => { c.set('user', { id: 'u' }); await next(); },
    tenant: async (c, next) => { c.set('tenant', { familyId: c.req.param('familyId'), role }); await next(); },
    service: () => ({ list: async () => [], members: async () => [], create: async (_, name) => ({ id: 'f', name, role: 'responsible' }), rename: async () => true, delete: async () => true, addMember: async () => true, changeRole: async () => true, removeMember: async () => true, ...overrides }),
  });
}
const json = (method, body, headers = {}) => ({ method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
test('family writes validate origin, content type and payload', async () => {
  assert.equal((await app().request('/', json('POST', { name: 'Home' }, { Origin: 'https://other.test' }), {})).status, 403);
  assert.equal((await app().request('/', { method: 'POST' }, {})).status, 415);
  assert.equal((await app().request('/', json('POST', { name: 'x' }), {})).status, 400);
  assert.equal((await app().request('/f/members', json('POST', { email: 'bad' }), {})).status, 400);
});
test('ordinary members cannot mutate family', async () => {
  assert.equal((await app('member').request('/f', json('PATCH', { name: 'Home' }), {})).status, 403);
});
test('conflicts and successful creation retain response contracts', async () => {
  const conflict = await app('responsible', { rename: async () => false }).request('/f', json('PATCH', { name: 'Home' }), {});
  assert.equal(conflict.status, 409);
  assert.deepEqual(await conflict.json(), { error: 'family_change_conflict' });
  const created = await app().request('/', json('POST', { name: ' Home ' }), {});
  assert.equal(created.status, 201);
  assert.deepEqual(await created.json(), { family: { id: 'f', name: 'Home', role: 'responsible' } });
});
