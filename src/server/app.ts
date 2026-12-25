import { Hono } from 'hono';
import { VERSION } from '../shared/version';
import { isAuthConfigured, type AppEnv } from './env';
import { createAuth } from './core/auth/auth';
import { requireAuth } from './core/middleware/require-auth';
import { familyRoutes } from './modules/families/family.routes';
import { itemRoutes } from './modules/request-items';
import { categoryRoutes } from './modules/request-categories';
import { requestRoutes } from './modules/requests';
import { userRoutes, appAdminRoutes } from './modules/users';
import { listUserFamilies } from './modules/families/family.repository';

export const app = new Hono<AppEnv>();

app.get('/api/health', (c) => c.json({ status: 'ok', version: VERSION }));

app.on(['GET', 'POST'], '/api/auth/*', (c) => {
  if (!isAuthConfigured(c.env)) return c.json({ error: 'auth_not_configured' }, 503);
  return createAuth(c.env).handler(c.req.raw);
});

app.route('/api/users', userRoutes);
app.route('/api/admin', appAdminRoutes);
app.route('/api/families', categoryRoutes);
app.route('/api/families', itemRoutes);
app.route('/api/families', requestRoutes);
app.route('/api/families', familyRoutes);

// Keep the existing profile endpoint available to the current client.
app.get('/api/profile/families', requireAuth, async (c) => {
  const families = await listUserFamilies(c.env, c.get('user').id);
  return c.json({ families });
});

app.notFound((c) => c.json({ error: 'not_found' }, 404));

app.onError((error, c) => {
  console.error('API error', error);
  return c.json({ error: 'internal_error' }, 500);
});
