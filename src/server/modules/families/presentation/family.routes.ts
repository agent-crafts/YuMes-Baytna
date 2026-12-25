import { Hono } from "hono";
import { requireWriteRequest, field, familyName, isFamilyRole } from "./family.schemas";
import { familyService } from "../infrastructure/family.factory";
import type { AppEnv } from "../../../env";
import { requireAuth } from "../../../core/middleware/require-auth";
import { requireTenant } from "../../../core/middleware/require-tenant";
import { requireRole } from "../../../core/middleware/require-role";

export const familyRoutes = new Hono<AppEnv>();

familyRoutes.use("*", requireAuth);

familyRoutes.get("/", async (c) => {
  return c.json({ families: await familyService(c.env).list(c.get("user").id) });
});

familyRoutes.post("/", requireWriteRequest, async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  const name = familyName(field(body, "name"));
  if (!name) return c.json({ error: "invalid_family_name" }, 400);
  const family = await familyService(c.env).create(c.get("user").id, name);
  if (!family) return c.json({ error: "forbidden" }, 403);
  return c.json({ family }, 201);
});

familyRoutes.get("/:familyId/members", requireTenant, async (c) => {
  return c.json({
    members: await familyService(c.env).members(c.get("tenant").familyId),
  });
});

familyRoutes.patch(
  "/:familyId",
  requireWriteRequest,
  requireTenant,
  requireRole("responsible"),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const name = familyName(field(body, "name"));
    if (!name) return c.json({ error: "invalid_family_name" }, 400);
    const { familyId } = c.get("tenant");
    if (!(await familyService(c.env).rename(familyId, c.get("user").id, name))) {
      return c.json({ error: "family_change_conflict" }, 409);
    }
    return c.json({ family: { id: familyId, name } });
  },
);

familyRoutes.delete(
  "/:familyId",
  requireWriteRequest,
  requireTenant,
  requireRole("responsible"),
  async (c) => {
    const { familyId } = c.get("tenant");
    const actorId = c.get("user").id;
    const deleted = await familyService(c.env).delete(familyId, actorId);
    if (!deleted) {
      return c.json({ error: "family_change_conflict" }, 409);
    }
    return c.json({ deleted: true });
  },
);

familyRoutes.post(
  "/:familyId/members",
  requireWriteRequest,
  requireTenant,
  requireRole("responsible"),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const rawEmail = field(body, "email");
    const email = typeof rawEmail === "string" ? rawEmail.trim() : "";
    const role = field(body, "role") ?? "member";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return c.json({ error: "invalid_email" }, 400);
    }
    if (!isFamilyRole(role)) return c.json({ error: "invalid_role" }, 400);
    if (
      !(await familyService(c.env).addMember(
        c.get("tenant").familyId,
        c.get("user").id,
        email,
        role,
      ))
    ) {
      return c.json({ error: "member_add_conflict" }, 409);
    }
    return c.json({ added: true }, 201);
  },
);

familyRoutes.patch(
  "/:familyId/members/:userId",
  requireWriteRequest,
  requireTenant,
  requireRole("responsible"),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const role = field(body, "role");
    if (!isFamilyRole(role)) return c.json({ error: "invalid_role" }, 400);
    if (
      !(await familyService(c.env).changeRole(
        c.get("tenant").familyId,
        c.get("user").id,
        c.req.param("userId"),
        role,
      ))
    ) {
      return c.json({ error: "member_change_conflict" }, 409);
    }
    return c.json({ updated: true });
  },
);

familyRoutes.delete(
  "/:familyId/members/:userId",
  requireWriteRequest,
  requireTenant,
  requireRole("responsible"),
  async (c) => {
    if (
      !(await familyService(c.env).removeMember(
        c.get("tenant").familyId,
        c.get("user").id,
        c.req.param("userId"),
      ))
    ) {
      return c.json({ error: "member_remove_conflict" }, 409);
    }
    return c.json({ removed: true });
  },
);
