import type { AppRole } from '../../../../shared/app-role.ts';

export function roleChangeError(actorId: string, id: string, target: { appRole: AppRole } | undefined, role: AppRole) {
  if (actorId === id) return 'cannot_change_own_role' as const;
  if (!target) return 'user_not_found' as const;
  if (target.appRole === role) return 'role_unchanged' as const;
}

export function statusChangeError(actorId: string, id: string, target: { isActive: boolean } | undefined, isActive: boolean) {
  if (actorId === id) return 'cannot_change_own_status' as const;
  if (!target) return 'user_not_found' as const;
  if (target.isActive === isActive) return 'status_unchanged' as const;
}
