import { useEffect, useRef, useState } from 'react';
import { Search, Shield, UserRound } from 'lucide-react';
import type { AppRole } from '../../../shared/app-role';
import type { Locale } from '../../i18n';
import './admin-users.css';

type AppUser = { id: string; name: string; email: string; appRole: AppRole; isActive: boolean };
type UserPage = { users: AppUser[]; nextCursor: string | null };

async function fetchUsers(filters: { search: string; role: string; status: string }, after?: string, signal?: AbortSignal): Promise<UserPage> {
  const params = new URLSearchParams();
  if (after) params.set('after', after);
  if (filters.search.trim()) params.set('search', filters.search.trim());
  if (filters.role !== 'all') params.set('role', filters.role);
  if (filters.status !== 'all') params.set('active', filters.status);
  const query = params.size ? '?' + params.toString() : '';
  const response = await fetch('/api/admin/users' + query, { credentials: 'same-origin', signal });
  if (!response.ok) throw new Error('Unable to load users');
  return response.json() as Promise<UserPage>;
}

export function AdminUsersPage({ locale, currentUserId }: { locale: Locale; currentUserId: string }) {
  const ar = locale === 'ar';
  const [users, setUsers] = useState<AppUser[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [target, setTarget] = useState<AppUser | null>(null);
  const [action, setAction] = useState<'status' | 'role'>('status');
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
    const timer = window.setTimeout(() => fetchUsers({ search, role: roleFilter, status: statusFilter }, undefined, controller.signal).then(page => {
      if (!controller.signal.aborted) { setUsers(page.users); setCursor(page.nextCursor); }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); }), 200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [attempt, search, roleFilter, statusFilter]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (target && !node.open) node.showModal();
    if (!target && node.open) node.close();
  }, [target]);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const page = await fetchUsers({ search, role: roleFilter, status: statusFilter }, cursor);
      setUsers(previous => [...previous, ...page.users]);
      setCursor(page.nextCursor);
    } catch { setFailed(true); }
    finally { setLoading(false); }
  }

  async function confirmAction() {
    if (!target || busy) return;
    setBusy(true);
    setActionFailed(false);
    const isActive = !target.isActive;
    const role: AppRole = target.appRole === 'admin' ? 'user' : 'admin';
    try {
      const response = await fetch('/api/admin/users/' + encodeURIComponent(target.id) + (action === 'status' ? '/active' : '/role'), {
        method: 'PATCH', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action === 'status' ? { isActive } : { role }),
      });
      if (!response.ok) throw new Error('Unable to change status');
      setAttempt(value => value + 1);
      setTarget(null);
    } catch { setActionFailed(true); }
    finally { setBusy(false); }
  }

  return (
    <div className="admin-users-page">
      <h1>{ar ? 'إدارة المستخدمين' : 'User management'}</h1>
      <p>{ar ? 'إدارة أدوار المستخدمين وإمكانية دخولهم إلى التطبيق.' : 'Manage application roles and sign-in access.'}</p>
      {loading && <p role="status">{ar ? 'جاري التحميل…' : 'Loading…'}</p>}
      {failed && <div role="alert">
        <p>{ar ? 'تعذر تحميل المستخدمين.' : 'Unable to load users.'}</p>
        <button type="button" onClick={() => setAttempt(n => n + 1)}>
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>}
      <div className="admin-user-filters">
        <label className="admin-user-search"><Search aria-hidden="true" />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder={ar ? 'ابحث بالاسم أو البريد' : 'Search name or email'} maxLength={200} aria-label={ar ? 'البحث عن المستخدمين' : 'Search users'} />
        </label>
        <select value={roleFilter} onChange={event => setRoleFilter(event.target.value)} aria-label={ar ? 'تصفية الدور' : 'Filter role'}>
          <option value="all">{ar ? 'كل الأدوار' : 'All roles'}</option>
          <option value="admin">{ar ? 'مدير التطبيق' : 'App admin'}</option>
          <option value="user">{ar ? 'مستخدم' : 'User'}</option>
        </select>
        <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label={ar ? 'تصفية الحالة' : 'Filter status'}>
          <option value="all">{ar ? 'كل الحالات' : 'All statuses'}</option>
          <option value="true">{ar ? 'نشط' : 'Active'}</option>
          <option value="false">{ar ? 'معطل' : 'Inactive'}</option>
        </select>
      </div>
      <div className="admin-users-list">
        {users.map(user => <article className="admin-user-row" key={user.id}>
          <div className="admin-user-info">
            <strong><bdi>{user.name}</bdi></strong>
            <span><bdi>{user.email}</bdi></span>
            <small>{user.appRole === 'admin' ? (ar ? 'مدير التطبيق' : 'App admin') : (ar ? 'مستخدم' : 'User')}
              {' · '}{user.isActive ? (ar ? 'نشط' : 'Active') : (ar ? 'معطل' : 'Inactive')}</small>
          </div>
          <div className="admin-user-actions">
            <button type="button" disabled={user.id === currentUserId}
              onClick={() => { setActionFailed(false); setAction('role'); setTarget(user); }}>
              <Shield aria-hidden="true" />{ar ? 'تغيير الدور' : 'Change role'}
            </button>
            <button type="button" disabled={user.id === currentUserId}
              onClick={() => { setActionFailed(false); setAction('status'); setTarget(user); }}>
              {user.isActive ? (ar ? 'تعطيل' : 'Deactivate') : (ar ? 'تفعيل' : 'Activate')}
            </button>
          </div>
        </article>)}
      </div>
      {!loading && !failed && users.length === 0 && <p>{ar ? 'لا يوجد مستخدمون.' : 'No users found.'}</p>}
      {cursor && !loading && !failed && <button type="button" onClick={() => void loadMore()}>
        {ar ? 'تحميل المزيد' : 'Load more'}
      </button>}
      <dialog ref={dialog} className="admin-status-dialog" aria-labelledby="admin-status-title"
        onCancel={event => { event.preventDefault(); if (!busy) setTarget(null); }}
        onClose={() => { if (!busy) setTarget(null); }}>
        {target && <>
          <h2 id="admin-status-title">{action === 'role' ? (ar ? 'تأكيد تغيير الدور' : 'Confirm role change') : target.isActive
            ? (ar ? 'تأكيد تعطيل الحساب' : 'Confirm deactivation')
            : (ar ? 'تأكيد تفعيل الحساب' : 'Confirm activation')}</h2>
          <p>{action === 'role' ? (target.appRole === 'admin' ? (ar ? 'سيصبح الدور مستخدمًا.' : 'The new role will be User.') : (ar ? 'سيصبح الدور مدير التطبيق.' : 'The new role will be App admin.')) : target.isActive
            ? (ar ? 'سيتم إنهاء جلسات المستخدم ومنعه من تسجيل الدخول.' : 'This ends the user’s sessions and blocks sign-in.')
            : (ar ? 'سيتمكن المستخدم من تسجيل الدخول مجددًا.' : 'The user can sign in again.')}</p>
          <strong><UserRound aria-hidden="true" /> <bdi>{target.name}</bdi></strong>
          {actionFailed && <p role="alert">{ar ? 'تعذر حفظ التغيير.' : 'Unable to save the change.'}</p>}
          <div className="admin-status-actions">
            <button type="button" className="admin-status-primary" disabled={busy} onClick={() => void confirmAction()}>
              {busy ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'تأكيد' : 'Confirm')}
            </button>
            <button type="button" disabled={busy} onClick={() => setTarget(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
          </div>
        </>}
      </dialog>
    </div>
  );
}
