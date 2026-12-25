import type { AppRole } from '../../../../shared/app-role.ts';
import type { UserMutationRepository } from './user.repository.ts';
import { roleChangeError, statusChangeError } from '../domain/user.policy.ts';

export function createUserAdminService(repository: UserMutationRepository) {
  return {
    async updateUserRole(actorId: string, id: string, role: AppRole) {
      const target = actorId === id ? undefined : await repository.find(id);
      const error = roleChangeError(actorId, id, target, role);
      if (error) return { ok: false, error } as const;
      if (!await repository.changeRole(actorId, id, role)) {
        return { ok: false, error: 'role_change_conflict' } as const;
      }
      return { ok: true, value: { id, appRole: role } } as const;
    },
    async updateUserStatus(actorId: string, id: string, isActive: boolean) {
      const target = actorId === id ? undefined : await repository.find(id);
      const error = statusChangeError(actorId, id, target, isActive);
      if (error) return { ok: false, error } as const;
      if (!await repository.changeStatus(actorId, id, isActive)) {
        return { ok: false, error: 'status_change_conflict' } as const;
      }
      return { ok: true, value: { id, isActive } } as const;
    },
  };
}
