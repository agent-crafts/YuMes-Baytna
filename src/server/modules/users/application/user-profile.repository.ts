import type { UserProfile } from '../../../../shared/contracts/users';

export interface UserProfileRepository {
  find(id: string): Promise<UserProfile | undefined>;
  update(id: string, profile: UserProfile): Promise<boolean>;
}
