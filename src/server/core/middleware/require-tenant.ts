import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../../env';
import { authorizeMembership, findMembership } from '../../modules/memberships';

// Mount after requireAuth on routes containing :familyId.
export function createRequireTenant(find: typeof findMembership) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const result = await authorizeMembership(c.req.param('familyId'), c.get('user').id,
      (familyId, userId) => find(c.env, familyId, userId));
    if (!result.ok) return c.json({ error: result.error }, result.error === 'family_id_required' ? 400 : 403);
    c.set('tenant', result.tenant);
    await next();
  });
}

export const requireTenant = createRequireTenant(findMembership);
