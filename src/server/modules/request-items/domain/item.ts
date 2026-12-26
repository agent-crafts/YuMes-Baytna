import type { RequestItemInput } from "../../../../shared/contracts/request-items";

const units = new Set(["piece", "kg", "g", "liter", "ml", "pack", "tray", "box", "bottle", "bag", "sack", "egp"]);

export function normalizeItem(value: unknown): RequestItemInput | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const categoryId = typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  const defaultUnit = typeof body.defaultUnit === "string" ? body.defaultUnit : "";
  if (title.length < 2 || title.length > 160 || !categoryId || categoryId.length > 128 || !units.has(defaultUnit)) return null;
  return { title, categoryId, defaultUnit };
}
