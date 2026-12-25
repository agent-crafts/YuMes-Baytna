import type { FamilyRequest, RequestAction } from "../../../../shared/contracts/requests";
export function normalizeTitle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const title = value.trim();
  return title.length >= 2 && title.length <= 160 ? title : null;
}
export function canPerform(request: Pick<FamilyRequest, "status" | "requestedById">, actorId: string, action: RequestAction): boolean {
  switch (action) {
    case "edit": case "delete": return request.status === "open" && request.requestedById === actorId;
    case "purchase": return request.status === "open";
  }
}

export function normalizeInput(raw: unknown) {
  const value = typeof raw === "string" ? { title: raw, quantity: 1, unit: "piece" } : raw;
  if (!value || typeof value !== "object" || !("title" in value)) return null;
  const title = normalizeTitle(value.title);
  const quantity = "quantity" in value ? value.quantity : 1;
  const unit = "unit" in value ? value.unit : "piece";
  if (!title || typeof quantity !== "number" || !Number.isFinite(quantity) || quantity <= 0 || quantity > 999999 || typeof unit !== "string" || !["piece", "kg", "g", "liter", "ml", "pack", "tray", "box", "bottle", "bag", "sack"].includes(unit)) return null;
  const itemId = "itemId" in value ? value.itemId : undefined;
  if (itemId !== undefined && (typeof itemId !== "string" || !itemId.trim() || itemId.length > 128)) return null;
  return { title, quantity, unit, ...(typeof itemId === "string" ? { itemId } : {}) };
}
