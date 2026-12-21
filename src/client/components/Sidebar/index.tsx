import { NavLink, Link } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, UsersRound } from 'lucide-react';

import { Brand } from '../../../components/Brand';
import { VERSION } from '../../../shared/version';
import { messages, type Locale } from '../../i18n';
import { routes, navGroups } from '../../routes';

export function Sidebar({
  locale,
  collapsed,
  isAppAdmin,
  onToggle,
  onNavigate,
}: {
  locale: Locale;
  collapsed: boolean;
  isAppAdmin: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const t = messages[locale];
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = collapsed ? t.expandSidebar : t.collapseSidebar;

  return (
    <aside className="sidebar" id="navigation">
      <Link
        to="/"
        onClick={onNavigate}
        className="brand-link"
        aria-label={locale === 'ar' ? 'YuMes بيتنا' : 'YuMes Baytna'}
      >
        <Brand locale={locale} />
      </Link>

      <Navigation locale={locale} isAppAdmin={isAppAdmin} onNavigate={onNavigate} />

      <div className="sidebar-footer">
        <small className="sidebar-version">v{VERSION}</small>
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggle}
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!collapsed}
          aria-controls="navigation"
        >
          <ToggleIcon className="nav-icon directional-icon" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}

export function Navigation({ locale, isAppAdmin, onNavigate }: { locale: Locale; isAppAdmin: boolean; onNavigate: () => void }) {
  const t = messages[locale];

  return (
    <nav aria-label={t.navigation}>
      {navGroups.map((group) => (
        <div
          className="nav-group"
          key={group ?? 'overview'}
          role={group ? 'group' : undefined}
          aria-label={group ? t[group] : undefined}
        >
          {group && <p className="nav-group-label" aria-hidden="true">{t[group]}</p>}

          {routes.filter((route) => route.group === group).map((route) => (
            <NavLink
              key={route.path}
              to={route.path}
              end
              onClick={onNavigate}
              aria-label={t[route.label]}
              title={t[route.label]}
            >
              <route.icon className="nav-icon" aria-hidden="true" focusable="false" />
              <span className="nav-label">{t[route.label]}</span>
            </NavLink>
          ))}
          {group === 'systemGroup' && isAppAdmin && (
            <NavLink to="/admin/users" end onClick={onNavigate} title={t.userManagement} aria-label={t.userManagement}>
              <UsersRound className="nav-icon" aria-hidden="true" />
              <span className="nav-label">{t.userManagement}</span>
            </NavLink>
          )}
        </div>
      ))}
    </nav>
  );
}
