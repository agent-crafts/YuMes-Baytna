import type {
  FamilyRequest,
  RequestAction,
  RequestInput,
  RequestPageResponse,
  RequestStatus,
} from '../../../../shared/contracts/requests';
import type { Pagination } from '../../../../shared/pagination';
export interface RequestRepository {
  list(
    familyId: string,
    actorId: string,
    status: RequestStatus,
    categoryId?: string,
  ): Promise<FamilyRequest[]>;
  listPage(
    familyId: string,
    actorId: string,
    status: RequestStatus,
    categoryId: string | undefined,
    pagination: Pagination,
    search: string,
  ): Promise<RequestPageResponse>;
  create(familyId: string, actorId: string, input: RequestInput): Promise<boolean>;
  createMany(familyId: string, actorId: string, inputs: RequestInput[]): Promise<boolean>;
  transition(
    familyId: string,
    actorId: string,
    requestId: string,
    action: RequestAction,
    input?: RequestInput,
  ): Promise<boolean>;
}
