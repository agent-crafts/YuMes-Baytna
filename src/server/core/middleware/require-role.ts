import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../../env';

export function requireRole(...roles: Array<AppEnv['Variables']['tenant']['role']>) {
  return createMiddleware<AppEnv>(async (c, next) => {
    if (!roles.includes(c.get('tenant').role)) return c.json({ error: 'forbidden' }, 403);
    await next();
  });
}
