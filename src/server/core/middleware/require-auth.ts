import { createMiddleware } from 'hono/factory';
import { createAuth } from '../auth/auth';
import { isAuthConfigured, type AppEnv } from '../../env';

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  if (!isAuthConfigured(c.env)) return c.json({ error: 'auth_not_configured' }, 503);
  const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return c.json({ error: 'unauthorized' }, 401);
  c.set('user', { id: session.user.id, name: session.user.name, email: session.user.email });
  c.header('Cache-Control', 'private, no-store');
  await next();
});
