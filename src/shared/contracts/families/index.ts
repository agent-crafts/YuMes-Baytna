import type { PaginationMetadata } from "../../pagination";

export type FamilyRole = "responsible" | "member";
export type Family = { id: string; name: string; role: FamilyRole; memberCount: number };
export type FamilyMember = { userId: string; name: string; role: FamilyRole };
export type FamilyListResponse = { families: Family[] };
export type FamilyMembersResponse = { members: FamilyMember[] };
export type FamilyMembersPageResponse = {
  members: FamilyMember[];
  responsibleCount: number;
  pagination: PaginationMetadata;
};
export type CreateFamilyResponse = { family: Omit<Family, "memberCount"> };
export type RenameFamilyResponse = { family: { id: string; name: string } };
export type DeleteFamilyResponse = { deleted: boolean };
export type AddMemberRequest = {
  identifier: string;
  role: FamilyRole;
  transferResponsibility: boolean;
};
export type ChangeMemberRoleRequest = {
  role: FamilyRole;
  transferResponsibility: boolean;
};
export type AddMemberResponse = { added: boolean };
export type ChangeMemberResponse = { updated: boolean };
export type RemoveMemberResponse = { removed: boolean };
