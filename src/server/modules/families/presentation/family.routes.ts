import type { FamilyListResponse, FamilyMembersResponse, FamilyMembersPageResponse, CreateFamilyResponse, RenameFamilyResponse, DeleteFamilyResponse, AddMemberResponse, ChangeMemberResponse, RemoveMemberResponse } from "../../../../shared/contracts/families";
import { parsePagination } from "../../../../shared/pagination";
import { Hono, type MiddlewareHandler } from "hono";
import { requireWriteRequest, field, familyName, isFamilyRole } from "./family.schemas";
import { familyService } from "../infrastructure/family.factory";
import type { AppEnv } from "../../../env";
import { requireAuth } from "../../../core/middleware/require-auth";
import { requireTenant } from "../../../core/middleware/require-tenant";
import { requireRole } from "../../../core/middleware/require-role";
import { parseFamilyMemberIdentifier } from "../domain/family";

export function createFamilyRoutes(dependencies: {
  authenticate: MiddlewareHandler<AppEnv>;
  tenant: MiddlewareHandler<AppEnv>;
  service: typeof familyService;
}) {
const familyRoutes = new Hono<AppEnv>();

familyRoutes.use("*", dependencies.authenticate);

familyRoutes.get("/", async (c) => {
  return c.json<FamilyListResponse>({ families: await dependencies.service(c.env).list(c.get("user").id) });
});

familyRoutes.post("/", requireWriteRequest, async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  const name = familyName(field(body, "name"));
  if (!name) return c.json({ error: "invalid_family_name" }, 400);
  const family = await dependencies.service(c.env).create(c.get("user").id, name);
  if (!family) return c.json({ error: "forbidden" }, 403);
  return c.json<CreateFamilyResponse>({ family }, 201);
});

familyRoutes.get("/:familyId/members", dependencies.tenant, async (c) => {
  const page = c.req.query("page");
  const pageSize = c.req.query("pageSize");
  if (page !== undefined || pageSize !== undefined) {
    const pagination = parsePagination(page, pageSize);
    if (!pagination) return c.json({ error: "invalid_pagination" }, 400);
    const result = await dependencies.service(c.env).membersPage(
      c.get("tenant").familyId,
      pagination,
    );
    return c.json<FamilyMembersPageResponse>(result);
  }
  return c.json<FamilyMembersResponse>({
    members: await dependencies.service(c.env).members(c.get("tenant").familyId),
  });
});

familyRoutes.patch(
  "/:familyId",
  requireWriteRequest,
  dependencies.tenant,
  requireRole("responsible"),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const name = familyName(field(body, "name"));
    if (!name) return c.json({ error: "invalid_family_name" }, 400);
    const { familyId } = c.get("tenant");
    if (!(await dependencies.service(c.env).rename(familyId, c.get("user").id, name))) {
      return c.json({ error: "family_change_conflict" }, 409);
    }
    return c.json<RenameFamilyResponse>({ family: { id: familyId, name } });
  },
);

familyRoutes.delete(
  "/:familyId",
  requireWriteRequest,
  dependencies.tenant,
  requireRole("responsible"),
  async (c) => {
    const { familyId } = c.get("tenant");
    const actorId = c.get("user").id;
    const deleted = await dependencies.service(c.env).delete(familyId, actorId);
    if (!deleted) {
      return c.json({ error: "family_change_conflict" }, 409);
    }
    return c.json<DeleteFamilyResponse>({ deleted: true });
  },
);

familyRoutes.post(
  "/:familyId/members",
  requireWriteRequest,
  dependencies.tenant,
  requireRole("responsible"),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const rawIdentifier = field(body, "identifier");
    const identifier =
      typeof rawIdentifier === "string"
        ? parseFamilyMemberIdentifier(rawIdentifier)
        : null;
    const role = field(body, "role") ?? "member";
    if (!identifier) {
      return c.json({ error: "invalid_member_identifier" }, 400);
    }
    if (!isFamilyRole(role)) return c.json({ error: "invalid_role" }, 400);
    const rawTransfer = field(body, "transferResponsibility");
    if (rawTransfer !== undefined && typeof rawTransfer !== "boolean") {
      return c.json({ error: "invalid_transfer_confirmation" }, 400);
    }
    const transferResponsibility = rawTransfer === true;
    if (
      (role === "responsible" && !transferResponsibility) ||
      (role === "member" && transferResponsibility)
    ) {
      return c.json({ error: "invalid_transfer_confirmation" }, 400);
    }
    const result = await dependencies.service(c.env).addMember(
      c.get("tenant").familyId,
      c.get("user").id,
      identifier,
      role,
      transferResponsibility,
    );
    if (result !== "added") {
      if (result === "not_found") {
        return c.json({ error: "member_not_found" }, 404);
      }
      if (result === "ambiguous") {
        return c.json({ error: "member_ambiguous" }, 409);
      }
      return c.json({ error: "member_add_conflict" }, 409);
    }
    return c.json<AddMemberResponse>({ added: true }, 201);
  },
);

familyRoutes.patch(
  "/:familyId/members/:userId",
  requireWriteRequest,
  dependencies.tenant,
  requireRole("responsible"),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    const role = field(body, "role");
    if (!isFamilyRole(role)) return c.json({ error: "invalid_role" }, 400);
    const rawTransfer = field(body, "transferResponsibility");
    if (rawTransfer !== undefined && typeof rawTransfer !== "boolean") {
      return c.json({ error: "invalid_transfer_confirmation" }, 400);
    }
    const transferResponsibility = rawTransfer === true;
    if (
      (role === "responsible" && !transferResponsibility) ||
      (role === "member" && transferResponsibility)
    ) {
      return c.json({ error: "invalid_transfer_confirmation" }, 400);
    }
    if (
      !(await dependencies.service(c.env).changeRole(
        c.get("tenant").familyId,
        c.get("user").id,
        c.req.param("userId"),
        role,
        transferResponsibility,
      ))
    ) {
      return c.json({
        error: transferResponsibility
          ? "responsibility_transfer_conflict"
          : "member_change_conflict",
      }, 409);
    }
    return c.json<ChangeMemberResponse>({ updated: true });
  },
);

familyRoutes.delete(
  "/:familyId/members/:userId",
  requireWriteRequest,
  dependencies.tenant,
  requireRole("responsible"),
  async (c) => {
    if (
      !(await dependencies.service(c.env).removeMember(
        c.get("tenant").familyId,
        c.get("user").id,
        c.req.param("userId"),
      ))
    ) {
      return c.json({ error: "member_remove_conflict" }, 409);
    }
    return c.json<RemoveMemberResponse>({ removed: true });
  },
);

return familyRoutes;
}

export const familyRoutes = createFamilyRoutes({ authenticate: requireAuth, tenant: requireTenant, service: familyService });
