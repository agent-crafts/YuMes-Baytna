import { createMiddleware } from 'hono/factory';
import { authenticateSession } from '../auth/application/authenticate-session';
import { findAccountState } from '../auth/infrastructure/account-state.repository';
import { getCurrentAuthSession } from '../auth/infrastructure/google-oauth';
import { isAuthConfigured, type AppEnv } from '../../env';

export function createRequireAuth(dependencies: {
  configured: typeof isAuthConfigured;
  session: (
    env: AppEnv['Bindings'],
    headers: Headers,
  ) => Promise<{ user: { id: string; name: string; email: string } } | null>;
  account: typeof findAccountState;
}) {
  return createMiddleware<AppEnv>(async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    if (!dependencies.configured(c.env)) return c.json({ error: 'auth_not_configured' }, 503);
    const session = await dependencies.session(c.env, c.req.raw.headers);
    const result = await authenticateSession(session?.user, (id) =>
      dependencies.account(c.env, id),
    );
    if (!result.ok)
      return c.json({ error: result.error }, result.error === 'account_inactive' ? 403 : 401);
    c.set('user', result.user);
    await next();
  });
}

export const requireAuth = createRequireAuth({
  configured: isAuthConfigured,
  session: async (env, headers) => {
    const session = await getCurrentAuthSession(env, headers);
    return session
      ? { user: { id: session.userId, name: session.name, email: session.email } }
      : null;
  },
  account: findAccountState,
});
