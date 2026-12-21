import { useEffect, useRef, useState } from 'react';
import { MoreVertical, Search, Shield, UserCheck, UsersRound } from 'lucide-react';
import { PAGE_SIZES, type PageSize } from '../../../shared/pagination';
import type { AppRole } from '../../../shared/app-role';
import type { Locale } from '../../i18n';
import { ResponsiveTable, type TableColumn } from '../../components/ResponsiveTable';
import { Avatar } from '../../components/AccountAvatar';
import './admin-users.css';

type AppUser = { id: string; name: string; email: string; image: string | null; appRole: AppRole; isActive: boolean };
type Summary = { total: number; active: number; admins: number };
type UserPage = { users: AppUser[]; pagination: { page: number; pageSize: PageSize; totalItems: number; totalPages: number }; summary: Summary };

async function fetchUsers(filters: { search: string; role: string; status: string }, page: number, pageSize: PageSize, signal?: AbortSignal): Promise<UserPage> {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  if (filters.search.trim()) params.set('search', filters.search.trim());
  if (filters.role !== 'all') params.set('role', filters.role);
  if (filters.status !== 'all') params.set('active', filters.status);
  const response = await fetch('/api/admin/users?' + params.toString(), { credentials: 'same-origin', signal });
  if (!response.ok) throw new Error('Unable to load users');
  return response.json() as Promise<UserPage>;
}

export function AdminUsersPage({ locale, currentUserId }: { locale: Locale; currentUserId: string }) {
  const ar = locale === 'ar';
  const [users, setUsers] = useState<AppUser[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const [pagination, setPagination] = useState<UserPage['pagination'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [target, setTarget] = useState<AppUser | null>(null);
  const [draftRole, setDraftRole] = useState<AppRole>('user');
  const [draftActive, setDraftActive] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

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

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (target && !node.open) node.showModal();
    if (!target && node.open) node.close();
  }, [target]);

  function openEditor(user: AppUser) {
    setDraftRole(user.appRole);
    setDraftActive(user.isActive);
    setActionFailed(false);
    setTarget(user);
  }

  async function saveUser() {
    if (!target || busy || target.id === currentUserId) return;
    setBusy(true);
    setActionFailed(false);
    let saved = target;
    let changed = false;
    try {
      async function patch(path: string, body: object) {
        const response = await fetch('/api/admin/users/' + encodeURIComponent(saved.id) + path, {
          method: 'PATCH', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
        if (!response.ok) throw new Error('Unable to save change');
      }
      if (draftRole !== saved.appRole) {
        await patch('/role', { role: draftRole });
        saved = { ...saved, appRole: draftRole };
        changed = true;
        setTarget(saved);
      }
      if (draftActive !== saved.isActive) {
        await patch('/active', { isActive: draftActive });
        saved = { ...saved, isActive: draftActive };
        changed = true;
        setTarget(saved);
      }
      setTarget(null);
    } catch { setActionFailed(true); }
    finally {
      if (changed) setAttempt(value => value + 1);
      setBusy(false);
    }
  }

  const roleLabel = (role: AppRole) => role === 'admin' ? (ar ? 'مدير التطبيق' : 'App admin') : (ar ? 'مستخدم' : 'User');
  const statusLabel = (active: boolean) => active ? (ar ? 'نشط' : 'Active') : (ar ? 'معطل' : 'Inactive');

  const columns: TableColumn<AppUser>[] = [
    {
      key: 'identity', mobileHeaderFull: true,
      header: <label className="admin-column-filter">
        <span>{ar ? 'المستخدم' : 'User'}</span>
        <span className="admin-user-search"><Search aria-hidden="true" />
          <input value={search} onChange={event => { setSearch(event.target.value); setPage(1); }}
            placeholder={ar ? 'ابحث بالاسم أو البريد' : 'Search name or email'} maxLength={200} />
        </span>
      </label>,
      cell: user => <div className="admin-user-identity">
        <Avatar user={user} />
        <div className="admin-user-details"><strong><bdi>{user.name}</bdi></strong><span><bdi>{user.email}</bdi></span></div>
      </div>,
    },
    {
      key: 'role',
      header: <label className="admin-column-filter">
        <span>{ar ? 'الصلاحية' : 'Role'}</span>
        <select value={roleFilter} onChange={event => { setRoleFilter(event.target.value); setPage(1); }}>
          <option value="all">{ar ? 'كل الأدوار' : 'All roles'}</option>
          <option value="admin">{roleLabel('admin')}</option>
          <option value="user">{roleLabel('user')}</option>
        </select>
      </label>,
      cell: user => <span className={'admin-user-pill role-' + user.appRole}>{roleLabel(user.appRole)}</span>,
    },
    {
      key: 'status',
      header: <label className="admin-column-filter">
        <span>{ar ? 'الحالة' : 'Status'}</span>
        <select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1); }}>
          <option value="all">{ar ? 'كل الحالات' : 'All statuses'}</option>
          <option value="true">{statusLabel(true)}</option>
          <option value="false">{statusLabel(false)}</option>
        </select>
      </label>,
      cell: user => <span className={'admin-user-pill ' + (user.isActive ? 'status-active' : 'status-inactive')}>
        <i />{statusLabel(user.isActive)}
      </span>,
    },
    {
      key: 'actions',
      cell: user => <button type="button" className="admin-user-more" aria-label={(ar ? 'إجراءات ' : 'Actions for ') + user.name} onClick={() => openEditor(user)}>
        <MoreVertical aria-hidden="true" />
      </button>,
    },
  ];

  return (
    <section className="admin-users-page">
      <div className="admin-users-heading">
        <div>
          <h1>{ar ? 'المستخدمون' : 'Users'}</h1>
          <p>{ar ? 'إدارة صلاحيات المستخدمين وحالة حساباتهم.' : 'Manage user roles and account access.'}</p>
        </div>
      </div>

      {summary && <div className="admin-user-stats">
        {([
          [UsersRound, ar ? 'إجمالي المستخدمين' : 'Total users', summary.total, 'total'],
          [UserCheck, ar ? 'الحسابات النشطة' : 'Active accounts', summary.active, 'active'],
          [Shield, ar ? 'مديرو التطبيق' : 'App admins', summary.admins, 'admins'],
        ] as const).map(([Icon, label, value, kind]) => <div className={'admin-user-stat ' + kind} key={kind}>
          <span className="admin-stat-icon"><Icon aria-hidden="true" /></span>
          <div><span>{label}</span><strong>{new Intl.NumberFormat(locale).format(value)}</strong></div>
        </div>)}
      </div>}

      {failed && <div role="alert" className="admin-user-feedback">
        <p>{ar ? 'تعذر تحميل المستخدمين.' : 'Unable to load users.'}</p>
        <button type="button" onClick={() => setAttempt(n => n + 1)}>{ar ? 'إعادة المحاولة' : 'Retry'}</button>
      </div>}
      <ResponsiveTable<AppUser>
        locale={locale}
        label={ar ? 'المستخدمون' : 'Users'}
        className="admin-user-table"
        columns={columns}
        rows={users}
        rowKey={user => user.id}
        columnTemplate="minmax(140px, 2fr) minmax(80px, 1fr) minmax(70px, .8fr) 36px"
        mobileLayout={{ columns: 'auto auto 1fr 36px', areas: '"identity identity identity actions" "role status . ."' }}
        loading={loading}
        empty={ar ? 'لا يوجد مستخدمون مطابقون.' : 'No matching users.'}
        pagination={pagination && !failed ? {
          ...pagination, sizes: PAGE_SIZES,
          onPageChange: setPage,
          onPageSizeChange: size => { setPageSize(size as PageSize); setPage(1); },
        } : null}
      />

      <dialog ref={dialog} className="admin-user-dialog" aria-labelledby="admin-dialog-title"
        onCancel={event => { event.preventDefault(); if (!busy) setTarget(null); }}
        onClose={() => { if (!busy) setTarget(null); }}>
        {target && <>
          <div className="admin-dialog-identity"><Avatar user={target} /><div className="admin-user-details">
            <strong id="admin-dialog-title"><bdi>{target.name}</bdi></strong><span><bdi>{target.email}</bdi></span>
          </div></div>
          <form className="admin-user-edit-form" onSubmit={event => { event.preventDefault(); void saveUser(); }}>
            <h2>{ar ? 'تعديل المستخدم' : 'Edit user'}</h2>
            <label>
              <span>{ar ? 'الصلاحية' : 'Role'}</span>
              <select value={draftRole} disabled={busy || target.id === currentUserId}
                onChange={event => setDraftRole(event.target.value as AppRole)}>
                <option value="user">{roleLabel('user')}</option>
                <option value="admin">{roleLabel('admin')}</option>
              </select>
            </label>
            <label>
              <span>{ar ? 'حالة الحساب' : 'Account status'}</span>
              <select value={String(draftActive)} disabled={busy || target.id === currentUserId}
                onChange={event => setDraftActive(event.target.value === 'true')}>
                <option value="true">{statusLabel(true)}</option>
                <option value="false">{statusLabel(false)}</option>
              </select>
            </label>
            {target.id === currentUserId && <p>{ar ? 'لا يمكنك تعديل حسابك من هنا.' : 'You cannot change your own account here.'}</p>}
            {target.isActive && !draftActive && <p>{ar ? 'سيتم إنهاء الجلسات ومنع تسجيل الدخول.' : 'Sessions will end and sign-in will be blocked.'}</p>}
            {actionFailed && <p role="alert">{ar ? 'تعذر حفظ بعض التغييرات. راجع القيم وحاول مجددًا.' : 'Some changes could not be saved. Review the values and retry.'}</p>}
            <div className="admin-dialog-actions">
              <button type="submit" className="admin-confirm"
                disabled={busy || target.id === currentUserId || (draftRole === target.appRole && draftActive === target.isActive)}>
                {busy ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ' : 'Save')}
              </button>
              <button type="button" disabled={busy} onClick={() => setTarget(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
            </div>
          </form>
        </>}
      </dialog>
    </section>
  );
}
