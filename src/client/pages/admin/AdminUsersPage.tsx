import { useEffect, useRef, useState } from 'react';
import type { AppRole } from '../../../shared/app-role';
import type { Locale } from '../../i18n';
import './admin-users.css';

type AppUser = { id: string; name: string; email: string; appRole: AppRole; isActive: boolean };
type UserPage = { users: AppUser[]; nextCursor: string | null };

async function fetchUsers(after?: string, signal?: AbortSignal): Promise<UserPage> {
  const query = after ? '?after=' + encodeURIComponent(after) : '';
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
  const [busy, setBusy] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    fetchUsers(undefined, controller.signal).then(page => {
      if (!controller.signal.aborted) { setUsers(page.users); setCursor(page.nextCursor); }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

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
      const page = await fetchUsers(cursor);
      setUsers(previous => [...previous, ...page.users]);
      setCursor(page.nextCursor);
    } catch { setFailed(true); }
    finally { setLoading(false); }
  }

  async function changeStatus() {
    if (!target || busy) return;
    setBusy(true);
    setActionFailed(false);
    const isActive = !target.isActive;
    try {
      const response = await fetch('/api/admin/users/' + encodeURIComponent(target.id) + '/active', {
        method: 'PATCH', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive }),
      });
      if (!response.ok) throw new Error('Unable to change status');
      setUsers(previous => previous.map(user => user.id === target.id ? { ...user, isActive } : user));
      setTarget(null);
    } catch { setActionFailed(true); }
    finally { setBusy(false); }
  }

  return (
    <div className="admin-users-page">
      <h1>{ar ? 'إدارة المستخدمين' : 'User management'}</h1>
      <p>{ar ? 'تحكم في إمكانية تسجيل الدخول إلى التطبيق.' : 'Manage access to the application.'}</p>
      {loading && <p role="status">{ar ? 'جاري التحميل…' : 'Loading…'}</p>}
      {failed && <div role="alert">
        <p>{ar ? 'تعذر تحميل المستخدمين.' : 'Unable to load users.'}</p>
        <button type="button" onClick={() => cursor ? void loadMore() : setAttempt(n => n + 1)}>
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>}
      <div className="admin-users-list">
        {users.map(user => <article className="admin-user-row" key={user.id}>
          <div className="admin-user-info">
            <strong><bdi>{user.name}</bdi></strong>
            <span><bdi>{user.email}</bdi></span>
            <small>{user.appRole === 'admin' ? (ar ? 'مدير التطبيق' : 'App admin') : (ar ? 'مستخدم' : 'User')}
              {' · '}{user.isActive ? (ar ? 'نشط' : 'Active') : (ar ? 'معطل' : 'Inactive')}</small>
          </div>
          <button type="button" disabled={user.id === currentUserId}
            onClick={() => { setActionFailed(false); setTarget(user); }}>
            {user.isActive ? (ar ? 'تعطيل' : 'Deactivate') : (ar ? 'تفعيل' : 'Activate')}
          </button>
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
          <h2 id="admin-status-title">{target.isActive
            ? (ar ? 'تأكيد تعطيل الحساب' : 'Confirm deactivation')
            : (ar ? 'تأكيد تفعيل الحساب' : 'Confirm activation')}</h2>
          <p>{target.isActive
            ? (ar ? 'سيتم إنهاء جلسات المستخدم ومنعه من تسجيل الدخول.' : 'This ends the user’s sessions and blocks sign-in.')
            : (ar ? 'سيتمكن المستخدم من تسجيل الدخول مجددًا.' : 'The user can sign in again.')}</p>
          <strong><bdi>{target.name}</bdi></strong>
          {actionFailed && <p role="alert">{ar ? 'تعذر تغيير حالة الحساب.' : 'Unable to change account status.'}</p>}
          <div className="admin-status-actions">
            <button type="button" className="admin-status-primary" disabled={busy} onClick={() => void changeStatus()}>
              {busy ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'تأكيد' : 'Confirm')}
            </button>
            <button type="button" disabled={busy} onClick={() => setTarget(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
          </div>
        </>}
      </dialog>
    </div>
  );
}
