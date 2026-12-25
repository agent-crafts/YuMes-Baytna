import { createAuthClient } from "better-auth/react";

export const auth = createAuthClient();

export function returnUrl(withError: boolean) {
  const url = new URL(window.location.href);
  url.searchParams.delete("authError");
  if (withError) url.searchParams.set("authError", "1");
  return url.pathname + url.search + url.hash;
}

