import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

import { Brand } from '../../../components/Brand';
import { VERSION } from '../../../shared/version';
import { messages, type Locale } from '../../i18n';
import { Navigation } from '../Sidebar';
import type { FamilyWorkspace } from '../../features/families/hooks/useFamilyWorkspace';

export function MobileHeader({
  locale,
  workspace,
  accountMenu,
  isAppAdmin,
  open,
  onOpenChange,
}: {
  locale: Locale;
  workspace: FamilyWorkspace;
  accountMenu: ReactNode;
  isAppAdmin: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = messages[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const node = dialog.current;
    if (!node || !open) return;

    const previousOverflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();

    return () => {
      if (node.open) node.close();
      document.body.style.overflow = previousOverflow;
      if (trigger.current?.getClientRects().length) trigger.current.focus();
    };
  }, [open]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 721px)');
    const closeOnDesktop = () => {
      if (media.matches) onOpenChange(false);
    };

    media.addEventListener('change', closeOnDesktop);
    closeOnDesktop();

    return () => media.removeEventListener('change', closeOnDesktop);
  }, [onOpenChange]);

  return (
    <>
      <header className="mobile-header">
        <button
          ref={trigger}
          type="button"
          className="mobile-icon-button"
          aria-label={t.menu}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => onOpenChange(true)}
        >
          <Menu aria-hidden="true" />
        </button>

        <Link
          to="/"
          className="mobile-brand"
          aria-label={locale === 'ar' ? 'YuMes بيتنا' : 'YuMes Baytna'}
        >
          <Brand locale={locale} />
        </Link>

        {accountMenu}
      </header>

      <dialog
        ref={dialog}
        id="mobile-navigation"
        className="mobile-drawer"
        aria-labelledby="mobile-navigation-title"
        onCancel={(event) => {
          event.preventDefault();
          onOpenChange(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) onOpenChange(false);
        }}
      >
        <div className="mobile-drawer-panel">
          <div className="mobile-drawer-heading">
            <h2 id="mobile-navigation-title">{t.navigation}</h2>
            <button
              ref={closeButton}
              type="button"
              className="mobile-icon-button"
              aria-label={t.close}
              onClick={() => onOpenChange(false)}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          <Navigation locale={locale} workspace={workspace} isAppAdmin={isAppAdmin} onNavigate={() => onOpenChange(false)} />
          <small className="mobile-drawer-version">v{VERSION}</small>
        </div>
      </dialog>
    </>
  );
}
