import { Hono } from 'hono';
import type { AppEnv } from '../../../env';
import { requireAuth } from '../../../core/middleware/require-auth';
import { requireTenant } from '../../../core/middleware/require-tenant';
import { requireWriteRequest } from '../../../core/middleware/require-write-request';
import { requireRole } from '../../../core/middleware/require-role';
import { categoryRepository } from '../infrastructure/category.repository';
import { normalizeCategoryName } from '../domain/category';
import type { RequestCategorySelectionInput } from '../../../../shared/contracts/request-categories';

export const categoryRoutes = new Hono<AppEnv>();
const base = '/:familyId/request-categories';

categoryRoutes.get(base, requireAuth, requireTenant, async (c) => {
  const categories = await categoryRepository(c.env).list(
    c.get('tenant').familyId,
    c.get('user').id,
  );
  return c.json({ categories });
});

categoryRoutes.get(base + '/catalog', requireAuth, requireTenant, async (c) => {
  const categories = await categoryRepository(c.env).selectionCatalog(
    c.get('tenant').familyId,
    c.get('user').id,
  );
  return c.json({ categories });
});

function readSelectionInput(body: unknown): RequestCategorySelectionInput | null {
  if (!body || typeof body !== 'object' || !('categoryIds' in body)) return null;
  const rawCategoryIds = body.categoryIds;
  if (!Array.isArray(rawCategoryIds)) return null;

  const categoryIds: string[] = [];
  for (const categoryId of rawCategoryIds) {
    if (typeof categoryId !== 'string' || !categoryId.trim() || categoryId.length > 128) {
      return null;
    }
    categoryIds.push(categoryId);
  }
  if (new Set(categoryIds).size !== categoryIds.length) return null;
  return { categoryIds };
}

categoryRoutes.put(
  base,
  requireAuth,
  requireWriteRequest,
  requireTenant,
  requireRole('responsible'),
  async (c) => {
    const input = readSelectionInput(await c.req.json().catch(() => null));
    if (!input) return c.json({ error: 'invalid_category_selection' }, 400);
    const ok = await categoryRepository(c.env).saveSelection(
      c.get('tenant').familyId,
      c.get('user').id,
      input.categoryIds,
    );
    return ok ? c.json({ selected: true }) : c.json({ error: 'category_conflict' }, 409);
  },
);

categoryRoutes.put(
  base + '/:categoryId',
  requireAuth,
  requireWriteRequest,
  requireTenant,
  requireRole('responsible'),
  async (c) => {
    const categoryId = c.req.param('categoryId');
    if (!categoryId || !categoryId.trim() || categoryId.length > 128) {
      return c.json({ error: 'invalid_category' }, 400);
    }
    const ok = await categoryRepository(c.env).select(
      c.get('tenant').familyId,
      c.get('user').id,
      categoryId,
    );
    return ok ? c.json({ selected: true }) : c.json({ error: 'category_conflict' }, 409);
  },
);

categoryRoutes.patch(
  base + '/:categoryId',
  requireAuth,
  requireWriteRequest,
  requireTenant,
  requireRole('responsible'),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const name = normalizeCategoryName(
      body && typeof body === 'object' && 'name' in body ? body.name : undefined,
    );
    if (!name) return c.json({ error: 'invalid_name' }, 400);
    const categoryId = c.req.param('categoryId');
    if (!categoryId || !categoryId.trim() || categoryId.length > 128) {
      return c.json({ error: 'invalid_category' }, 400);
    }
    const ok = await categoryRepository(c.env).rename(
      c.get('tenant').familyId,
      c.get('user').id,
      categoryId,
      name,
    );
    return ok ? c.json({ updated: true }) : c.json({ error: 'category_conflict' }, 409);
  },
);

categoryRoutes.delete(
  base + '/:categoryId',
  requireAuth,
  requireWriteRequest,
  requireTenant,
  requireRole('responsible'),
  async (c) => {
    const categoryId = c.req.param('categoryId');
    if (!categoryId || !categoryId.trim() || categoryId.length > 128) {
      return c.json({ error: 'invalid_category' }, 400);
    }
    const ok = await categoryRepository(c.env).remove(
      c.get('tenant').familyId,
      c.get('user').id,
      categoryId,
    );
    return ok ? c.json({ selected: false }) : c.json({ error: 'category_conflict' }, 409);
  },
);
