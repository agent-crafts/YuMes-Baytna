import { Hono } from "hono";
import type { AppEnv } from "../../../env";
import { requireAuth } from "../../../core/middleware/require-auth";
import { requireTenant } from "../../../core/middleware/require-tenant";
import { requireWriteRequest } from "../../../core/middleware/require-write-request";
import type {
  RequestItemCatalogEntry,
  RequestItemPageResponse,
  RequestItemSelectionInput,
} from "../../../../shared/contracts/request-items";
import { parsePagination } from "../../../../shared/pagination";
import { normalizeItemOverride } from "../domain/item";
import { itemRepository } from "../infrastructure/item.repository";

export const itemRoutes = new Hono<AppEnv>();
const base = "/:familyId/request-items";

function readSelection(value: unknown): RequestItemSelectionInput | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const categoryId =
    typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  const itemIds = body.itemIds;
  if (
    !categoryId ||
    categoryId.length > 128 ||
    !Array.isArray(itemIds) ||
    itemIds.length > 500 ||
    !itemIds.every(
      (id): id is string =>
        typeof id === "string" && !!id.trim() && id.length <= 128,
    )
  ) {
    return null;
  }
  return { categoryId, itemIds };
}

itemRoutes.get(base + "/catalog", requireAuth, requireTenant, async (c) => {
  const categoryId = c.req.query("categoryId")?.trim();
  if (!categoryId || categoryId.length > 128) {
    return c.json({ error: "invalid_category" }, 400);
  }
  const items = await itemRepository(c.env).selectionCatalog(
    c.get("tenant").familyId,
    c.get("user").id,
    categoryId,
  );
  return c.json<{ items: RequestItemCatalogEntry[] }>({ items });
});

itemRoutes.put(base, requireAuth, requireWriteRequest, requireTenant, async (c) => {
  if (c.get("tenant").role !== "responsible") {
    return c.json({ error: "forbidden" }, 403);
  }
  const input = readSelection(await c.req.raw.json().catch(() => null));
  if (!input) return c.json({ error: "invalid_selection" }, 400);
  const saved = await itemRepository(c.env).saveSelection(
    c.get("tenant").familyId,
    c.get("user").id,
    input.categoryId,
    input.itemIds,
  );
  return saved ? c.json({ selected: true }) : c.json({ error: "item_conflict" }, 409);
});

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

itemRoutes.patch(base + "/:itemId", requireAuth, requireWriteRequest, requireTenant, async c => {
  if (c.get("tenant").role !== "responsible") return c.json({ error: "forbidden" }, 403);
  const input = normalizeItemOverride(await c.req.raw.json().catch(() => null));
  if (!input) return c.json({ error: "invalid_item" }, 400);
  const itemId = c.req.param("itemId");
  if (!itemId || !itemId.trim() || itemId.length > 128) return c.json({ error: "invalid_item" }, 400);
  const ok = await itemRepository(c.env).update(
    c.get("tenant").familyId,
    c.get("user").id,
    itemId,
    input,
  );
  return ok ? c.json({ updated: true }) : c.json({ error: "item_conflict" }, 409);
});

itemRoutes.delete(base + "/:itemId", requireAuth, requireWriteRequest, requireTenant, async c => {
  if (c.get("tenant").role !== "responsible") return c.json({ error: "forbidden" }, 403);
  const itemId = c.req.param("itemId");
  if (!itemId || !itemId.trim() || itemId.length > 128) return c.json({ error: "invalid_item" }, 400);
  const ok = await itemRepository(c.env).remove(c.get("tenant").familyId, c.get("user").id, itemId);
  return ok ? c.json({ deleted: true }) : c.json({ error: "item_conflict" }, 409);
});
