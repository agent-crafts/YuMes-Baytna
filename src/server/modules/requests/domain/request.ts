import type { FamilyRequest, RequestAction } from "../../../../shared/contracts/requests";
export function normalizeTitle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const title = value.trim();
  return title.length >= 2 && title.length <= 160 ? title : null;
}
export function canPerform(request: Pick<FamilyRequest, "status" | "requestedById" | "claimedById">, actorId: string, action: RequestAction): boolean {
  switch (action) {
    case "edit": case "delete": return request.status === "open" && request.requestedById === actorId;
    case "claim": return request.status === "open";
    case "release": return request.status === "claimed" && request.claimedById === actorId;
    case "purchase": return request.status === "open" || (request.status === "claimed" && request.claimedById === actorId);
  }
}

export function normalizeInput(raw: unknown) {
  const value = typeof raw === "string" ? { title: raw, quantity: 1, unit: "piece" } : raw;
  if (!value || typeof value !== "object" || !("title" in value)) return null;
  const title = normalizeTitle(value.title);
  const quantity = "quantity" in value ? value.quantity : 1;
  const unit = "unit" in value ? value.unit : "piece";
  if (!title || typeof quantity !== "number" || !Number.isFinite(quantity) || quantity <= 0 || quantity > 999999 || typeof unit !== "string" || !["piece", "kg", "g", "liter", "ml", "pack", "tray", "box", "bottle", "bag"].includes(unit)) return null;
  return { title, quantity, unit };
}
