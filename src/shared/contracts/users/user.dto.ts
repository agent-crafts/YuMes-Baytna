import type { PageSize } from '../../pagination';
import type { AppRole } from '../../app-role';

export type AppUser = { id: string; name: string; email: string; image: string | null; appRole: AppRole; isActive: boolean };
export type Summary = { total: number; active: number; admins: number };
export type UserPage = { users: AppUser[]; pagination: { page: number; pageSize: PageSize; totalItems: number; totalPages: number }; summary: Summary };
export type UserProfile = { displayName: string | null; phone: string | null };
export type CurrentUserResponse = {
  user: { id: string; appRole: AppRole } & UserProfile;
};

