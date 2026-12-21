export function isBrandingRevision(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{16}$/.test(value);
}

export function shouldShowBrandingNotice(installedApple: boolean, previous: string | null, current: string | undefined, arrivedFromUpdate: boolean): boolean {
  if (!installedApple || !isBrandingRevision(current)) return false;
  if (isBrandingRevision(previous)) return previous !== current;
  // An update from a release without branding metadata may include new branding.
  return arrivedFromUpdate;
}
