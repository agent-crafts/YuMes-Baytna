import type { FamilyRequest, RequestAction, RequestInput, RequestCatalogItem, RequestStatus } from "../../../../shared/contracts/requests";
export interface RequestRepository {
  catalog(familyId: string, actorId: string): Promise<RequestCatalogItem[]>;
  list(familyId: string, actorId: string, status: RequestStatus, categoryId?: string): Promise<FamilyRequest[]>;
  create(familyId: string, actorId: string, input: RequestInput): Promise<boolean>;
  transition(familyId: string, actorId: string, requestId: string, action: RequestAction, input?: RequestInput): Promise<boolean>;
}
