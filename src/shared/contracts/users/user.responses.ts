import type { AppRole } from '../../app-role';

export type ChangeUserRoleResponse = { id: string; appRole: AppRole };
export type ChangeUserStatusResponse = { id: string; isActive: boolean };
