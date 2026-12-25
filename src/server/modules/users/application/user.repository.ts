import type { AppRole } from '../../../../shared/app-role';

export interface UserMutationRepository {
  find(id: string): Promise<{ appRole: AppRole; isActive: boolean } | undefined>;
  changeRole(actorId: string, id: string, role: AppRole): Promise<boolean>;
  changeStatus(actorId: string, id: string, isActive: boolean): Promise<boolean>;
}
