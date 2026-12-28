import { Hono } from 'hono';
import { VERSION } from '../shared/version';
import type { AppEnv } from './env';
import { googleAuthRoutes } from './core/auth/presentation/google-auth.routes';
import { requireAuth } from './core/middleware/require-auth';
import { familyRoutes } from './modules/families/family.routes';
import { adminItemRoutes, itemRoutes } from './modules/request-items';
import { adminCategoryRoutes, categoryRoutes } from './modules/request-categories';
import { requestRoutes } from './modules/requests';
import { userRoutes, appAdminRoutes } from './modules/users';
import { listUserFamilies } from './modules/families/family.repository';

export const app = new Hono<AppEnv>();

app.get('/api/health', (c) => c.json({ status: 'ok', version: VERSION }));

app.route('/api/auth', googleAuthRoutes);

app.route('/api/users', userRoutes);
app.route('/api/admin', appAdminRoutes);
app.route('/api/admin', adminCategoryRoutes);
app.route('/api/admin', adminItemRoutes);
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
