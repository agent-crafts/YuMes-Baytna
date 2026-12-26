import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, Settings, UserRound } from 'lucide-react';

import type { Locale } from '../../i18n';
import { formatUserDisplayName } from '../../utils/format-user-display-name';
import { Avatar, type AccountProfile } from '../AccountAvatar';
import { SignOutDialog } from '../SignOutDialog';
import './avatar-menu.css';

export type { AccountProfile } from '../AccountAvatar';

export function AvatarMenu({ user, locale, onSignOut }: {
  user: AccountProfile;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  onSignOut: () => Promise<void>;
}) {
  const ar = locale === 'ar';
  const [open, setOpen] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return;

    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }

    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }

    const media = window.matchMedia('(min-width: 721px)');
    const resize = () => setOpen(false);

    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    media.addEventListener('change', resize);

    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      media.removeEventListener('change', resize);
    };
  }, [open]);

  return (
    <div className="account-menu" ref={root} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button
        ref={trigger}
        type="button"
        className="account-trigger"
        aria-label={ar ? 'قائمة الحساب' : 'Account menu'}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar user={user} />
      </button>

      <SignOutDialog dialogRef={confirmation} locale={locale} onSignOut={onSignOut} onClose={() => trigger.current?.focus()} />

      {open && (
        <div id={id} className="account-dropdown">
          <div className="account-summary">
            <Avatar user={user} />
            <div className="account-details">
              <strong><bdi>{formatUserDisplayName(user)}</bdi></strong>
              <span className="account-email"><bdi>{user.email}</bdi></span>
            </div>
          </div>

          <div className="account-actions">
            <Link to="/profile" onClick={() => setOpen(false)}><UserRound />{ar ? 'الملف الشخصي' : 'Profile'}</Link>
            <Link to="/settings" onClick={() => setOpen(false)}><Settings />{ar ? 'الإعدادات' : 'Settings'}</Link>
          </div>

          <div className="account-actions account-exit">
            <button type="button" onClick={() => {
              setOpen(false);
              confirmation.current?.showModal();
            }}>
              <LogOut />{ar ? 'تسجيل الخروج' : 'Sign out'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
