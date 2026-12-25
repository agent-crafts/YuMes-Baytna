import type { Family, FamilyMember, FamilyRole } from "../../../../shared/contracts/families";
export interface FamilyRepository {
  list(userId: string): Promise<Family[]>;
  members(familyId: string): Promise<FamilyMember[]>;
  create(userId: string, name: string): Promise<Omit<Family, "memberCount"> | null>;
  rename(familyId: string, actorId: string, name: string): Promise<boolean>;
  delete(familyId: string, actorId: string): Promise<boolean>;
  exists(familyId: string): Promise<boolean>;
  addMember(familyId: string, actorId: string, email: string, role: FamilyRole): Promise<boolean>;
  changeRole(familyId: string, actorId: string, userId: string, role: FamilyRole): Promise<boolean>;
  removeMember(familyId: string, actorId: string, userId: string): Promise<boolean>;
}
