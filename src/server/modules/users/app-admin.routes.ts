import { Hono } from 'hono';
import { parsePagination } from '../../../shared/pagination';
import { isAppRole } from '../../../shared/app-role';
import type { AppEnv } from '../../env';
import { requireAuth } from '../../core/middleware/require-auth';
import { requireAppAdmin } from '../../core/middleware/require-app-admin';
import { changeUserStatus, listStatusAudit } from './user-status.repository';
import { changeAppRole, findAppUser, listAppUsers, listRoleAudit, getUserSummary } from './app-role.repository';

export const appAdminRoutes = new Hono<AppEnv>();
appAdminRoutes.use('*', requireAuth, requireAppAdmin);

appAdminRoutes.get('/users', async (c) => {
  const pagination = parsePagination(c.req.query('page'), c.req.query('pageSize'));
  if (!pagination || c.req.query('after') !== undefined) return c.json({ error: 'invalid_pagination' }, 400);
  const search = c.req.query('search')?.trim();
  const role = c.req.query('role');
  const active = c.req.query('active');
  if ((search && search.length > 200) || (role && !isAppRole(role)) ||
      (active && active !== 'true' && active !== 'false')) return c.json({ error: 'invalid_filter' }, 400);
  const result = await listAppUsers(c.env, pagination, {
    search, role: isAppRole(role) ? role : undefined,
    active: active ? active === 'true' : undefined,
  });
  const summary = await getUserSummary(c.env);
  return c.json({ ...result, summary });
});

appAdminRoutes.patch('/users/:id/role', async (c) => {
  // Reject cross-origin browser writes and simple form submissions.
  const origin = c.req.header('Origin');
  if (origin && origin !== new URL(c.req.url).origin) return c.json({ error: 'forbidden' }, 403);
  if (!c.req.header('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return c.json({ error: 'json_required' }, 415);
  }
  const body: unknown = await c.req.json().catch(() => null);
  const role = body && typeof body === 'object' && 'role' in body ? body.role : undefined;
  if (!isAppRole(role)) return c.json({ error: 'invalid_role' }, 400);
  const id = c.req.param('id');
  const actorId = c.get('user').id;
  if (id === actorId) return c.json({ error: 'cannot_change_own_role' }, 403);
  const target = await findAppUser(c.env, id);
  if (!target) return c.json({ error: 'user_not_found' }, 404);
  if (target.appRole === role) return c.json({ error: 'role_unchanged' }, 409);
  if (!await changeAppRole(c.env, actorId, id, role)) {
    return c.json({ error: 'role_change_conflict' }, 409);
  }
  return c.json({ id, appRole: role });
});

appAdminRoutes.get('/role-audit', async (c) => c.json({ entries: await listRoleAudit(c.env) }));

appAdminRoutes.patch('/users/:id/active', async (c) => {
  const origin = c.req.header('Origin');
  if (origin && origin !== new URL(c.req.url).origin) return c.json({ error: 'forbidden' }, 403);
  if (!c.req.header('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return c.json({ error: 'json_required' }, 415);
  }
  const body: unknown = await c.req.json().catch(() => null);
  const isActive = body && typeof body === 'object' && 'isActive' in body ? body.isActive : undefined;
  if (typeof isActive !== 'boolean') return c.json({ error: 'invalid_status' }, 400);
  const id = c.req.param('id');
  const actorId = c.get('user').id;
  if (id === actorId) return c.json({ error: 'cannot_change_own_status' }, 403);
  const target = await findAppUser(c.env, id);
  if (!target) return c.json({ error: 'user_not_found' }, 404);
  if (target.isActive === isActive) return c.json({ error: 'status_unchanged' }, 409);
  if (!await changeUserStatus(c.env, actorId, id, isActive)) {
    return c.json({ error: 'status_change_conflict' }, 409);
  }
  return c.json({ id, isActive });
});

appAdminRoutes.get('/status-audit', async (c) => c.json({ entries: await listStatusAudit(c.env) }));
