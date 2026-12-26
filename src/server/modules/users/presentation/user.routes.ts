import { Hono } from 'hono';
import type { AppEnv } from '../../../env';
import { requireAuth } from '../../../core/middleware/require-auth';
import { requireUserWriteRequest } from './user.schemas';
import { parseUserProfileRequest } from './user-profile.schemas';
import { userProfileService } from '../infrastructure/user-profile.factory';
import type {
  CurrentUserResponse,
  UserProfileResponse,
} from '../../../../shared/contracts/users';

export const userRoutes = new Hono<AppEnv>();

userRoutes.get('/me', requireAuth, async (c) => {
  const user = c.get('user');
  const profile = await userProfileService(c.env.DB).get(user.id);
  if (!profile) return c.json({ error: 'user_not_found' }, 404);
  return c.json<CurrentUserResponse>({ user: { ...user, ...profile } });
});

userRoutes.patch(
  '/me/profile',
  requireAuth,
  requireUserWriteRequest,
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const input = parseUserProfileRequest(body);
    if (!input) return c.json({ error: 'invalid_profile' }, 400);

    const profile = await userProfileService(c.env.DB).update(
      c.get('user').id,
      input,
    );
    if (!profile) return c.json({ error: 'user_not_found' }, 404);
    return c.json<UserProfileResponse>({ profile });
  },
);
