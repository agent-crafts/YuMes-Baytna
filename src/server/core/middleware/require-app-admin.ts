import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../../env';

// Mount after requireAuth. Application admins receive no family membership.
export const requireAppAdmin = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get('user').appRole !== 'admin') return c.json({ error: 'forbidden' }, 403);
  await next();
});
