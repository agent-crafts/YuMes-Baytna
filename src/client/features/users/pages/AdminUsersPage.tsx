import type { Locale } from '../../../i18n';
import { useUsers } from '../hooks/useUsers';
import { useUserEditor } from '../hooks/useUserEditor';
import { UserTable } from '../components/UserTable';
import { UserEditor } from '../components/UserEditor';
import { UserStatistics } from '../components/UserStatistics';
import '../users.css';

export function AdminUsersPage({ locale, currentUserId }: { locale: Locale; currentUserId: string }) {
  const ar = locale === 'ar';
  const state = useUsers();
  const editor = useUserEditor(currentUserId, state.refresh);
  const { summary, failed } = state;
  return (
    <section className="admin-users-page">
      <div className="admin-users-heading">
        <div>
          <h1>{ar ? 'المستخدمون' : 'Users'}</h1>
          <p>{ar ? 'إدارة صلاحيات المستخدمين وحالة حساباتهم.' : 'Manage user roles and account access.'}</p>
        </div>
      </div>

      {summary && <UserStatistics locale={locale} summary={summary} />}
      {failed && <div role="alert" className="admin-user-feedback">
        <p>{ar ? 'تعذر تحميل المستخدمين.' : 'Unable to load users.'}</p>
        <button type="button" onClick={() => state.refresh()}>{ar ? 'إعادة المحاولة' : 'Retry'}</button>
      </div>}
      <UserTable locale={locale} state={state} openEditor={editor.openEditor} />
      <UserEditor locale={locale} currentUserId={currentUserId} editor={editor} />
    </section>
  );
}
