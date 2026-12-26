import { Hono } from "hono";
import type { AppEnv } from "../../../env";
import { requireAuth } from "../../../core/middleware/require-auth";
import { requireTenant } from "../../../core/middleware/require-tenant";
import { requireWriteRequest } from "../../../core/middleware/require-write-request";
import type { RequestItemPageResponse } from "../../../../shared/contracts/request-items";
import { parsePagination } from "../../../../shared/pagination";
import { normalizeItem } from "../domain/item";
import { itemRepository } from "../infrastructure/item.repository";

export const itemRoutes = new Hono<AppEnv>();
const base = "/:familyId/request-items";

itemRoutes.get(base, requireAuth, requireTenant, async c => {
  const categoryId = c.req.query("categoryId")?.trim();
  if (!categoryId || categoryId.length > 128) return c.json({ error: "invalid_category" }, 400);
  const page = c.req.query("page");
  const pageSize = c.req.query("pageSize");
  const rawSearch = c.req.query("search");
  const search = rawSearch?.trim() ?? "";
  if (search.length > 160) return c.json({ error: "invalid_search" }, 400);
  if (page !== undefined || pageSize !== undefined || rawSearch !== undefined) {
    const pagination = parsePagination(page, pageSize);
    if (!pagination) return c.json({ error: "invalid_pagination" }, 400);
    const result = await itemRepository(c.env).listPage(
      c.get("tenant").familyId,
      c.get("user").id,
      categoryId,
      pagination,
      search,
    );
    return c.json<RequestItemPageResponse>(result);
  }
  const items = await itemRepository(c.env).list(c.get("tenant").familyId, c.get("user").id, categoryId);
  return c.json({ items });
});

itemRoutes.post(base, requireAuth, requireWriteRequest, requireTenant, async c => {
  if (c.get("tenant").role !== "responsible") return c.json({ error: "forbidden" }, 403);
  const input = normalizeItem(await c.req.raw.json().catch(() => null));
  if (!input) return c.json({ error: "invalid_item" }, 400);
  const ok = await itemRepository(c.env).create(c.get("tenant").familyId, c.get("user").id, input);
  return ok ? c.json({ created: true, id: ok }, 201) : c.json({ error: "item_conflict" }, 409);
});

itemRoutes.post(base + "/from-request", requireAuth, requireWriteRequest, requireTenant, async c => {
  const input = normalizeItem(await c.req.raw.json().catch(() => null));
  if (!input) return c.json({ error: "invalid_item" }, 400);
  const id = await itemRepository(c.env).create(c.get("tenant").familyId, c.get("user").id, input, true);
  return id ? c.json({ id }, 201) : c.json({ error: "item_conflict" }, 409);
});

itemRoutes.patch(base + "/:itemId", requireAuth, requireWriteRequest, requireTenant, async c => {
  if (c.get("tenant").role !== "responsible") return c.json({ error: "forbidden" }, 403);
  const input = normalizeItem(await c.req.raw.json().catch(() => null));
  if (!input) return c.json({ error: "invalid_item" }, 400);
  const itemId = c.req.param("itemId");
  if (!itemId || !itemId.trim() || itemId.length > 128) return c.json({ error: "invalid_item" }, 400);
  const ok = await itemRepository(c.env).update(c.get("tenant").familyId, c.get("user").id, itemId, input);
  return ok ? c.json({ updated: true }) : c.json({ error: "item_conflict" }, 409);
});

itemRoutes.delete(base + "/:itemId", requireAuth, requireWriteRequest, requireTenant, async c => {
  if (c.get("tenant").role !== "responsible") return c.json({ error: "forbidden" }, 403);
  const itemId = c.req.param("itemId");
  if (!itemId || !itemId.trim() || itemId.length > 128) return c.json({ error: "invalid_item" }, 400);
  const ok = await itemRepository(c.env).remove(c.get("tenant").familyId, c.get("user").id, itemId);
  return ok ? c.json({ deleted: true }) : c.json({ error: "item_conflict" }, 409);
});
