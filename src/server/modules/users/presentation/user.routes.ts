import { Hono } from 'hono';
import type { AppEnv } from '../../../env';
import { requireAuth } from '../../../core/middleware/require-auth';

export const userRoutes = new Hono<AppEnv>();

userRoutes.get('/me', requireAuth, (c) => c.json({ user: c.get('user') }));
