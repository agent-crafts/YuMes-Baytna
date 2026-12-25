import type { FamilyRequest, RequestAction } from "../../../../shared/contracts/requests";
export interface RequestRepository {
  list(familyId: string, actorId: string): Promise<FamilyRequest[]>;
  create(familyId: string, actorId: string, title: string): Promise<boolean>;
  transition(familyId: string, actorId: string, requestId: string, action: RequestAction, title?: string): Promise<boolean>;
}
