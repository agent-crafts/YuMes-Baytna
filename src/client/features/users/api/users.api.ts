import type { ChangeUserRoleRequest, ChangeUserStatusRequest } from '../../../../shared/contracts/users';
import type { PageSize } from '../../../../shared/pagination';
import type { UserPage } from '../users.types';

export async function fetchUsers(filters: { search: string; role: string; status: string }, page: number, pageSize: PageSize, signal?: AbortSignal): Promise<UserPage> {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  if (filters.search.trim()) params.set('search', filters.search.trim());
  if (filters.role !== 'all') params.set('role', filters.role);
  if (filters.status !== 'all') params.set('active', filters.status);
  const response = await fetch('/api/admin/users?' + params.toString(), { credentials: 'same-origin', signal });
  if (!response.ok) throw new Error('Unable to load users');
  return response.json() as Promise<UserPage>;
}

export async function patchUser(id: string, path: '/role', body: ChangeUserRoleRequest): Promise<void>;
export async function patchUser(id: string, path: '/active', body: ChangeUserStatusRequest): Promise<void>;
export async function patchUser(id: string, path: '/role' | '/active', body: ChangeUserRoleRequest | ChangeUserStatusRequest) {
  const response = await fetch('/api/admin/users/' + encodeURIComponent(id) + path, {
    method: 'PATCH', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('Unable to save change');
}
