import { useState } from "react";
import { auth, returnUrl } from "../api/auth.client";

export function useAuthentication() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data, isPending, error, refetch } = auth.useSession();
  async function signIn() {
    setBusy(true);
    setFailed(false);

    try {
      const result = await auth.signIn.social({
        provider: "google",
        callbackURL: returnUrl(false),
        errorCallbackURL: returnUrl(true),
      });

      if (result.error) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const result = await auth.signOut();
    if (result.error) throw new Error("Sign out failed");
    await refetch();
  }

  return { busy, failed, data, isPending, error, refetch, signIn, signOut };
}
