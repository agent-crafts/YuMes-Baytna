import type {
  Family,
  FamilyMember,
  FamilyMembersPageResponse,
  FamilyRole,
} from "../../../../shared/contracts/families";
import type { Pagination } from "../../../../shared/pagination";
import type {
  AddMemberResult,
  FamilyMemberIdentifier,
} from "../domain/family";
export interface FamilyRepository {
  list(userId: string): Promise<Family[]>;
  members(familyId: string): Promise<FamilyMember[]>;
  membersPage(
    familyId: string,
    pagination: Pagination,
  ): Promise<FamilyMembersPageResponse>;
  create(userId: string, name: string): Promise<Omit<Family, "memberCount"> | null>;
  rename(familyId: string, actorId: string, name: string): Promise<boolean>;
  delete(familyId: string, actorId: string): Promise<boolean>;
  exists(familyId: string): Promise<boolean>;
  addMember(
    familyId: string,
    actorId: string,
    identifier: FamilyMemberIdentifier,
    role: FamilyRole,
    transferResponsibility: boolean,
  ): Promise<AddMemberResult>;
  changeRole(familyId: string, actorId: string, userId: string, role: FamilyRole, transferResponsibility: boolean): Promise<boolean>;
  removeMember(familyId: string, actorId: string, userId: string): Promise<boolean>;
}
