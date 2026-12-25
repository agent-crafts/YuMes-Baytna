import type { FamilyRole } from "../domain/family";

export { requireWriteRequest } from "../../../core/middleware/require-write-request";

export function field(body: unknown, key: string): unknown {
  return body && typeof body === "object" && !Array.isArray(body) && key in body
    ? (body as Record<string, unknown>)[key]
    : undefined;
}

export function familyName(value: unknown) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length >= 2 && name.length <= 80 ? name : null;
}

export function isFamilyRole(value: unknown): value is FamilyRole {
  return value === "responsible" || value === "member";
}

