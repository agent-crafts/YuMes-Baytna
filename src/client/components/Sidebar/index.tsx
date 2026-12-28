import { NavLink, Link } from 'react-router-dom';
import { FolderTree, Package, PanelLeftClose, PanelLeftOpen, UsersRound } from 'lucide-react';

import { Brand } from '../../../components/Brand';
import { VERSION } from '../../../shared/version';
import { messages, type Locale } from '../../i18n';
import { routes, navGroups } from '../../routes';
import type { FamilyWorkspace } from '../../features/families/hooks/useFamilyWorkspace';
import './family-selector.css';

export function Sidebar({
  locale,
  workspace,
  collapsed,
  isAppAdmin,
  onToggle,
  onNavigate,
}: {
  locale: Locale;
  workspace: FamilyWorkspace;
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

      <Navigation locale={locale} workspace={workspace} isAppAdmin={isAppAdmin} onNavigate={onNavigate} />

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

export function Navigation({ locale, workspace, isAppAdmin, onNavigate }: { locale: Locale; workspace: FamilyWorkspace; isAppAdmin: boolean; onNavigate: () => void }) {
  const t = messages[locale];

  return (
    <nav aria-label={t.navigation}>
      <div className="sidebar-family-selector">
        <select
          aria-label={locale === 'ar' ? 'اختيار البيت' : 'Select home'}
          title={workspace.selected?.name}
          value={workspace.selected?.id ?? ''}
          disabled={workspace.loading || workspace.failed || !workspace.families.length}
          onChange={event => workspace.select(event.target.value)}
        >
          {!workspace.selected && (
            <option value="">
              {workspace.loading ? (locale === 'ar' ? 'جاري التحميل…' : 'Loading…') : workspace.failed ? (locale === 'ar' ? 'تعذر تحميل البيوت' : 'Unable to load homes') : (locale === 'ar' ? 'لا توجد بيوت' : 'No homes')}
            </option>
          )}
          {workspace.families.map(family => (
            <option key={family.id} value={family.id}>{family.name}</option>
          ))}
        </select>
      </div>
      {navGroups.map((group) => (
        <div
          className="nav-group"
          key={group ?? 'overview'}
          role={group ? 'group' : undefined}
          aria-label={group ? t[group] : undefined}
        >
          {group && <p className="nav-group-label" aria-hidden="true">{t[group]}</p>}

          {routes
            .filter((route) => route.group === group && route.path !== '/shopping')
            .map((route) => (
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
            <>
              <NavLink to="/admin/users" end onClick={onNavigate} title={t.userManagement} aria-label={t.userManagement}>
                <UsersRound className="nav-icon" aria-hidden="true" />
                <span className="nav-label">{t.userManagement}</span>
              </NavLink>
              <NavLink
                to="/admin/categories"
                end
                onClick={onNavigate}
                title={t.sharedCategoryCatalog}
                aria-label={t.sharedCategoryCatalog}
              >
                <FolderTree className="nav-icon" aria-hidden="true" />
                <span className="nav-label">{t.sharedCategoryCatalog}</span>
              </NavLink>
              <NavLink
                to="/admin/items"
                end
                onClick={onNavigate}
                title={t.sharedItemCatalog}
                aria-label={t.sharedItemCatalog}
              >
                <Package className="nav-icon" aria-hidden="true" />
                <span className="nav-label">{t.sharedItemCatalog}</span>
              </NavLink>
            </>
          )}
        </div>
      ))}
    </nav>
  );
}
