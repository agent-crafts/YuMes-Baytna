export type RequestStatus = "open" | "purchased";
export type FamilyRequest = {
  id: string; itemId?: string | null; categoryId?: string | null; title: string; quantity: number; unit: string; createdAt: number; status: RequestStatus;
  requestedById: string; requestedByName: string;
  purchasedById: string | null; purchasedByName: string | null;
};
export type RequestAction = "purchase" | "edit" | "delete";
export type RequestCatalogItem = { title: string; unit: string };
export type RequestListResponse = { requests: FamilyRequest[]; catalog: RequestCatalogItem[] };

export type RequestInput = { itemId?: string; title: string; quantity: number; unit: string };
