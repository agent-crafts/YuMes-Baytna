import type { MembershipRole } from "../../memberships/domain/membership";
export type FamilyRole = MembershipRole;

export type FamilyMemberIdentifier =
  | { kind: "email"; value: string }
  | { kind: "phone"; value: string };

export type AddMemberResult =
  | "added"
  | "not_found"
  | "ambiguous"
  | "conflict";

export function parseFamilyMemberIdentifier(
  input: string,
): FamilyMemberIdentifier | null {
  const value = input.trim();
  if (!value || value.length > 254) return null;

  if (value.includes("@")) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ? { kind: "email", value }
      : null;
  }

  if (!/^\+?[0-9\s().\-]+$/.test(value)) return null;
  const phone = value.replace(/\D/g, "");
  if (phone.length < 7 || phone.length > 15) return null;

  return { kind: "phone", value: phone };
}
