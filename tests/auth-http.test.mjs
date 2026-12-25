import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = await mkdtemp(join(tmpdir(), 'auth-http-'));
let createRequireAuth, Hono;
try {
  const outfile = join(dir, 'auth.mjs');
  await build({ stdin: { contents: "export { createRequireAuth } from './src/server/core/middleware/require-auth.ts'; export { Hono } from 'hono';", resolveDir: process.cwd() }, outfile, bundle: true, platform: 'node', format: 'esm' });
  ({ createRequireAuth, Hono } = await import(pathToFileURL(outfile).href));
} finally { await rm(dir, { recursive: true, force: true }); }
const identity = { id: 'u', name: 'User', email: 'u@example.test' };
function app({ configured = true, session = { user: identity }, account = { appRole: 'user', isActive: true } } = {}) {
  const app = new Hono();
  app.use('*', createRequireAuth({ configured: () => configured, session: async () => session, account: async () => account }));
  app.get('/', c => c.json(c.get('user')));
  return app;
}
test('authentication middleware maps failures and prevents caching', async () => {
  for (const [options, status, error] of [
    [{ configured: false }, 503, 'auth_not_configured'],
    [{ session: null }, 401, 'unauthorized'],
    [{ account: null }, 401, 'unauthorized'],
    [{ account: { appRole: 'admin', isActive: false } }, 403, 'account_inactive'],
  ]) {
    const response = await app(options).request('/', {}, {});
    assert.equal(response.status, status);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.deepEqual(await response.json(), { error });
  }
});
test('authentication middleware attaches current account state', async () => {
  const response = await app({ account: { appRole: 'admin', isActive: true } }).request('/', {}, {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ...identity, appRole: 'admin', isActive: true });
});
