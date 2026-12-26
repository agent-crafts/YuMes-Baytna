import type { AppRole } from '../../app-role';

export type ChangeUserRoleRequest = { role: AppRole };
export type ChangeUserStatusRequest = { isActive: boolean };
export type UpdateUserProfileRequest = { displayName: string; phone: string };
