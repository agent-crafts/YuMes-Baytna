import type { D1Database } from '@cloudflare/workers-types';
import { createUserProfileService } from '../application/user-profile.service';
import { createD1UserProfileRepository } from './d1-user-profile.repository';

export function userProfileService(database: D1Database) {
  return createUserProfileService(createD1UserProfileRepository(database));
}
