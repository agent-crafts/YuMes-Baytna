import type { Env } from "../../../env";
import type { FamilyRequest, RequestCatalogItem } from "../../../../shared/contracts/requests";
import type { RequestRepository } from "../application/request.repository";
import * as sql from "./request.sql";
export function createD1RequestRepository(env: Env): RequestRepository {
  return {
    async catalog(familyId, actorId) {
      return (await env.DB.prepare(sql.LIST_CATALOG).bind(familyId, familyId, actorId).all<RequestCatalogItem>()).results;
    },
    async list(familyId, actorId) {
      return (await env.DB.prepare(sql.LIST_REQUESTS).bind(familyId, familyId, actorId).all<FamilyRequest>()).results;
    },
    async create(familyId, actorId, input) {
      const result = await env.DB.prepare(sql.CREATE_REQUEST).bind(crypto.randomUUID(), familyId, actorId, input.title, input.quantity, input.unit, familyId, actorId).run();
      return result.meta.changes === 1;
    },
    async transition(familyId, actorId, id, action, input) {
      const scope = [id, familyId, familyId, actorId];
      const statement = (() => {
        switch (action) {
          case "claim": return env.DB.prepare(sql.CLAIM_REQUEST).bind(actorId, ...scope);
          case "release": return env.DB.prepare(sql.RELEASE_REQUEST).bind(...scope, actorId);
          case "purchase": return env.DB.prepare(sql.PURCHASE_REQUEST).bind(actorId, ...scope, actorId);
          case "edit": return env.DB.prepare(sql.EDIT_REQUEST).bind(input?.title, input?.quantity, input?.unit, ...scope, actorId);
          case "delete": return env.DB.prepare(sql.DELETE_REQUEST).bind(...scope, actorId);
        }
      })();
      return (await statement.run()).meta.changes === 1;
    },
  };
}
