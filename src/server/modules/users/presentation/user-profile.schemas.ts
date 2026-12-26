import type { UpdateUserProfileRequest } from '../../../../shared/contracts/users';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseUserProfileRequest(
  value: unknown,
): UpdateUserProfileRequest | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.displayName !== 'string' ||
    typeof value.phone !== 'string'
  ) {
    return null;
  }

  const displayName = value.displayName.trim();
  const phone = value.phone.trim();
  if (displayName.length > 80 || phone.length > 32) return null;

  return { displayName, phone };
}
