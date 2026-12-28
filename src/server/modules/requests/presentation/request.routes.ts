import { Hono, type MiddlewareHandler } from 'hono';
import type { AppEnv, Env } from '../../../env';
import { requireAuth } from '../../../core/middleware/require-auth';
import { requireTenant } from '../../../core/middleware/require-tenant';
import { requireWriteRequest } from '../../../core/middleware/require-write-request';
import { createRequestService } from '../application/request.service';
import { createD1RequestRepository } from '../infrastructure/d1-request.repository';
import type {
  RequestAction,
  RequestListResponse,
  RequestPageResponse,
} from '../../../../shared/contracts/requests';
import { parsePagination } from '../../../../shared/pagination';

async function input(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  return body;
}
export function createRequestRoutes(deps: {
  authenticate: MiddlewareHandler<AppEnv>;
  tenant: MiddlewareHandler<AppEnv>;
  service: (env: Env) => ReturnType<typeof createRequestService>;
}) {
  const routes = new Hono<AppEnv>();
  const base = '/:familyId/requests';
  routes.get(base, deps.authenticate, deps.tenant, async (c) => {
    const service = deps.service(c.env);
    const family = c.get('tenant').familyId;
    const actor = c.get('user').id;
    const status = c.req.query('status') ?? 'open';
    if (status !== 'open' && status !== 'purchased')
      return c.json({ error: 'invalid_status' }, 400);
    const categoryId = c.req.query('categoryId');
    if (categoryId !== undefined && (!categoryId.trim() || categoryId.length > 128))
      return c.json({ error: 'invalid_category' }, 400);
    const page = c.req.query('page');
    const pageSize = c.req.query('pageSize');
    const rawSearch = c.req.query('search');
    const search = rawSearch?.trim() ?? '';
    if (search.length > 200) return c.json({ error: 'invalid_search' }, 400);
    if (page !== undefined || pageSize !== undefined || rawSearch !== undefined) {
      const pagination = parsePagination(page, pageSize);
      if (!pagination) return c.json({ error: 'invalid_pagination' }, 400);
      const result = await service.listPage(family, actor, status, categoryId, pagination, search);
      return c.json<RequestPageResponse>(result);
    }
    const requests = await service.list(family, actor, status, categoryId);
    return c.json<RequestListResponse>({ requests });
  });
  routes.post(base, deps.authenticate, requireWriteRequest, deps.tenant, async (c) => {
    const result = await deps
      .service(c.env)
      .create(c.get('tenant').familyId, c.get('user').id, await input(c.req.raw));
    if (result === 'invalid_request') return c.json({ error: result }, 400);
    if (result === 'forbidden') return c.json({ error: result }, 403);
    if (result === 'quantity_limit') return c.json({ error: result }, 409);
    return c.json({ created: true }, 201);
  });
  routes.post(base + '/batch', deps.authenticate, requireWriteRequest, deps.tenant, async (c) => {
    const result = await deps
      .service(c.env)
      .createMany(c.get('tenant').familyId, c.get('user').id, await input(c.req.raw));
    if (result === 'invalid_request') return c.json({ error: result }, 400);
    if (result === 'forbidden') return c.json({ error: result }, 403);
    if (result === 'quantity_limit') return c.json({ error: result }, 409);
    return c.json({ created: true }, 201);
  });
  const mutate =
    (action: RequestAction): MiddlewareHandler<AppEnv> =>
    async (c) => {
      const result = await deps
        .service(c.env)
        .transition(
          c.get('tenant').familyId,
          c.get('user').id,
          c.req.param('requestId') ?? '',
          action,
          action === 'edit' ? await input(c.req.raw) : undefined,
        );
      if (result === 'invalid_request') return c.json({ error: result }, 400);
      if (result === 'request_conflict') return c.json({ error: result }, 409);
      return c.json(action === 'delete' ? { deleted: true } : { updated: true });
    };
  routes.patch(
    base + '/:requestId',
    deps.authenticate,
    requireWriteRequest,
    deps.tenant,
    mutate('edit'),
  );
  routes.delete(
    base + '/:requestId',
    deps.authenticate,
    requireWriteRequest,
    deps.tenant,
    mutate('delete'),
  );
  routes.post(
    base + '/:requestId/purchased',
    deps.authenticate,
    requireWriteRequest,
    deps.tenant,
    mutate('purchase'),
  );
  return routes;
}
export const requestRoutes = createRequestRoutes({
  authenticate: requireAuth,
  tenant: requireTenant,
  service: (env) => createRequestService(createD1RequestRepository(env)),
});
