import { isMembershipRole, type TenantMembership } from '../domain/membership.ts';

export type MembershipLookup = (familyId: string, userId: string) => Promise<{ role: unknown } | undefined>;
export type MembershipAccess =
  | { ok: true; tenant: TenantMembership }
  | { ok: false; error: 'family_id_required' | 'forbidden' };

export async function authorizeMembership(familyId: string | undefined, userId: string, find: MembershipLookup): Promise<MembershipAccess> {
  if (!familyId) return { ok: false, error: 'family_id_required' };
  const membership = await find(familyId, userId);
  if (!membership || !isMembershipRole(membership.role)) return { ok: false, error: 'forbidden' };
  return { ok: true, tenant: { familyId, role: membership.role } };
}
