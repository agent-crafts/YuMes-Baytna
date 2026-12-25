import { Hono } from 'hono';
import { parsePagination } from '../../../../shared/pagination';
import { isAppRole } from '../../../../shared/app-role';
import type { AppEnv } from '../../../env';
import { requireAuth } from '../../../core/middleware/require-auth';
import { requireAppAdmin } from '../../../core/middleware/require-app-admin';
import { listStatusAudit, listRoleAudit } from '../infrastructure/d1-user-audit.repository';
import { listAppUsers, getUserSummary } from '../infrastructure/d1-user.repository';

import { userAdminService } from '../infrastructure/user-admin.factory';
import { requireUserWriteRequest } from './user.schemas';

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
  const result = await listAppUsers(c.env.DB, pagination, {
    search, role: isAppRole(role) ? role : undefined,
    active: active ? active === 'true' : undefined,
  });
  const summary = await getUserSummary(c.env.DB);
  return c.json({ ...result, summary });
});

appAdminRoutes.patch('/users/:id/role', requireUserWriteRequest, async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  const role = body && typeof body === 'object' && 'role' in body ? body.role : undefined;
  if (!isAppRole(role)) return c.json({ error: 'invalid_role' }, 400);
  const id = c.req.param('id');
  const actorId = c.get('user').id;
  const result = await userAdminService(c.env.DB).updateUserRole(actorId, id, role);
  if (!result.ok) {
    const status = result.error === 'cannot_change_own_role' ? 403
      : result.error === 'user_not_found' ? 404 : 409;
    return c.json({ error: result.error }, status);
  }
  return c.json(result.value);
});

appAdminRoutes.get('/role-audit', async (c) => c.json({ entries: await listRoleAudit(c.env.DB) }));

appAdminRoutes.patch('/users/:id/active', requireUserWriteRequest, async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  const isActive = body && typeof body === 'object' && 'isActive' in body ? body.isActive : undefined;
  if (typeof isActive !== 'boolean') return c.json({ error: 'invalid_status' }, 400);
  const id = c.req.param('id');
  const actorId = c.get('user').id;
  const result = await userAdminService(c.env.DB).updateUserStatus(actorId, id, isActive);
  if (!result.ok) {
    const status = result.error === 'cannot_change_own_status' ? 403
      : result.error === 'user_not_found' ? 404 : 409;
    return c.json({ error: result.error }, status);
  }
  return c.json(result.value);
});

appAdminRoutes.get('/status-audit', async (c) => c.json({ entries: await listStatusAudit(c.env.DB) }));
