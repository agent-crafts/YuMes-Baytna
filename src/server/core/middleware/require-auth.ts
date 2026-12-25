import { createMiddleware } from 'hono/factory';
import { createAuth, authenticateSession, findAccountState } from '../auth';
import { isAuthConfigured, type AppEnv } from '../../env';

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  if (!isAuthConfigured(c.env)) return c.json({ error: 'auth_not_configured' }, 503);
  const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
  const result = await authenticateSession(session?.user, id => findAccountState(c.env, id));
  if (!result.ok) return c.json({ error: result.error }, result.error === 'account_inactive' ? 403 : 401);
  c.set('user', result.user);
  await next();
});
