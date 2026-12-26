import { useCallback, useEffect, useRef, useState } from 'react';
import type { PageSize } from '../../../../shared/pagination';
import type { AppUser, Summary, UserPage } from '../users.types';
import { fetchUsers } from '../api/users.api';

export function useUsers() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const [pagination, setPagination] = useState<UserPage['pagination'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [failedMore, setFailedMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const moreLock = useRef(false);
  const moreController = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    moreController.current?.abort();
    moreLock.current = false;
    setLoading(true);
    setFailed(false);
    setLoadingMore(false);
    setFailedMore(false);
    const timer = window.setTimeout(() => fetchUsers({ search, role: roleFilter, status: statusFilter }, page, pageSize, controller.signal).then(result => {
      if (!controller.signal.aborted) {
        setUsers(result.users); setPagination(result.pagination); setSummary(result.summary);
        if (result.pagination.page !== page) setPage(result.pagination.page);
      }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); }), 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
      moreController.current?.abort();
    };
  }, [attempt, search, roleFilter, statusFilter, page, pageSize]);

  const loadMore = useCallback(async () => {
    if (
      loading ||
      loadingMore ||
      moreLock.current ||
      !pagination ||
      pagination.page >= pagination.totalPages
    ) {
      return;
    }
    moreLock.current = true;
    setLoadingMore(true);
    setFailedMore(false);
    const controller = new AbortController();
    moreController.current = controller;
    try {
      const result = await fetchUsers(
        { search, role: roleFilter, status: statusFilter },
        pagination.page + 1,
        pageSize,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        setUsers(previous => {
          const seen = new Set(previous.map(user => user.id));
          const nextUsers = result.users.filter(user => {
            if (seen.has(user.id)) return false;
            seen.add(user.id);
            return true;
          });
          return [...previous, ...nextUsers];
        });
        setPagination(result.pagination);
        setSummary(result.summary);
      }
    } catch {
      if (!controller.signal.aborted) setFailedMore(true);
    } finally {
      if (!controller.signal.aborted) {
        moreLock.current = false;
        setLoadingMore(false);
      }
    }
  }, [loading, loadingMore, pagination, pageSize, roleFilter, search, statusFilter]);

  return {
    users,
    summary,
    page,
    setPage,
    pageSize,
    setPageSize,
    pagination,
    loading,
    loadingMore,
    failed,
    failedMore,
    loadMore,
    search,
    setSearch,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    refresh: () => setAttempt(n => n + 1),
  };
}
