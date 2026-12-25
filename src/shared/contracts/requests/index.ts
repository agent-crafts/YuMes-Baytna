export type RequestStatus = "open" | "claimed" | "purchased";
export type FamilyRequest = {
  id: string; title: string; status: RequestStatus;
  requestedById: string; requestedByName: string;
  claimedById: string | null; claimedByName: string | null;
  purchasedById: string | null; purchasedByName: string | null;
};
export type RequestAction = "claim" | "release" | "purchase" | "edit" | "delete";
export type RequestListResponse = { requests: FamilyRequest[] };
