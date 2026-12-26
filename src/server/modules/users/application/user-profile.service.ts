import type {
  UpdateUserProfileRequest,
  UserProfile,
} from '../../../../shared/contracts/users';
import { normalizeUserProfile } from '../domain/user-profile.policy';
import type { UserProfileRepository } from './user-profile.repository';

export function createUserProfileService(repository: UserProfileRepository) {
  return {
    get: (id: string) => repository.find(id),
    async update(
      id: string,
      input: UpdateUserProfileRequest,
    ): Promise<UserProfile | undefined> {
      const profile = normalizeUserProfile(input);
      return await repository.update(id, profile) ? profile : undefined;
    },
  };
}
