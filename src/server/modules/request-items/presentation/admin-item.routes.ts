import { Hono } from 'hono';
import type {
  GlobalRequestItem,
  RequestItemInput,
} from '../../../../shared/contracts/request-items';
import type { AppEnv } from '../../../env';
import { requireAppAdmin } from '../../../core/middleware/require-app-admin';
import { requireAuth } from '../../../core/middleware/require-auth';
import { requireWriteRequest } from '../../../core/middleware/require-write-request';
import { normalizeItem } from '../domain/item';
import { globalItemRepository } from '../infrastructure/global-item.repository';

export const adminItemRoutes = new Hono<AppEnv>();
const base = '/request-items';

adminItemRoutes.use('*', requireAuth, requireAppAdmin);

adminItemRoutes.get(base, async (c) => {
  const items = await globalItemRepository(c.env).list(c.get('user').id);
  return c.json<{ items: GlobalRequestItem[] }>({ items });
});

function readInput(body: unknown): RequestItemInput | null {
  return normalizeItem(body);
}

adminItemRoutes.post(base, requireWriteRequest, async (c) => {
  const input = readInput(await c.req.json().catch(() => null));
  if (!input) return c.json({ error: 'invalid_item' }, 400);
  const created = await globalItemRepository(c.env).create(c.get('user').id, input);
  return created ? c.json({ created: true }, 201) : c.json({ error: 'item_conflict' }, 409);
});

adminItemRoutes.patch(base + '/:itemId', requireWriteRequest, async (c) => {
  const id = c.req.param('itemId');
  if (!id || !id.trim() || id.length > 128) {
    return c.json({ error: 'invalid_item' }, 400);
  }
  const input = readInput(await c.req.json().catch(() => null));
  if (!input) return c.json({ error: 'invalid_item' }, 400);
  const updated = await globalItemRepository(c.env).update(c.get('user').id, id, input);
  return updated ? c.json({ updated: true }) : c.json({ error: 'item_conflict' }, 409);
});

adminItemRoutes.delete(base + '/:itemId', requireWriteRequest, async (c) => {
  const id = c.req.param('itemId');
  if (!id || !id.trim() || id.length > 128) {
    return c.json({ error: 'invalid_item' }, 400);
  }
  const archived = await globalItemRepository(c.env).archive(c.get('user').id, id);
  return archived ? c.json({ archived: true }) : c.json({ error: 'item_conflict' }, 409);
});

adminItemRoutes.post(base + '/:itemId/restore', requireWriteRequest, async (c) => {
  const id = c.req.param('itemId');
  if (!id || !id.trim() || id.length > 128) {
    return c.json({ error: 'invalid_item' }, 400);
  }
  const restored = await globalItemRepository(c.env).restore(c.get('user').id, id);
  return restored ? c.json({ restored: true }) : c.json({ error: 'item_conflict' }, 409);
});
