import { Hono, type MiddlewareHandler } from "hono";
import type { AppEnv, Env } from "../../../env";
import { requireAuth } from "../../../core/middleware/require-auth";
import { requireTenant } from "../../../core/middleware/require-tenant";
import { requireWriteRequest } from "../../../core/middleware/require-write-request";
import { createRequestService } from "../application/request.service";
import { createD1RequestRepository } from "../infrastructure/d1-request.repository";
import type { RequestAction, RequestListResponse } from "../../../../shared/contracts/requests";

async function title(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  return body && typeof body === "object" && "title" in body ? body.title : undefined;
}
export function createRequestRoutes(deps: {
  authenticate: MiddlewareHandler<AppEnv>;
  tenant: MiddlewareHandler<AppEnv>;
  service: (env: Env) => ReturnType<typeof createRequestService>;
}) {
  const routes = new Hono<AppEnv>();
  const base = "/:familyId/requests";
  routes.get(base, deps.authenticate, deps.tenant, async c => {
    return c.json<RequestListResponse>({ requests: await deps.service(c.env).list(c.get("tenant").familyId, c.get("user").id) });
  });
  routes.post(base, deps.authenticate, requireWriteRequest, deps.tenant, async c => {
    const result = await deps.service(c.env).create(c.get("tenant").familyId, c.get("user").id, await title(c.req.raw));
    if (result === "invalid_request") return c.json({ error: result }, 400);
    if (result === "forbidden") return c.json({ error: result }, 403);
    return c.json({ created: true }, 201);
  });
  const mutate = (action: RequestAction): MiddlewareHandler<AppEnv> => async c => {
    const result = await deps.service(c.env).transition(c.get("tenant").familyId, c.get("user").id, c.req.param("requestId") ?? "", action, action === "edit" ? await title(c.req.raw) : undefined);
    if (result === "invalid_request") return c.json({ error: result }, 400);
    if (result === "request_conflict") return c.json({ error: result }, 409);
    return c.json(action === "delete" ? { deleted: true } : { updated: true });
  };
  routes.patch(base + "/:requestId", deps.authenticate, requireWriteRequest, deps.tenant, mutate("edit"));
  routes.delete(base + "/:requestId", deps.authenticate, requireWriteRequest, deps.tenant, mutate("delete"));
  for (const [path, action] of [["claim", "claim"], ["release", "release"], ["purchased", "purchase"]] as const) {
    routes.post(base + "/:requestId/" + path, deps.authenticate, requireWriteRequest, deps.tenant, mutate(action));
  }
  return routes;
}
export const requestRoutes = createRequestRoutes({
  authenticate: requireAuth, tenant: requireTenant,
  service: env => createRequestService(createD1RequestRepository(env)),
});
