import type { RequestRepository } from './request.repository';
import type { RequestAction, RequestStatus } from '../../../../shared/contracts/requests';
import type { Pagination } from '../../../../shared/pagination';
import { normalizeInput, normalizeInputs } from '../domain/request.ts';
export function createRequestService(repository: RequestRepository) {
  return {
    list: (familyId: string, actorId: string, status: RequestStatus, categoryId?: string) =>
      repository.list(familyId, actorId, status, categoryId),
    listPage: (
      familyId: string,
      actorId: string,
      status: RequestStatus,
      categoryId: string | undefined,
      pagination: Pagination,
      search: string,
    ) => repository.listPage(familyId, actorId, status, categoryId, pagination, search),
    async create(familyId: string, actorId: string, raw: unknown) {
      const input = normalizeInput(raw);
      if (!input) return 'invalid_request' as const;
      return (await repository.create(familyId, actorId, input))
        ? ('ok' as const)
        : ('forbidden' as const);
    },
    async createMany(familyId: string, actorId: string, raw: unknown) {
      const inputs = normalizeInputs(raw);
      if (!inputs) return 'invalid_request' as const;
      return (await repository.createMany(familyId, actorId, inputs))
        ? ('ok' as const)
        : ('forbidden' as const);
    },
    async transition(
      familyId: string,
      actorId: string,
      id: string,
      action: RequestAction,
      raw?: unknown,
    ) {
      const input = action === 'edit' ? normalizeInput(raw) : undefined;
      if (input === null) return 'invalid_request' as const;
      return (await repository.transition(familyId, actorId, id, action, input ?? undefined))
        ? ('ok' as const)
        : ('request_conflict' as const);
    },
  };
}
