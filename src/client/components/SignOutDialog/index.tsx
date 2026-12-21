import { useId, useRef, useState, type RefObject } from 'react';
import { LogOut } from 'lucide-react';
import type { Locale } from '../../i18n';
import './sign-out-dialog.css';

export function SignOutDialog({ dialogRef, locale, onSignOut, onClose }: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  locale: Locale;
  onSignOut: () => Promise<void>;
  onClose?: () => void;
}) {
  const ar = locale === 'ar';
  const id = useId();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await onSignOut();
      dialogRef.current?.close();
    } catch {
      setFailed(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialogRef} className="account-confirmation"
      aria-labelledby={id + '-title'} aria-describedby={id + '-description'}
      onClose={() => { setFailed(false); onClose?.(); }}
      onCancel={(event) => { if (lock.current) event.preventDefault(); }}
      onClick={(event) => {
        if (!lock.current && event.target === event.currentTarget) {
          const rect = event.currentTarget.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX > rect.right ||
              event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
        }
      }}>
      <div className="account-confirm-heading">
        <div className="account-confirm-icon"><LogOut size={24} aria-hidden="true" /></div>
        <h2 id={id + '-title'}>{ar ? 'تأكيد تسجيل الخروج' : 'Sign out?'}</h2>
      </div>
      <p id={id + '-description'}>{ar ? 'هل أنت متأكد أنك تريد تسجيل الخروج من بيتنا؟' : 'Are you sure you want to sign out of Baytna?'}</p>
      {failed && <p className="account-confirm-error" role="alert">{ar ? 'تعذر تسجيل الخروج. حاول مرة أخرى.' : 'Unable to sign out. Please try again.'}</p>}
      <div className="account-confirm-actions">
        <button type="button" className="account-confirm-danger" disabled={busy} onClick={signOut}>
          <span role="status">{busy ? (ar ? 'جاري الخروج' : 'Signing out') : (ar ? 'تسجيل الخروج' : 'Sign out')}</span>
        </button>
        <button type="button" autoFocus disabled={busy} onClick={() => dialogRef.current?.close()}>{ar ? 'إلغاء' : 'Cancel'}</button>
      </div>
    </dialog>
  );
}
