import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = await mkdtemp(join(tmpdir(), 'membership-http-'));
let createRequireTenant, Hono;
try {
  const outfile = join(dir, 'membership.mjs');
  await build({ stdin: { contents: "export { createRequireTenant } from './src/server/core/middleware/require-tenant.ts'; export { Hono } from 'hono';", resolveDir: process.cwd() }, outfile, bundle: true, platform: 'node', format: 'esm' });
  ({ createRequireTenant, Hono } = await import(pathToFileURL(outfile).href));
} finally { await rm(dir, { recursive: true, force: true }); }

function app(userId = 'u1') {
  const app = new Hono();
  app.use('*', async (c, next) => { c.set('user', { id: userId }); await next(); });
  const guard = createRequireTenant(async (_env, familyId, id) => {
    if (familyId === 'f1' && id === 'u1') return { role: 'responsible' };
    if (familyId === 'f1' && id === 'u2') return { role: 'member' };
    if (familyId === 'invalid' && id === 'u1') return { role: 'admin' };
  });
  app.get('/missing', guard, c => c.json(c.get('tenant')));
  app.get('/families/:familyId', guard, c => c.json(c.get('tenant')));
  return app;
}

test('missing family identifier is rejected', async () => {
  const response = await app().request('/missing', {}, {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'family_id_required' });
});
test('cross-tenant access, nonmembers and invalid roles are forbidden', async () => {
  for (const [id, family] of [['u1', 'f2'], ['u3', 'f1'], ['u1', 'invalid']]) {
    const response = await app(id).request('/families/' + family, {}, {});
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: 'forbidden' });
  }
});
test('authorized users receive scoped tenant context without privilege escalation', async () => {
  for (const [id, role] of [['u1', 'responsible'], ['u2', 'member']]) {
    const response = await app(id).request('/families/f1', {}, {});
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { familyId: 'f1', role });
  }
});
