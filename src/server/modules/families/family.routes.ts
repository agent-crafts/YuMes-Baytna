import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../../env";
import { requireAuth } from "../../core/middleware/require-auth";
import { requireTenant } from "../../core/middleware/require-tenant";
import { requireRole } from "../../core/middleware/require-role";
import { listUserFamilies } from "./family.repository";
import { listMembers } from "../memberships/membership.repository";
import {
  addFamilyMember,
  changeFamilyRole,
  createFamily,
  deleteFamily,
  familyExists,
  removeFamilyMember,
  renameFamily,
  type FamilyRole,
} from "./family-management.repository";

export const familyRoutes = new Hono<AppEnv>();

// Browser mutations must originate from this application. JSON also prevents
// simple cross-site form submissions to the POST and PATCH endpoints.
const requireWriteRequest = createMiddleware<AppEnv>(async (c, next) => {
  const origin = c.req.header("Origin");
  if (origin && origin !== new URL(c.req.url).origin)
    return c.json({ error: "forbidden" }, 403);
  if (
    c.req.method !== "DELETE" &&
    c.req.header("Content-Type")?.split(";")[0].trim().toLowerCase() !==
      "application/json"
  ) {
    return c.json({ error: "json_required" }, 415);
  }
  await next();
});

function field(body: unknown, key: string): unknown {
  return body && typeof body === "object" && !Array.isArray(body) && key in body
    ? (body as Record<string, unknown>)[key]
    : undefined;
}

function familyName(value: unknown) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length >= 2 && name.length <= 80 ? name : null;
}

function isFamilyRole(value: unknown): value is FamilyRole {
  return value === "responsible" || value === "member";
}

familyRoutes.use("*", requireAuth);

familyRoutes.get("/", async (c) => {
  return c.json({ families: await listUserFamilies(c.env, c.get("user").id) });
});

familyRoutes.post("/", requireWriteRequest, async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  const name = familyName(field(body, "name"));
  if (!name) return c.json({ error: "invalid_family_name" }, 400);
  const family = await createFamily(c.env, c.get("user").id, name);
  if (!family) return c.json({ error: "forbidden" }, 403);
  return c.json({ family }, 201);
});

familyRoutes.get("/:familyId/members", requireTenant, async (c) => {
  return c.json({
    members: await listMembers(c.env, c.get("tenant").familyId),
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
    if (!(await renameFamily(c.env, familyId, c.get("user").id, name))) {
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
    let deleted = await deleteFamily(c.env, familyId, actorId);
    if (!deleted && (await familyExists(c.env, familyId))) {
      deleted = await deleteFamily(c.env, familyId, actorId);
    }
    if (!deleted && (await familyExists(c.env, familyId))) {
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
      !(await addFamilyMember(
        c.env,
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
      !(await changeFamilyRole(
        c.env,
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
      !(await removeFamilyMember(
        c.env,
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

familyRoutes.get("/:familyId/requests", requireTenant, async (c) => {
  const result = await c.env.DB.prepare(`
    SELECT r.id, r.title, r.status, r.requested_by AS requestedById, requester.name AS requestedByName,
      claimer.name AS claimedByName
    FROM family_request r
    JOIN "user" requester ON requester.id = r.requested_by
    LEFT JOIN "user" claimer ON claimer.id = r.claimed_by
    WHERE r.family_id = ? ORDER BY r.created_at DESC
  `).bind(c.get("tenant").familyId).all();
  return c.json({ requests: result.results });
});
familyRoutes.post("/:familyId/requests", requireWriteRequest, requireTenant, async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  const raw = field(body, "title");
  const title = typeof raw === "string" ? raw.trim() : "";
  if (title.length < 2 || title.length > 160) return c.json({ error: "invalid_request" }, 400);
  await c.env.DB.prepare(`
    INSERT INTO family_request (id, family_id, title, requested_by)
    VALUES (?, ?, ?, ?)
  `).bind(crypto.randomUUID(), c.get("tenant").familyId, title, c.get("user").id).run();
  return c.json({ created: true }, 201);
});
familyRoutes.post("/:familyId/requests/:requestId/claim", requireWriteRequest, requireTenant, async (c) => {
  const result = await c.env.DB.prepare(`
    UPDATE family_request SET status = 'claimed', claimed_by = ?
    WHERE id = ? AND family_id = ? AND status = 'open'
  `).bind(c.get("user").id, c.req.param("requestId"), c.get("tenant").familyId).run();
  return result.meta.changes ? c.json({ updated: true }) : c.json({ error: "request_conflict" }, 409);
});
familyRoutes.post("/:familyId/requests/:requestId/purchased", requireWriteRequest, requireTenant, async (c) => {
  const result = await c.env.DB.prepare(`
    UPDATE family_request SET status = 'purchased', claimed_by = ?
    WHERE id = ? AND family_id = ? AND status IN ('open', 'claimed')
  `).bind(c.get("user").id, c.req.param("requestId"), c.get("tenant").familyId).run();
  return result.meta.changes ? c.json({ updated: true }) : c.json({ error: "request_conflict" }, 409);
});

familyRoutes.patch("/:familyId/requests/:requestId", requireWriteRequest, requireTenant, async (c) => {
  const raw = field(await c.req.json().catch(() => null), "title");
  const title = typeof raw === "string" ? raw.trim() : "";
  if (title.length < 2 || title.length > 160) return c.json({ error: "invalid_request" }, 400);
  const result = await c.env.DB.prepare(`
    UPDATE family_request SET title = ?
    WHERE id = ? AND family_id = ? AND requested_by = ?
  `).bind(title, c.req.param("requestId"), c.get("tenant").familyId, c.get("user").id).run();
  return result.meta.changes ? c.json({ updated: true }) : c.json({ error: "request_not_found" }, 404);
});

familyRoutes.delete("/:familyId/requests/:requestId", requireWriteRequest, requireTenant, async (c) => {
  const result = await c.env.DB.prepare(`
    DELETE FROM family_request WHERE id = ? AND family_id = ? AND requested_by = ?
  `).bind(c.req.param("requestId"), c.get("tenant").familyId, c.get("user").id).run();
  return result.meta.changes ? c.json({ deleted: true }) : c.json({ error: "request_not_found" }, 404);
});
