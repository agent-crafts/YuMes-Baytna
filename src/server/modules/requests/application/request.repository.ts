import type { FamilyRequest, RequestAction, RequestInput } from "../../../../shared/contracts/requests";
export interface RequestRepository {
  list(familyId: string, actorId: string): Promise<FamilyRequest[]>;
  create(familyId: string, actorId: string, input: RequestInput): Promise<boolean>;
  transition(familyId: string, actorId: string, requestId: string, action: RequestAction, input?: RequestInput): Promise<boolean>;
}
