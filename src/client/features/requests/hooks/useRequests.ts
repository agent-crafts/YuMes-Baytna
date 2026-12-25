import { useCallback, useEffect, useRef, useState } from "react";
import type { FamilyRequest, RequestCatalogItem, RequestStatus } from "../../../../shared/contracts/requests";
import { requestApi, RequestApiError } from "../api/request-api";
export function useRequests(familyId: string, status: RequestStatus, categoryId?: string) {
  const [requests, setRequests] = useState<FamilyRequest[]>([]);
  const [catalog, setCatalog] = useState<RequestCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"load" | "save" | "conflict" | null>(null);
  const lock = useRef(false);
  const active = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const load = useCallback(async () => {
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setLoading(true);
    try {
      const result = await requestApi.list(familyId, status, next.signal, categoryId);
      if (!next.signal.aborted) { setRequests(result.requests); setCatalog(result.catalog); setError(null); }
    } catch {
      if (!next.signal.aborted) { setRequests([]); setCatalog([]); setError("load"); }
    } finally { if (!next.signal.aborted) setLoading(false); }
  }, [familyId, status, categoryId]);
  useEffect(() => {
    active.current = true;
    void load();
    return () => { active.current = false; controller.current?.abort(); };
  }, [load]);
  async function mutate(action: () => Promise<unknown>, done?: () => void) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try {
      await action();
      if (active.current) { done?.(); await load(); }
    } catch (failure) {
      if (!active.current) return;
      if (failure instanceof RequestApiError && failure.status === 409) {
        await load();
        if (active.current) setError("conflict");
      } else setError("save");
    } finally { lock.current = false; if (active.current) setBusy(false); }
  }
  return { requests, catalog, loading, busy, error, load, mutate };
}
