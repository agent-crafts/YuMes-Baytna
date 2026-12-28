import { Hono, type MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../../../env';
import { isAuthConfigured } from '../../../env';
import { requireAuth } from '../../middleware/require-auth';
import { authenticateSession } from '../application/authenticate-session';
import { findAccountState } from '../infrastructure/account-state.repository';
import {
  beginGoogleAuthorization,
  clearOAuthStateCookie,
  clearSessionCookie,
  completeGoogleAuthorization,
  createSessionCookie,
  getCurrentAuthSession,
  listAuthSessions,
  normalizeReturnTo,
  readOAuthTransaction,
  revokeCurrentAuthSession,
  revokeOtherAuthSessions,
} from '../infrastructure/google-oauth';

const routes = new Hono<AppEnv>();

routes.use('*', async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  await next();
});

function requireConfigured(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    if (!isAuthConfigured(c.env)) return c.json({ error: 'auth_not_configured' }, 503);
    await next();
  };
}

const configured = requireConfigured();

const requireSameOrigin = createMiddleware<AppEnv>(async (c, next) => {
  const requestOrigin = c.req.header('origin');
  let expectedOrigin: string;
  try {
    expectedOrigin = new URL(c.env.APP_ORIGIN).origin;
  } catch {
    return c.json({ error: 'auth_not_configured' }, 503);
  }
  if (!requestOrigin || requestOrigin !== expectedOrigin) {
    return c.json({ error: 'forbidden' }, 403);
  }
  await next();
});

function appRedirect(env: AppEnv['Bindings'], returnTo: string, failed: boolean): string {
  const origin = new URL(env.APP_ORIGIN);
  const target = new URL(normalizeReturnTo(returnTo, env), origin);
  if (failed) target.searchParams.set('authError', '1');
  else target.searchParams.delete('authError');
  return target.toString();
}

routes.get('/google', configured, async (c) => {
  const result = await beginGoogleAuthorization(c.env, c.req.query('returnTo') ?? '/');
  c.header('Set-Cookie', result.stateCookie, { append: true });
  return c.redirect(result.authorizationUrl, 302);
});

routes.get('/callback/google', configured, async (c) => {
  const transaction = readOAuthTransaction(c.env, c.req.raw.headers);
  const returnedState = c.req.query('state');
  if (!transaction || !returnedState || returnedState !== transaction.state) {
    c.header('Set-Cookie', clearOAuthStateCookie(c.env), { append: true });
    return c.redirect(appRedirect(c.env, '/', true), 302);
  }

  if (c.req.query('error')) {
    c.header('Set-Cookie', clearOAuthStateCookie(c.env), { append: true });
    return c.redirect(appRedirect(c.env, transaction.returnTo, true), 302);
  }

  const code = c.req.query('code');
  if (!code) {
    c.header('Set-Cookie', clearOAuthStateCookie(c.env), { append: true });
    return c.redirect(appRedirect(c.env, transaction.returnTo, true), 302);
  }

  try {
    const session = await completeGoogleAuthorization(
      c.env,
      code,
      transaction,
      c.req.header('user-agent') ?? null,
    );
    c.header('Set-Cookie', clearOAuthStateCookie(c.env), { append: true });
    c.header('Set-Cookie', createSessionCookie(c.env, session.token), { append: true });
    return c.redirect(appRedirect(c.env, transaction.returnTo, false), 302);
  } catch (error) {
    console.error(
      'Google OAuth callback failed',
      error instanceof Error ? error.message : 'unknown error',
    );
    c.header('Set-Cookie', clearOAuthStateCookie(c.env), { append: true });
    return c.redirect(appRedirect(c.env, transaction.returnTo, true), 302);
  }
});

routes.get('/session', configured, async (c) => {
  const session = await getCurrentAuthSession(c.env, c.req.raw.headers);
  if (!session) return c.json({ session: null, user: null });
  const authenticated = await authenticateSession(
    { id: session.userId, name: session.name, email: session.email },
    (id) => findAccountState(c.env, id),
  );
  if (!authenticated.ok) return c.json({ session: null, user: null });

  return c.json({
    session: {
      id: session.id,
      createdAt: new Date(session.createdAt).toISOString(),
      expiresAt: new Date(session.expiresAt).toISOString(),
    },
    user: {
      id: session.userId,
      name: session.name,
      email: session.email,
      image: session.image,
    },
  });
});

routes.get('/sessions', configured, requireAuth, async (c) => {
  const current = await getCurrentAuthSession(c.env, c.req.raw.headers);
  if (!current || current.userId !== c.get('user').id) {
    return c.json({ error: 'unauthorized' }, 401);
  }
  return c.json({
    sessions: await listAuthSessions(c.env, current.userId),
    currentSessionId: current.id,
  });
});

routes.post('/sessions/revoke-others', configured, requireAuth, requireSameOrigin, async (c) => {
  const current = await getCurrentAuthSession(c.env, c.req.raw.headers);
  if (!current || current.userId !== c.get('user').id) {
    return c.json({ error: 'unauthorized' }, 401);
  }
  await revokeOtherAuthSessions(c.env, current.userId, current.id);
  return c.body(null, 204);
});

routes.post('/sign-out', configured, requireSameOrigin, async (c) => {
  await revokeCurrentAuthSession(c.env, c.req.raw.headers);
  c.header('Set-Cookie', clearSessionCookie(c.env), { append: true });
  return c.body(null, 204);
});

export const googleAuthRoutes = routes;
