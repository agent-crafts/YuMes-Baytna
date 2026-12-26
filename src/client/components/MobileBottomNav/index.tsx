import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Plus,
  X,
  House,
  ClipboardPlus,
  Receipt,
  Wallet,
  CreditCard,
  HandCoins,
  CalendarPlus,
} from 'lucide-react';

import { mobileTabs, quickActions } from '../../routes';
import { messages, type Locale } from '../../i18n';

const actionIcons = [ClipboardPlus, Receipt, Wallet, CreditCard, HandCoins, CalendarPlus] as const;

export function MobileBottomNav({ locale, onNewRequest, canCreateRequest }: { locale: Locale; onNewRequest: () => void; canCreateRequest: boolean }) {
  const t = messages[locale];
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 721px)');
    const reset = () => {
      if (media.matches) setOpen(false);
    };

    media.addEventListener('change', reset);
    reset();

    return () => media.removeEventListener('change', reset);
  }, []);

  useEffect(() => {
    const node = dialog.current;
    if (!open || !node) return;

    const previous = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';
    close.current?.focus();

    return () => {
      if (node.open) node.close();
      document.body.style.overflow = previous;
      if (trigger.current?.getClientRects().length) trigger.current.focus();
    };
  }, [open]);

  const renderTab = (route: (typeof mobileTabs)[number]) => {
    const Icon = route.path === '/' ? House : route.icon;

    return (
      <NavLink key={route.path} to={route.path} end className="bottom-tab">
        <span className="bottom-tab-icon">
          <Icon aria-hidden="true" />
        </span>
        <span>{route.path === '/' ? t.mobileHome : t[route.label]}</span>
      </NavLink>
    );
  };

  return (
    <>
      <nav className="mobile-bottom-nav" aria-label={t.bottomNavigation}>
        {mobileTabs.slice(0, 2).map(renderTab)}

        <button
          ref={trigger}
          type="button"
          className="bottom-tab bottom-add"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="quick-add"
          onClick={() => setOpen(true)}
        >
          <span className="bottom-add-icon">
            <Plus aria-hidden="true" />
          </span>
          <span>{t.add}</span>
        </button>

        {mobileTabs.slice(2).map(renderTab)}
      </nav>

      <dialog
        ref={dialog}
        id="quick-add"
        className="quick-add-dialog"
        aria-labelledby="quick-add-title"
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        <section className="quick-add-panel">
          <header className="quick-add-heading">
            <h2 id="quick-add-title">{t.quickAdd}</h2>
            <button ref={close} type="button" aria-label={t.close} onClick={() => setOpen(false)}>
              <X aria-hidden="true" />
            </button>
          </header>

          <p>{t.empty}</p>

          <div className="quick-add-grid">
            {quickActions.map((action, i) => {
              const Icon = actionIcons[i];

              if (action.label === 'newRequest') return (
                <NavLink key={action.label} to={location.pathname + location.search} aria-disabled={!canCreateRequest} onClick={event => {
                  event.preventDefault();
                  if (!canCreateRequest) return;
                  setOpen(false);
                  onNewRequest();
                }}>
                  <Icon aria-hidden="true" />
                  <span>{t[action.label]}</span>
                </NavLink>
              );
              return (
                <NavLink key={action.label} to={action.path} onClick={() => setOpen(false)}>
                  <Icon aria-hidden="true" />
                  <span>{t[action.label]}</span>
                  <small>{t.pending}</small>
                </NavLink>
              );
            })}
          </div>
        </section>
      </dialog>
    </>
  );
}
