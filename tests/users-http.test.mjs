import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = await mkdtemp(join(tmpdir(), 'users-http-'));
let createAppAdminRoutes;
try {
  const outfile = join(dir, 'routes.mjs');
  await build({
    entryPoints: ['src/server/modules/users/presentation/user-admin.routes.ts'],
    outfile, bundle: true, platform: 'node', format: 'esm',
  });
  ({ createAppAdminRoutes } = await import(pathToFileURL(outfile).href));
} finally {
  await rm(dir, { recursive: true, force: true });
}

function fixture(role = 'admin') {
  const calls = [];
  const app = createAppAdminRoutes({
    authenticate: async (c, next) => {
      if (!role) return c.json({ error: 'unauthorized' }, 401);
      c.set('user', { id: 'actor', appRole: role, isActive: true });
      await next();
    },
    queries: () => ({
      list: async (pagination, filters) => {
        calls.push({ pagination, filters });
        return { users: [], pagination: { ...pagination, totalItems: 0, totalPages: 0 }, summary: { total: 0, active: 0, admins: 0 } };
      },
      roleAudit: async () => [],
      statusAudit: async () => [],
    }),
    adminService: () => ({
      updateUserRole: async (actor, id, role) => {
        calls.push({ actor, id, role });
        if (actor === id) return { ok: false, error: 'cannot_change_own_role' };
        if (id === 'missing') return { ok: false, error: 'user_not_found' };
        if (id === 'conflict') return { ok: false, error: 'role_change_conflict' };
        return { ok: true, value: { id, appRole: role } };
      },
      updateUserStatus: async (actor, id, isActive) => {
        calls.push({ actor, id, isActive });
        return { ok: true, value: { id, isActive } };
      },
    }),
  });
  return { calls, request: (path, init) => app.request('https://example.test' + path, init, { DB: {} }) };
}
function patch(body, headers = { 'Content-Type': 'application/json' }) {
  return { method: 'PATCH', headers, body: JSON.stringify(body) };
}

test('admin HTTP routes reject unauthenticated and non-admin callers', async () => {
  assert.equal((await fixture(null).request('/users')).status, 401);
  assert.equal((await fixture('user').request('/users')).status, 403);
});
test('directory validates pagination and filters and forwards valid queries', async () => {
  const { request, calls } = fixture();
  assert.equal((await request('/users?page=0')).status, 400);
  assert.equal((await request('/users?role=owner')).status, 400);
  const response = await request('/users?page=2&pageSize=20&search=Sam&active=false');
  assert.equal(response.status, 200);
  assert.deepEqual(calls, [{ pagination: { page: 2, pageSize: 20 }, filters: { search: 'Sam', role: undefined, active: false } }]);
  assert.equal((await response.json()).summary.total, 0);
});
test('mutations reject invalid origin, media type and payload before invoking service', async () => {
  const { request, calls } = fixture();
  assert.equal((await request('/users/b/role', patch({ role: 'admin' }, { 'Content-Type': 'application/json', Origin: 'https://other.test' }))).status, 403);
  assert.equal((await request('/users/b/role', patch({ role: 'admin' }, { 'Content-Type': 'text/plain' }))).status, 415);
  assert.equal((await request('/users/b/role', patch({ role: 'owner' }))).status, 400);
  assert.equal((await request('/users/b/active', patch({ isActive: 'false' }))).status, 400);
  assert.deepEqual(calls, []);
});
test('role mutation maps service outcomes to HTTP contracts', async () => {
  const { request } = fixture();
  for (const [id, status] of [['actor', 403], ['missing', 404], ['conflict', 409]]) {
    assert.equal((await request('/users/' + id + '/role', patch({ role: 'admin' }))).status, status);
  }
  const response = await request('/users/b/role', patch({ role: 'admin' }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: 'b', appRole: 'admin' });
});
test('status mutation and audit endpoints preserve response shapes', async () => {
  const { request } = fixture();
  const response = await request('/users/b/active', patch({ isActive: false }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: 'b', isActive: false });
  for (const path of ['/role-audit', '/status-audit']) {
    assert.deepEqual(await (await request(path)).json(), { entries: [] });
  }
});
