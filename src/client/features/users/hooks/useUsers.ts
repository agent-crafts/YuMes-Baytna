import { useEffect, useState } from 'react';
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
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    const timer = window.setTimeout(() => fetchUsers({ search, role: roleFilter, status: statusFilter }, page, pageSize, controller.signal).then(result => {
      if (!controller.signal.aborted) {
        setUsers(result.users); setPagination(result.pagination); setSummary(result.summary);
        if (result.pagination.page !== page) setPage(result.pagination.page);
      }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); }), 200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [attempt, search, roleFilter, statusFilter, page, pageSize]);

  return { users, summary, page, setPage, pageSize, setPageSize, pagination, loading, failed, search, setSearch, roleFilter, setRoleFilter, statusFilter, setStatusFilter, refresh: () => setAttempt(n => n + 1) };
}
