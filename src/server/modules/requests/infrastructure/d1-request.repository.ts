import type { Env } from "../../../env";
import type { FamilyRequest } from "../../../../shared/contracts/requests";
import type { RequestRepository } from "../application/request.repository";
import * as sql from "./request.sql";
export function createD1RequestRepository(env: Env): RequestRepository {
  return {
    async list(familyId, actorId, status, categoryId) {
      return (await env.DB.prepare(categoryId ? sql.LIST_REQUESTS_BY_CATEGORY : sql.LIST_REQUESTS).bind(...(categoryId ? [familyId, status, categoryId, familyId, actorId] : [familyId, status, familyId, actorId])).all<FamilyRequest>()).results;
    },
    async create(familyId, actorId, input) {
        const result = await env.DB.prepare(sql.CREATE_LINKED_REQUEST).bind(crypto.randomUUID(), actorId, input.quantity, input.unit, familyId, input.itemId, familyId, actorId).run();
        return result.meta.changes === 1;
    },
    async transition(familyId, actorId, id, action, input) {
      const scope = [id, familyId, familyId, actorId];
      const statement = (() => {
        switch (action) {
          case "purchase": return env.DB.prepare(sql.PURCHASE_REQUEST).bind(actorId, ...scope);
          case "edit":
          if (!input) throw new Error("Missing request input");
          return env.DB.prepare(sql.EDIT_LINKED_REQUEST).bind(input.itemId, input.itemId, familyId, input.quantity, input.unit, input.itemId, ...scope, actorId, input.itemId, familyId);
          case "delete": return env.DB.prepare(sql.DELETE_REQUEST).bind(...scope, actorId);
        }
      })();
      return (await statement.run()).meta.changes === 1;
    },
  };
}
