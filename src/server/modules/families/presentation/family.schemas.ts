import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../../../env";
import type { FamilyRole } from "../domain/family";

// Browser mutations must originate from this application. JSON also prevents
// simple cross-site form submissions to the POST and PATCH endpoints.
export const requireWriteRequest = createMiddleware<AppEnv>(async (c, next) => {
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

export function field(body: unknown, key: string): unknown {
  return body && typeof body === "object" && !Array.isArray(body) && key in body
    ? (body as Record<string, unknown>)[key]
    : undefined;
}

export function familyName(value: unknown) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length >= 2 && name.length <= 80 ? name : null;
}

export function isFamilyRole(value: unknown): value is FamilyRole {
  return value === "responsible" || value === "member";
}

