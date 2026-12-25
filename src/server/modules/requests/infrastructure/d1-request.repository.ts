import type { Env } from "../../../env";
import type { FamilyRequest, RequestCatalogItem } from "../../../../shared/contracts/requests";
import type { RequestRepository } from "../application/request.repository";
import * as sql from "./request.sql";
export function createD1RequestRepository(env: Env): RequestRepository {
  return {
    async catalog(familyId, actorId) {
      return (await env.DB.prepare(sql.LIST_CATALOG).bind(familyId, familyId, actorId).all<RequestCatalogItem>()).results;
    },
    async list(familyId, actorId, status, categoryId) {
      return (await env.DB.prepare(categoryId ? sql.LIST_REQUESTS_BY_CATEGORY : sql.LIST_REQUESTS).bind(...(categoryId ? [familyId, status, categoryId, familyId, actorId] : [familyId, status, familyId, actorId])).all<FamilyRequest>()).results;
    },
    async create(familyId, actorId, input) {
      if (input.itemId) {
        const result = await env.DB.prepare(sql.CREATE_LINKED_REQUEST).bind(crypto.randomUUID(), actorId, input.quantity, input.unit, familyId, input.itemId, familyId, actorId).run();
        return result.meta.changes === 1;
      }
      const result = await env.DB.prepare(sql.CREATE_REQUEST).bind(crypto.randomUUID(), familyId, actorId, input.title, input.quantity, input.unit, familyId, actorId).run();
      return result.meta.changes === 1;
    },
    async transition(familyId, actorId, id, action, input) {
      const scope = [id, familyId, familyId, actorId];
      const statement = (() => {
        switch (action) {
          case "purchase": return env.DB.prepare(sql.PURCHASE_REQUEST).bind(actorId, ...scope);
          case "edit":
          if (input?.itemId) return env.DB.prepare(sql.EDIT_LINKED_REQUEST).bind(input.itemId, familyId, input.quantity, input.unit, input.itemId, ...scope, actorId, input.itemId, familyId);
          return env.DB.prepare(sql.EDIT_REQUEST).bind(input?.title, input?.quantity, input?.unit, input?.title, ...scope, actorId);
          case "delete": return env.DB.prepare(sql.DELETE_REQUEST).bind(...scope, actorId);
        }
      })();
      return (await statement.run()).meta.changes === 1;
    },
  };
}
