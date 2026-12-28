import type { Env } from '../../../env';
import type {
  FamilyRequest,
  RequestInput,
  RequestPageResponse,
} from '../../../../shared/contracts/requests';
import type { RequestRepository } from '../application/request.repository';
import { resolvePagination, type Pagination } from '../../../../shared/pagination.ts';
import * as sql from './request.sql.ts';
export function createD1RequestRepository(env: Env): RequestRepository {
  async function writeResult(
    changes: number,
    familyId: string,
    actorId: string,
    inputs: RequestInput[],
  ) {
    if (changes === inputs.length) return 'ok' as const;
    const overflow = await env.DB.prepare(sql.REQUEST_QUANTITY_OVERFLOW)
      .bind(JSON.stringify(inputs), familyId, familyId, actorId)
      .first();
    return overflow ? ('quantity_limit' as const) : ('forbidden' as const);
  }

  return {
    async list(familyId, actorId, status, categoryId) {
      return (
        await env.DB.prepare(categoryId ? sql.LIST_REQUESTS_BY_CATEGORY : sql.LIST_REQUESTS)
          .bind(
            ...(categoryId
              ? [familyId, status, categoryId, familyId, actorId]
              : [familyId, status, familyId, actorId]),
          )
          .all<FamilyRequest>()
      ).results;
    },
    async listPage(
      familyId,
      actorId,
      status,
      categoryId,
      request,
      search,
    ): Promise<RequestPageResponse> {
      const categoryBindings = categoryId
        ? [familyId, status, categoryId, familyId, actorId]
        : [familyId, status, familyId, actorId];
      const countQuery = categoryId ? sql.COUNT_REQUESTS_BY_CATEGORY : sql.COUNT_REQUESTS;
      const listQuery = categoryId ? sql.LIST_REQUESTS_BY_CATEGORY_PAGED : sql.LIST_REQUESTS_PAGED;
      const countRow = await env.DB.prepare(countQuery)
        .bind(...categoryBindings, search, search)
        .first<{ total: number }>();
      if (!countRow) throw new Error('Unable to count family requests');

      const { offset, ...pagination } = resolvePagination(request, countRow.total);
      const requests = (
        await env.DB.prepare(listQuery)
          .bind(...categoryBindings, search, search, pagination.pageSize, offset)
          .all<FamilyRequest>()
      ).results;
      return { requests, pagination };
    },
    async create(familyId, actorId, input) {
      const result = await env.DB.prepare(sql.CREATE_LINKED_REQUEST)
        .bind(
          familyId,
          crypto.randomUUID(),
          actorId,
          input.quantity,
          input.unit,
          familyId,
          input.itemId,
          familyId,
          actorId,
        )
        .run();
      return writeResult(result.meta.changes, familyId, actorId, [input]);
    },
    async createMany(familyId, actorId, inputs) {
      const requested = inputs.map((input) => ({
        id: crypto.randomUUID(),
        itemId: input.itemId,
        quantity: input.quantity,
        unit: input.unit,
      }));
      const result = await env.DB.prepare(sql.CREATE_LINKED_REQUESTS)
        .bind(
          JSON.stringify(requested),
          familyId,
          familyId,
          actorId,
          familyId,
          actorId,
          familyId,
        )
        .run();
      return writeResult(result.meta.changes, familyId, actorId, inputs);
    },
    async transition(familyId, actorId, id, action, input) {
      const scope = [id, familyId, familyId, actorId];
      const statement = (() => {
        switch (action) {
          case 'purchase':
            return env.DB.prepare(sql.PURCHASE_REQUEST).bind(actorId, ...scope);
          case 'edit':
            if (!input) throw new Error('Missing request input');
            return env.DB.prepare(sql.EDIT_LINKED_REQUEST).bind(
              familyId,
              input.itemId,
              input.itemId,
              familyId,
              input.quantity,
              input.unit,
              input.itemId,
              input.itemId,
              input.itemId,
              familyId,
              input.itemId,
              input.itemId,
              familyId,
              input.itemId,
              input.itemId,
              familyId,
              ...scope,
              actorId,
              input.itemId,
              input.itemId,
              familyId,
            );
          case 'delete':
            return env.DB.prepare(sql.DELETE_REQUEST).bind(...scope, actorId);
        }
      })();
      return (await statement.run()).meta.changes === 1;
    },
  };
}
