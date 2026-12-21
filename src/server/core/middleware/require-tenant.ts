import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../../env';
import { findMembership } from '../../modules/memberships/membership.repository';

// Mount after requireAuth on routes containing :familyId.
export const requireTenant = createMiddleware<AppEnv>(async (c, next) => {
  const familyId = c.req.param('familyId');
  if (!familyId) return c.json({ error: 'family_id_required' }, 400);
  const membership = await findMembership(c.env, familyId, c.get('user').id);
  if (!membership) return c.json({ error: 'forbidden' }, 403);
  c.set('tenant', { familyId, role: membership.role });
  await next();
});
