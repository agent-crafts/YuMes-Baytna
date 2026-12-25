export function familySelectionKey(userId: string) {
  return "baytna.family.selected." + encodeURIComponent(userId);
}

export function resolveFamilySelection(
  families: readonly { id: string }[],
  preferredId: string | null,
): string | null {
  return (
    families.find((family) => family.id === preferredId)?.id ??
    families[0]?.id ??
    null
  );
}
