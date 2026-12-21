import { createMiddleware } from 'hono/factory';
import { eq } from 'drizzle-orm';
import { createAuth } from '../auth/auth';
import { createDb } from '../db/client';
import { user } from '../db/auth.schema';
import { isAuthConfigured, type AppEnv } from '../../env';
import { isAppRole } from '../../../shared/app-role';

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  if (!isAuthConfigured(c.env)) return c.json({ error: 'auth_not_configured' }, 503);
  const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return c.json({ error: 'unauthorized' }, 401);

  // Read the current role from the database on every request.
  const [record] = await createDb(c.env).select({ appRole: user.appRole, isActive: user.isActive })
    .from(user).where(eq(user.id, session.user.id)).limit(1);
  if (!record || !isAppRole(record.appRole)) return c.json({ error: 'unauthorized' }, 401);
  if (!record.isActive) return c.json({ error: 'account_inactive' }, 403);
  c.set('user', {
    id: session.user.id, name: session.user.name, email: session.user.email,
    appRole: record.appRole, isActive: record.isActive,
  });
  await next();
});
