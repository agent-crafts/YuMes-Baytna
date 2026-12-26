import type { AppRole } from '../../../../shared/app-role';
import type { Locale } from '../../../i18n';
import { Avatar } from '../../../components/AccountAvatar';
import { formatUserDisplayName } from '../../../utils/format-user-display-name';
import type { useUserEditor } from '../hooks/useUserEditor';
import { userLabels } from '../users.labels';

export function UserEditor({ locale, currentUserId, editor }: { locale: Locale; currentUserId: string; editor: ReturnType<typeof useUserEditor> }) {
  const ar = locale === 'ar';
  const { roleLabel, statusLabel } = userLabels(ar);
  const { dialog, target, setTarget, busy, draftRole, setDraftRole, draftActive, setDraftActive, actionFailed, saveUser } = editor;
  return (
      <dialog ref={dialog} className="admin-user-dialog" aria-labelledby="admin-dialog-title"
        onCancel={event => { event.preventDefault(); if (!busy) setTarget(null); }}
        onClose={() => { if (!busy) setTarget(null); }}>
        {target && <>
          <div className="admin-dialog-identity"><Avatar user={target} /><div className="admin-user-details">
            <strong id="admin-dialog-title"><bdi>{formatUserDisplayName({ name: target.name })}</bdi></strong><span><bdi>{target.email}</bdi></span>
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
  );
}
