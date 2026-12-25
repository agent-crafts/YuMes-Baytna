import { Hono } from "hono";
import type { AppEnv } from "../../../env";
import { requireAuth } from "../../../core/middleware/require-auth";
import { requireTenant } from "../../../core/middleware/require-tenant";
import { requireWriteRequest } from "../../../core/middleware/require-write-request";
import { categoryRepository } from "../infrastructure/category.repository";

export const categoryRoutes = new Hono<AppEnv>();
const base = "/:familyId/request-categories";

categoryRoutes.get(base, requireAuth, requireTenant, async c => {
  const categories = await categoryRepository(c.env).list(c.get("tenant").familyId, c.get("user").id);
  return c.json({ categories });
});

async function readName(request: Request) {
  const body = await request.json().catch(() => null) as { name?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  return name.length >= 2 && name.length <= 160 ? name : null;
}

categoryRoutes.post(base, requireAuth, requireWriteRequest, requireTenant, async c => {
  if (c.get("tenant").role !== "responsible") return c.json({ error: "forbidden" }, 403);
  const name = await readName(c.req.raw);
  if (!name) return c.json({ error: "invalid_name" }, 400);
  const ok = await categoryRepository(c.env).create(c.get("tenant").familyId, c.get("user").id, name);
  return ok ? c.json({ created: true }, 201) : c.json({ error: "category_conflict" }, 409);
});

categoryRoutes.patch(base + "/:categoryId", requireAuth, requireWriteRequest, requireTenant, async c => {
  if (c.get("tenant").role !== "responsible") return c.json({ error: "forbidden" }, 403);
  const name = await readName(c.req.raw);
  if (!name) return c.json({ error: "invalid_name" }, 400);
  const categoryId = c.req.param("categoryId");
  if (!categoryId || !categoryId.trim() || categoryId.length > 128) return c.json({ error: "invalid_category" }, 400);
  const ok = await categoryRepository(c.env).rename(c.get("tenant").familyId, c.get("user").id, categoryId, name);
  return ok ? c.json({ updated: true }) : c.json({ error: "category_conflict" }, 409);
});

categoryRoutes.delete(base + "/:categoryId", requireAuth, requireWriteRequest, requireTenant, async c => {
  if (c.get("tenant").role !== "responsible") return c.json({ error: "forbidden" }, 403);
  const categoryId = c.req.param("categoryId");
  if (!categoryId || !categoryId.trim() || categoryId.length > 128) return c.json({ error: "invalid_category" }, 400);
  const ok = await categoryRepository(c.env).remove(c.get("tenant").familyId, c.get("user").id, categoryId);
  return ok ? c.json({ deleted: true }) : c.json({ error: "category_conflict" }, 409);
});
