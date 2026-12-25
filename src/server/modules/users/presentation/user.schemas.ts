import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../../../env';

export const requireUserWriteRequest = createMiddleware<AppEnv>(async (c, next) => {
  const origin = c.req.header('Origin');
  if (origin && origin !== new URL(c.req.url).origin) return c.json({ error: 'forbidden' }, 403);
  if (!c.req.header('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return c.json({ error: 'json_required' }, 415);
  }
  await next();
});
