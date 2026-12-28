import { Hono } from 'hono';
import type {
  GlobalRequestCategory,
  GlobalRequestCategoryInput,
} from '../../../../shared/contracts/request-categories';
import { isCategoryIconKey } from '../../../../shared/contracts/request-categories';
import type { AppEnv } from '../../../env';
import { requireAppAdmin } from '../../../core/middleware/require-app-admin';
import { requireAuth } from '../../../core/middleware/require-auth';
import { requireWriteRequest } from '../../../core/middleware/require-write-request';
import { normalizeCategoryName } from '../domain/category';
import { globalCategoryRepository } from '../infrastructure/global-category.repository';

export const adminCategoryRoutes = new Hono<AppEnv>();
const base = '/request-categories';

adminCategoryRoutes.use('*', requireAuth, requireAppAdmin);

adminCategoryRoutes.get(base, async (c) => {
  const categories = await globalCategoryRepository(c.env).list(c.get('user').id);
  return c.json<{ categories: GlobalRequestCategory[] }>({ categories });
});

function readInput(body: unknown): GlobalRequestCategoryInput | null {
  if (!body || typeof body !== 'object' || !('name' in body)) return null;
  const name = normalizeCategoryName(body.name);
  const rawIconKey = 'iconKey' in body ? body.iconKey : 'general';
  if (!name || !isCategoryIconKey(rawIconKey)) return null;
  return { name, iconKey: rawIconKey };
}

adminCategoryRoutes.post(base, requireWriteRequest, async (c) => {
  const input = readInput(await c.req.json().catch(() => null));
  if (!input) return c.json({ error: 'invalid_category' }, 400);
  const created = await globalCategoryRepository(c.env).create(
    c.get('user').id,
    input.name,
    input.iconKey,
  );
  return created ? c.json({ created: true }, 201) : c.json({ error: 'category_conflict' }, 409);
});

adminCategoryRoutes.patch(base + '/:categoryId', requireWriteRequest, async (c) => {
  const id = c.req.param('categoryId');
  if (!id || !id.trim() || id.length > 128) {
    return c.json({ error: 'invalid_category' }, 400);
  }
  const input = readInput(await c.req.json().catch(() => null));
  if (!input) return c.json({ error: 'invalid_category' }, 400);
  const updated = await globalCategoryRepository(c.env).update(
    c.get('user').id,
    id,
    input.name,
    input.iconKey,
  );
  return updated ? c.json({ updated: true }) : c.json({ error: 'category_conflict' }, 409);
});

adminCategoryRoutes.delete(base + '/:categoryId', requireWriteRequest, async (c) => {
  const id = c.req.param('categoryId');
  if (!id || !id.trim() || id.length > 128) {
    return c.json({ error: 'invalid_category' }, 400);
  }
  const archived = await globalCategoryRepository(c.env).archive(c.get('user').id, id);
  return archived ? c.json({ archived: true }) : c.json({ error: 'category_conflict' }, 409);
});

adminCategoryRoutes.post(base + '/:categoryId/restore', requireWriteRequest, async (c) => {
  const id = c.req.param('categoryId');
  if (!id || !id.trim() || id.length > 128) {
    return c.json({ error: 'invalid_category' }, 400);
  }
  const restored = await globalCategoryRepository(c.env).restore(c.get('user').id, id);
  return restored ? c.json({ restored: true }) : c.json({ error: 'category_conflict' }, 409);
});
