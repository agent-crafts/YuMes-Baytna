import type { AppRole } from '../../app-role';
import type { UserProfile } from './user.dto';

export type ChangeUserRoleResponse = { id: string; appRole: AppRole };
export type ChangeUserStatusResponse = { id: string; isActive: boolean };
export type UserProfileResponse = { profile: UserProfile };
