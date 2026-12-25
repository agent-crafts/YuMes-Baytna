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
