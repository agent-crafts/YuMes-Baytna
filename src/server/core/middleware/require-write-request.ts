import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../../env";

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

