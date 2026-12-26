export function formatUserDisplayName(user: {
  displayName?: string | null;
  name: string;
}): string {
  const name = user.displayName?.trim() || user.name.trim();

  return name.replace(
    /(^|[\s'’\-])(\p{L})/gu,
    (_match, separator: string, initial: string) =>
      separator + initial.toUpperCase(),
  );
}
