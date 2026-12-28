export const units = [
  ["piece", "Piece", "قطعة"], ["kg", "kg", "كجم"], ["g", "g", "جرام"],
  ["liter", "Liter", "لتر"], ["pack", "Pack", "عبوة"],
  ["tray", "Tray", "طبق"], ["box", "Box", "كرتونة"], ["bottle", "Bottle", "زجاجة"], ["bag", "Bag", "كيس"], ["sack", "Sack", "شيكارة"],
  ["egp", "EGP", "جنيه"],
] as const;

export function formatRequestCategoryPath(path: string, fallback: string): string {
  try {
    const labels: unknown = JSON.parse(path);
    if (
      Array.isArray(labels) &&
      labels.length > 0 &&
      labels.every((label) => typeof label === 'string')
    ) {
      return labels.join(' › ');
    }
  } catch {
    return fallback;
  }

  return fallback;
}
