export type RequestStatus = "open" | "purchased";
export type FamilyRequest = {
  id: string; itemId: string; categoryId: string; title: string; quantity: number; unit: string; createdAt: number; status: RequestStatus;
  requestedById: string; requestedByName: string;
  purchasedById: string | null; purchasedByName: string | null;
};
export type RequestAction = "purchase" | "edit" | "delete";
export type RequestListResponse = { requests: FamilyRequest[] };

export type RequestInput = { itemId: string; title: string; quantity: number; unit: string };
