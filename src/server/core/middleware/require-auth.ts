import { createMiddleware } from 'hono/factory';
import { createAuth, authenticateSession, findAccountState } from '../auth';
import { isAuthConfigured, type AppEnv } from '../../env';

export function createRequireAuth(dependencies: {
  configured: typeof isAuthConfigured;
  session: (env: AppEnv['Bindings'], headers: Headers) => Promise<{ user: { id: string; name: string; email: string } } | null>;
  account: typeof findAccountState;
}) {
  return createMiddleware<AppEnv>(async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  if (!dependencies.configured(c.env)) return c.json({ error: 'auth_not_configured' }, 503);
  const session = await dependencies.session(c.env, c.req.raw.headers);
  const result = await authenticateSession(session?.user, id => dependencies.account(c.env, id));
  if (!result.ok) return c.json({ error: result.error }, result.error === 'account_inactive' ? 403 : 401);
  c.set('user', result.user);
  await next();
  });
}

export const requireAuth = createRequireAuth({
  configured: isAuthConfigured,
  session: (env, headers) => createAuth(env).api.getSession({ headers }),
  account: findAccountState,
});
