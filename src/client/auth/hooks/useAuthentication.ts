import { useCallback, useEffect, useState } from 'react';
import { auth, returnUrl } from '../api/auth.client';

export function useAuthentication() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [data, setData] = useState<Awaited<ReturnType<typeof auth.session>> | null>(null);
  const [isPending, setIsPending] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = useCallback(async () => {
    setError(null);
    try {
      setData(await auth.session());
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error('Unable to check session'));
    } finally {
      setIsPending(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  function signIn() {
    setBusy(true);
    setFailed(false);
    try {
      auth.beginGoogleSignIn(returnUrl(false));
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  async function signOut() {
    await auth.signOut();
    await refetch();
  }

  return { busy, failed, data, isPending, error, refetch, signIn, signOut };
}
