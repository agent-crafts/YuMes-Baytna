import type { PageSize } from '../../../shared/pagination';
import type { AppRole } from '../../../shared/app-role';

export type AppUser = { id: string; name: string; email: string; image: string | null; appRole: AppRole; isActive: boolean };
export type Summary = { total: number; active: number; admins: number };
export type UserPage = { users: AppUser[]; pagination: { page: number; pageSize: PageSize; totalItems: number; totalPages: number }; summary: Summary };

