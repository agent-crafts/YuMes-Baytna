export type MembershipRole = 'responsible' | 'member';
export type TenantMembership = { familyId: string; role: MembershipRole };
export function isMembershipRole(value: unknown): value is MembershipRole {
  return value === 'responsible' || value === 'member';
}
