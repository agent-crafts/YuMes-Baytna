import { useEffect, useRef, useState } from 'react';
import { MoreVertical, Search, Shield, UserCheck, UsersRound, UserRound, LockKeyhole, UnlockKeyhole } from 'lucide-react';
import type { AppRole } from '../../../shared/app-role';
import type { Locale } from '../../i18n';
import { Avatar } from '../../components/AccountAvatar';
import './admin-users.css';

type AppUser = { id: string; name: string; email: string; image: string | null; appRole: AppRole; isActive: boolean };
type Summary = { total: number; active: number; admins: number };
type UserPage = { users: AppUser[]; nextCursor: string | null; summary: Summary };
type Action = 'menu' | 'role' | 'status';

async function fetchUsers(filters: { search: string; role: string; status: string }, after?: string, signal?: AbortSignal): Promise<UserPage> {
  const params = new URLSearchParams();
  if (after) params.set('after', after);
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
  const [cursor, setCursor] = useState<string | null>(null);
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
  const loadMoreController = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    loadMoreController.current?.abort();
    setLoading(true);
    setFailed(false);
    const timer = window.setTimeout(() => fetchUsers({ search, role: roleFilter, status: statusFilter }, undefined, controller.signal).then(page => {
      if (!controller.signal.aborted) { setUsers(page.users); setCursor(page.nextCursor); setSummary(page.summary); }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); }), 200);
    return () => { window.clearTimeout(timer); controller.abort(); loadMoreController.current?.abort(); };
  }, [attempt, search, roleFilter, statusFilter]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (target && !node.open) node.showModal();
    if (!target && node.open) node.close();
  }, [target]);

  async function loadMore() {
    if (!cursor || loading) return;
    const controller = new AbortController();
    loadMoreController.current = controller;
    setLoading(true);
    setFailed(false);
    try {
      const page = await fetchUsers({ search, role: roleFilter, status: statusFilter }, cursor, controller.signal);
      if (!controller.signal.aborted) {
        setUsers(previous => [...previous, ...page.users]);
        setCursor(page.nextCursor);
        setSummary(page.summary);
      }
    } catch { if (!controller.signal.aborted) setFailed(true); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  }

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

      <div className="admin-user-filters">
        <label className="admin-user-search"><Search aria-hidden="true" />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder={ar ? 'ابحث بالاسم أو البريد' : 'Search name or email'} maxLength={200} aria-label={ar ? 'البحث عن المستخدمين' : 'Search users'} />
        </label>
        <select value={roleFilter} onChange={event => setRoleFilter(event.target.value)} aria-label={ar ? 'تصفية الدور' : 'Filter role'}>
          <option value="all">{ar ? 'كل الأدوار' : 'All roles'}</option>
          <option value="admin">{roleLabel('admin')}</option>
          <option value="user">{roleLabel('user')}</option>
        </select>
        <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label={ar ? 'تصفية الحالة' : 'Filter status'}>
          <option value="all">{ar ? 'كل الحالات' : 'All statuses'}</option>
          <option value="true">{statusLabel(true)}</option>
          <option value="false">{statusLabel(false)}</option>
        </select>
      </div>

      {failed && <div role="alert" className="admin-user-feedback">
        <p>{ar ? 'تعذر تحميل المستخدمين.' : 'Unable to load users.'}</p>
        <button type="button" onClick={() => setAttempt(n => n + 1)}>{ar ? 'إعادة المحاولة' : 'Retry'}</button>
      </div>}
      {loading && <p role="status">{ar ? 'جاري التحميل…' : 'Loading…'}</p>}
      {!loading && !failed && users.length === 0 && <p className="admin-user-feedback">{ar ? 'لا يوجد مستخدمون مطابقون.' : 'No matching users.'}</p>}
      {users.length > 0 && <div className="admin-user-table">
        <div className="admin-table-head" aria-hidden="true">
          <span>{ar ? 'المستخدم' : 'User'}</span><span>{ar ? 'الصلاحية' : 'Role'}</span><span>{ar ? 'الحالة' : 'Status'}</span><span />
        </div>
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
      </div>}
      {cursor && !loading && !failed && <button type="button" className="admin-load-more" onClick={() => void loadMore()}>{ar ? 'تحميل المزيد' : 'Load more'}</button>}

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
