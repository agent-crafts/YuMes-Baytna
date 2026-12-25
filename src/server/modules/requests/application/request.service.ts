import type { RequestRepository } from "./request.repository";
import type { RequestAction } from "../../../../shared/contracts/requests";
import { normalizeTitle } from "../domain/request.ts";
export function createRequestService(repository: RequestRepository) {
  return {
    list: (familyId: string, actorId: string) => repository.list(familyId, actorId),
    async create(familyId: string, actorId: string, raw: unknown) {
      const title = normalizeTitle(raw);
      if (!title) return "invalid_request" as const;
      return await repository.create(familyId, actorId, title) ? "ok" as const : "forbidden" as const;
    },
    async transition(familyId: string, actorId: string, id: string, action: RequestAction, raw?: unknown) {
      const title = action === "edit" ? normalizeTitle(raw) : undefined;
      if (title === null) return "invalid_request" as const;
      return await repository.transition(familyId, actorId, id, action, title) ? "ok" as const : "request_conflict" as const;
    },
  };
}
