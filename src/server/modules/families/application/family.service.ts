import type { FamilyRepository } from "./family.repository";
import { deleteFamilyWithRetry } from "./family-management.service";
export function createFamilyService(repository: FamilyRepository) {
  return {
    list: repository.list,
    members: repository.members,
    membersPage: repository.membersPage,
    create: repository.create,
    rename: repository.rename,
    delete: (familyId: string, actorId: string) => deleteFamilyWithRetry(repository, familyId, actorId),
    addMember: repository.addMember,
    changeRole: repository.changeRole,
    removeMember: repository.removeMember,
  };
}
