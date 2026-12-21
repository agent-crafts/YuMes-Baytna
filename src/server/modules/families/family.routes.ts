import { Hono } from 'hono';
import type { AppEnv } from '../../env';
import { requireAuth } from '../../core/middleware/require-auth';
import { requireTenant } from '../../core/middleware/require-tenant';
import { listUserFamilies } from './family.repository';
import { listMembers } from '../memberships/membership.repository';

export const familyRoutes = new Hono<AppEnv>();

familyRoutes.get('/', requireAuth, async (c) => {
  const families = await listUserFamilies(c.env, c.get('user').id);
  return c.json({ families });
});

familyRoutes.get('/:familyId/members', requireAuth, requireTenant, async (c) => {
  const members = await listMembers(c.env, c.get('tenant').familyId);
  return c.json({ members });
});
