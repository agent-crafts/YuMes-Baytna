import { useCallback, useEffect, useRef, useState } from 'react';
import type { FamilyRequest, RequestStatus } from '../../../../shared/contracts/requests';
import type { PaginationMetadata } from '../../../../shared/pagination';
import { requestApi, RequestApiError } from '../api/request-api';
export function useRequests(
  familyId: string,
  status: RequestStatus,
  categoryId: string | undefined,
  pageSize: number,
  search: string,
) {
  const [requests, setRequests] = useState<FamilyRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'load' | 'save' | 'conflict' | 'quantity_limit' | null>(null);
  const lock = useRef(false);
  const loadMoreLock = useRef(false);
  const active = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const [revision, setRevision] = useState(0);
  const loadPage = useCallback(
    async (page: number, append = false) => {
      setError(null);
      if (append) {
        if (loadMoreLock.current) return;
        loadMoreLock.current = true;
        setLoadingMore(true);
      } else {
        controller.current?.abort();
        loadMoreLock.current = false;
        setLoading(true);
        setLoadingMore(false);
      }
      const next = new AbortController();
      controller.current = next;
      try {
        const result = await requestApi.listPage(
          familyId,
          status,
          page,
          pageSize,
          search,
          next.signal,
          categoryId,
        );
        if (!next.signal.aborted) {
          setRequests((previous) => {
            if (!append) return result.requests;
            const seen = new Set(previous.map((request) => request.id));
            const nextRequests = result.requests.filter((request) => {
              if (seen.has(request.id)) return false;
              seen.add(request.id);
              return true;
            });
            return [...previous, ...nextRequests];
          });
          setPagination(result.pagination);
          setError(null);
        }
      } catch {
        if (!next.signal.aborted) {
          if (!append) {
            setRequests([]);
            setPagination(null);
          }
          setError('load');
        }
      } finally {
        if (!next.signal.aborted) {
          if (append) {
            loadMoreLock.current = false;
            setLoadingMore(false);
          } else {
            setLoading(false);
          }
        }
      }
    },
    [familyId, status, categoryId, pageSize, search],
  );
  const load = useCallback(() => loadPage(1), [loadPage]);
  const loadMore = useCallback(() => {
    if (loading || loadingMore || !pagination || pagination.page >= pagination.totalPages) {
      return;
    }
    void loadPage(pagination.page + 1, true);
  }, [loadPage, loading, loadingMore, pagination]);
  useEffect(() => {
    active.current = true;
    void loadPage(1);
    return () => {
      active.current = false;
      controller.current?.abort();
    };
  }, [loadPage, revision]);
  async function mutate(action: () => Promise<unknown>, done?: () => void) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
      if (active.current) {
        done?.();
        setRevision((value) => value + 1);
      }
    } catch (failure) {
      if (!active.current) return;
      if (failure instanceof RequestApiError && failure.code === 'quantity_limit') {
        setError('quantity_limit');
      } else if (failure instanceof RequestApiError && failure.status === 409) {
        await load();
        if (active.current) setError('conflict');
      } else setError('save');
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  }
  return {
    requests,
    pagination,
    loading,
    loadingMore,
    busy,
    error,
    load,
    loadPage,
    loadMore,
    mutate,
  };
}
