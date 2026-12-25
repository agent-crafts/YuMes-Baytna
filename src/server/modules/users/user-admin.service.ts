import type { Env } from '../../env';
import type { AppRole } from '../../../shared/app-role';
import { changeAppRole, findAppUser } from './app-role.repository';
import { changeUserStatus } from './user-status.repository';

export async function updateUserRole(env: Env, actorId: string, id: string, role: AppRole) {
  if (id === actorId) return { ok: false, error: 'cannot_change_own_role' } as const;
  const target = await findAppUser(env, id);
  if (!target) return { ok: false, error: 'user_not_found' } as const;
  if (target.appRole === role) return { ok: false, error: 'role_unchanged' } as const;
  if (!await changeAppRole(env, actorId, id, role)) {
    return { ok: false, error: 'role_change_conflict' } as const;
  }
  return { ok: true, value: { id, appRole: role } } as const;
}

export async function updateUserStatus(env: Env, actorId: string, id: string, isActive: boolean) {
  if (id === actorId) return { ok: false, error: 'cannot_change_own_status' } as const;
  const target = await findAppUser(env, id);
  if (!target) return { ok: false, error: 'user_not_found' } as const;
  if (target.isActive === isActive) return { ok: false, error: 'status_unchanged' } as const;
  if (!await changeUserStatus(env, actorId, id, isActive)) {
    return { ok: false, error: 'status_change_conflict' } as const;
  }
  return { ok: true, value: { id, isActive } } as const;
}
