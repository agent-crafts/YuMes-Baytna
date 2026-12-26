import type {
  UpdateUserProfileRequest,
  UserProfile,
} from '../../../../shared/contracts/users';

export function normalizeUserProfile(input: UpdateUserProfileRequest): UserProfile {
  const displayName = input.displayName.trim();
  const phone = input.phone.trim();

  return {
    displayName: displayName || null,
    phone: phone || null,
  };
}
