import type { D1Database } from '@cloudflare/workers-types';
import type { UserProfile } from '../../../../shared/contracts/users';
import type { UserProfileRepository } from '../application/user-profile.repository';
import { SELECT_USER_PROFILE, UPDATE_USER_PROFILE } from './user-profile.sql';

export function createD1UserProfileRepository(
  database: D1Database,
): UserProfileRepository {
  return {
    async find(id) {
      return (
        (await database
          .prepare(SELECT_USER_PROFILE)
          .bind(id)
          .first<UserProfile>()) ?? undefined
      );
    },
    async update(id, profile) {
      const result = await database
        .prepare(UPDATE_USER_PROFILE)
        .bind(profile.displayName, profile.phone, Date.now(), id)
        .run();
      return result.meta.changes === 1;
    },
  };
}
