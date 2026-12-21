import { useEffect, useRef, useState } from 'react';
import { MoreVertical, Search, Shield, UserCheck, UsersRound, UserRound, LockKeyhole, UnlockKeyhole } from 'lucide-react';
import { PAGE_SIZES, type PageSize } from '../../../shared/pagination';
import type { AppRole } from '../../../shared/app-role';
import type { Locale } from '../../i18n';
import { LoadingIndicator } from '../../components/LoadingIndicator';
import { Avatar } from '../../components/AccountAvatar';
import './admin-users.css';

type AppUser = { id: string; name: string; email: string; image: string | null; appRole: AppRole; isActive: boolean };
type Summary = { total: number; active: number; admins: number };
type UserPage = { users: AppUser[]; pagination: { page: number; pageSize: PageSize; totalItems: number; totalPages: number }; summary: Summary };
type Action = 'menu' | 'role' | 'status';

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
  const [action, setAction] = useState<Action>('menu');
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

  function openMenu(user: AppUser) {
    setAction('menu');
    setActionFailed(false);
    setTarget(user);
  }

  async function confirmAction() {
    if (!target || busy || action === 'menu') return;
    setBusy(true);
    setActionFailed(false);
    const isActive = !target.isActive;
    const role: AppRole = target.appRole === 'admin' ? 'user' : 'admin';
    try {
      const response = await fetch('/api/admin/users/' + encodeURIComponent(target.id) + (action === 'status' ? '/active' : '/role'), {
        method: 'PATCH', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action === 'status' ? { isActive } : { role }),
      });
      if (!response.ok) throw new Error('Unable to save change');
      setAttempt(value => value + 1);
      setTarget(null);
    } catch { setActionFailed(true); }
    finally { setBusy(false); }
  }

  const roleLabel = (role: AppRole) => role === 'admin' ? (ar ? 'مدير التطبيق' : 'App admin') : (ar ? 'مستخدم' : 'User');
  const statusLabel = (active: boolean) => active ? (ar ? 'نشط' : 'Active') : (ar ? 'معطل' : 'Inactive');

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
      <div className="admin-user-table" aria-busy={loading}>
        <div className="admin-table-head">
          <label className="admin-column-filter">
            <span>{ar ? 'المستخدم' : 'User'}</span>
            <span className="admin-user-search"><Search aria-hidden="true" />
              <input value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} placeholder={ar ? 'ابحث بالاسم أو البريد' : 'Search name or email'} maxLength={200} aria-label={ar ? 'البحث عن المستخدمين' : 'Search users'} />
            </span>
          </label>
          <label className="admin-column-filter">
            <span>{ar ? 'الصلاحية' : 'Role'}</span>
            <select value={roleFilter} onChange={event => { setRoleFilter(event.target.value); setPage(1); }}>
              <option value="all">{ar ? 'كل الأدوار' : 'All roles'}</option>
              <option value="admin">{roleLabel('admin')}</option>
              <option value="user">{roleLabel('user')}</option>
            </select>
          </label>
          <label className="admin-column-filter">
            <span>{ar ? 'الحالة' : 'Status'}</span>
            <select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1); }}>
              <option value="all">{ar ? 'كل الحالات' : 'All statuses'}</option>
              <option value="true">{statusLabel(true)}</option>
              <option value="false">{statusLabel(false)}</option>
            </select>
          </label>
          <span aria-hidden="true" />
        </div>
        <div className="admin-table-content">
        <ul className="admin-user-list">
          {users.map(user => <li className="admin-user-item" key={user.id}>
            <div className="admin-user-identity">
              <Avatar user={user} />
              <div className="admin-user-details">
                <strong><bdi>{user.name}</bdi></strong>
                <span><bdi>{user.email}</bdi></span>
              </div>
            </div>
            <span className={'admin-user-pill role-' + user.appRole}>{roleLabel(user.appRole)}</span>
            <span className={'admin-user-pill ' + (user.isActive ? 'status-active' : 'status-inactive')}><i />{statusLabel(user.isActive)}</span>
            <button type="button" className="admin-user-more" aria-label={(ar ? 'إجراءات ' : 'Actions for ') + user.name} onClick={() => openMenu(user)}>
              <MoreVertical aria-hidden="true" />
            </button>
          </li>)}
        </ul>
        {!loading && !failed && users.length === 0 && <p className="admin-user-feedback">{ar ? 'لا يوجد مستخدمون مطابقون.' : 'No matching users.'}</p>}
        {pagination && !failed && <nav className="admin-pagination" aria-label={ar ? 'صفحات المستخدمين' : 'User pages'}>
          <span className="admin-pagination-range">
            {pagination.totalItems === 0 ? (ar ? 'لا نتائج' : 'No results') : ar
              ? `عرض ${new Intl.NumberFormat(locale).format((pagination.page - 1) * pagination.pageSize + 1)}–${new Intl.NumberFormat(locale).format(Math.min(pagination.page * pagination.pageSize, pagination.totalItems))} من ${new Intl.NumberFormat(locale).format(pagination.totalItems)}`
              : `Showing ${(pagination.page - 1) * pagination.pageSize + 1}–${Math.min(pagination.page * pagination.pageSize, pagination.totalItems)} of ${pagination.totalItems}`}
          </span>
          <label className="admin-page-size">{ar ? 'لكل صفحة' : 'Per page'}
            <select value={pageSize} disabled={loading} onChange={event => { setPageSize(Number(event.target.value) as PageSize); setPage(1); }}>
              {PAGE_SIZES.map(size => <option key={size} value={size}>{new Intl.NumberFormat(locale).format(size)}</option>)}
            </select>
          </label>
          <div className="admin-page-buttons">
            <button type="button" disabled={loading || pagination.page <= 1} onClick={() => setPage(p => p - 1)}>{ar ? 'السابق' : 'Previous'}</button>
            <span aria-current="page">{ar ? `صفحة ${new Intl.NumberFormat(locale).format(pagination.page)} من ${new Intl.NumberFormat(locale).format(Math.max(1, pagination.totalPages))}` : `Page ${pagination.page} of ${Math.max(1, pagination.totalPages)}`}</span>
            <button type="button" disabled={loading || pagination.page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}>{ar ? 'التالي' : 'Next'}</button>
          </div>
        </nav>}
        {loading && <div className="admin-table-loading"><LoadingIndicator locale={locale} /></div>}
        </div>
      </div>


      <dialog ref={dialog} className="admin-user-dialog" aria-labelledby="admin-dialog-title"
        onCancel={event => { event.preventDefault(); if (!busy) setTarget(null); }}
        onClose={() => { if (!busy) setTarget(null); }}>
        {target && <>
          <div className="admin-dialog-identity"><Avatar user={target} /><div className="admin-user-details">
            <strong id="admin-dialog-title"><bdi>{target.name}</bdi></strong><span><bdi>{target.email}</bdi></span>
          </div></div>
          {action === 'menu' ? <>
            {target.id === currentUserId ? <p>{ar ? 'لا يمكنك تعديل حسابك من هنا.' : 'You cannot change your own account here.'}</p> : <div className="admin-dialog-menu">
              <button type="button" onClick={() => setAction('role')}><Shield aria-hidden="true" />{ar ? 'تغيير الصلاحية' : 'Change role'}</button>
              <button type="button" onClick={() => setAction('status')}>
                {target.isActive ? <LockKeyhole aria-hidden="true" /> : <UnlockKeyhole aria-hidden="true" />}
                {target.isActive ? (ar ? 'تعطيل الحساب' : 'Deactivate account') : (ar ? 'تفعيل الحساب' : 'Activate account')}
              </button>
            </div>}
            <button type="button" onClick={() => setTarget(null)}>{ar ? 'إغلاق' : 'Close'}</button>
          </> : <>
            <h2>{action === 'role' ? (ar ? 'تأكيد تغيير الصلاحية' : 'Confirm role change') : target.isActive
              ? (ar ? 'تأكيد تعطيل الحساب' : 'Confirm deactivation') : (ar ? 'تأكيد تفعيل الحساب' : 'Confirm activation')}</h2>
            <p>{action === 'role' ? (ar ? 'الصلاحية الجديدة: ' : 'New role: ') + roleLabel(target.appRole === 'admin' ? 'user' : 'admin')
              : target.isActive ? (ar ? 'سيتم إنهاء الجلسات ومنع تسجيل الدخول.' : 'Sessions will end and sign-in will be blocked.')
                : (ar ? 'سيتمكن المستخدم من تسجيل الدخول مجددًا.' : 'The user can sign in again.')}</p>
            {actionFailed && <p role="alert">{ar ? 'تعذر حفظ التغيير.' : 'Unable to save the change.'}</p>}
            <div className="admin-dialog-actions">
              <button type="button" className="admin-confirm" disabled={busy} onClick={() => void confirmAction()}>{busy ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'تأكيد' : 'Confirm')}</button>
              <button type="button" disabled={busy} onClick={() => { setActionFailed(false); setAction('menu'); }}>{ar ? 'إلغاء' : 'Cancel'}</button>
            </div>
          </>}
        </>}
      </dialog>
    </section>
  );
}
