import { useEffect, useState } from 'react';
import { Route, Routes, Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';

import { AvatarMenu, type AccountProfile } from './components/AvatarMenu';
import { AdminCategoriesPage, AdminItemsPage, CatalogPage } from './features/request-categories';
import { RequestsPage, QuickRequestDialog } from './features/requests';
import { FamilyPage } from './pages/family/FamilyPage';
import { useFamilyWorkspace } from './families/useFamilyWorkspace';
import { LoadingIndicator } from './components/LoadingIndicator';
import { SettingsPage } from './pages/settings/SettingsPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileHeader } from './components/MobileHeader';
import { messages, type Locale } from './i18n';
import { routes } from './routes';
import { EmptyState } from './components/ui';
import { AdminUsersPage, userProfileApi, type UserProfile } from './features/users';
import { isAppRole, type AppRole } from '../shared/app-role';
import { HomePage } from './pages/home/HomePage';
import { formatUserDisplayName } from './utils/format-user-display-name';

export function App({
  locale,
  setLocale,
  onSignOut,
  user,
}: {
  locale: Locale;
  user: AccountProfile;
  setLocale: (locale: Locale) => void;
  onSignOut: () => Promise<void>;
}) {
  const [viewer, setViewer] = useState<
    | {
        id: string;
        appRole: AppRole;
        displayName: string | null;
        phone: string | null;
      }
    | null
    | undefined
  >(undefined);
  useEffect(() => {
    const controller = new AbortController();
    setViewer(undefined);
    userProfileApi
      .current(controller.signal)
      .then(({ user: account }) => {
        if (!isAppRole(account.appRole)) throw new Error('Invalid app role');
        if (!controller.signal.aborted)
          setViewer({
            id: account.id,
            appRole: account.appRole,
            displayName: account.displayName,
            phone: account.phone,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted) setViewer(null);
      });
    return () => controller.abort();
  }, [user.email]);
  const accountProfile = {
    ...user,
    displayName: viewer?.displayName ?? null,
    phone: viewer?.phone ?? null,
  };

  const familyWorkspace = useFamilyWorkspace(viewer?.id);
  const [quickFamilyId, setQuickFamilyId] = useState<string | null>(null);
  const [requestRevision, setRequestRevision] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('baytna.sidebar.collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('baytna.sidebar.collapsed', String(collapsed));
    } catch {}
  }, [collapsed]);

  const location = useLocation();
  const t = messages[locale];
  const selectedFamily = familyWorkspace.selected;
  const accountLabel =
    location.pathname === '/admin/users'
      ? locale === 'ar'
        ? 'إدارة المستخدمين'
        : 'User management'
      : location.pathname === '/admin/categories'
        ? t.sharedCategoryCatalog
        : location.pathname === '/admin/items'
          ? t.sharedItemCatalog
          : location.pathname === '/profile'
            ? locale === 'ar'
              ? 'الملف الشخصي'
              : 'Profile'
            : undefined;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';

    try {
      localStorage.setItem('baytna.locale', locale);
    } catch {}
  }, [locale]);

  useEffect(() => {
    setExpanded(false);
  }, [location.pathname]);

  const current = routes.find((route) => route.path === location.pathname);
  const pageLabel =
    (location.pathname === '/' ? selectedFamily?.name : accountLabel) ??
    (current ? t[current.label] : t.notFound);

  useEffect(() => {
    document.title = pageLabel + ' | YuMes ' + (locale === 'ar' ? 'بيتنا' : 'Baytna');
  }, [pageLabel, locale]);

  return (
    <div className={'app' + (collapsed ? ' sidebar-collapsed' : '')}>
      <a className="skip" href="#content">
        {t.skip}
      </a>

      <Sidebar
        workspace={familyWorkspace}
        locale={locale}
        isAppAdmin={viewer?.appRole === 'admin'}
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
        onNavigate={() => setExpanded(false)}
      />

      <div className="shell">
        <MobileHeader
          workspace={familyWorkspace}
          isAppAdmin={viewer?.appRole === 'admin'}
          locale={locale}
          accountMenu={
            <AvatarMenu
              user={accountProfile}
              locale={locale}
              onLocaleChange={setLocale}
              onSignOut={onSignOut}
            />
          }
          open={expanded}
          onOpenChange={setExpanded}
        />

        <header className="topbar">
          <button
            type="button"
            className="desktop-menu-toggle"
            aria-label={collapsed ? t.expandSidebar : t.collapseSidebar}
            title={collapsed ? t.expandSidebar : t.collapseSidebar}
            aria-expanded={!collapsed}
            aria-controls="navigation"
            onClick={() => setCollapsed((value) => !value)}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <span className="breadcrumb">
            <bdi>{pageLabel}</bdi>
          </span>
          <AvatarMenu
            user={accountProfile}
            locale={locale}
            onLocaleChange={setLocale}
            onSignOut={onSignOut}
          />
        </header>

        <main id="content" tabIndex={-1}>
          <Routes>
            <Route
              path="/admin/users"
              element={
                viewer === undefined ? (
                  <p role="status">{locale === 'ar' ? 'جاري التحميل…' : 'Loading…'}</p>
                ) : viewer?.appRole === 'admin' ? (
                  <AdminUsersPage
                    locale={locale}
                    currentUserId={viewer.id}
                    subtitle={t.userManagementSubtitle}
                  />
                ) : (
                  <p role="alert">{locale === 'ar' ? 'غير مصرح بالوصول.' : 'Access denied.'}</p>
                )
              }
            />
            <Route
              path="/admin/categories"
              element={
                viewer === undefined ? (
                  <LoadingIndicator locale={locale} />
                ) : viewer?.appRole === 'admin' ? (
                  <AdminCategoriesPage locale={locale} subtitle={t.sharedCategoryCatalogSubtitle} />
                ) : (
                  <p role="alert">{locale === 'ar' ? 'غير مصرح بالوصول.' : 'Access denied.'}</p>
                )
              }
            />
            <Route
              path="/admin/items"
              element={
                viewer === undefined ? (
                  <LoadingIndicator locale={locale} />
                ) : viewer?.appRole === 'admin' ? (
                  <AdminItemsPage locale={locale} subtitle={t.sharedItemCatalogSubtitle} />
                ) : (
                  <p role="alert">{locale === 'ar' ? 'غير مصرح للوصول.' : 'Access denied.'}</p>
                )
              }
            />
            <Route
              path="/settings"
              element={
                <SettingsPage
                  locale={locale}
                  setLocale={setLocale}
                  onSignOut={onSignOut}
                  subtitle={t.settingsSubtitle}
                />
              }
            />
            <Route
              path="/profile"
              element={
                <ProfilePage
                  user={accountProfile}
                  locale={locale}
                  subtitle={t.profileSubtitle}
                  onProfileUpdated={(profile: UserProfile) => {
                    setViewer((current) => (current ? { ...current, ...profile } : current));
                  }}
                />
              }
            />
            <Route
              path="/family"
              element={
                viewer === undefined ? (
                  <LoadingIndicator locale={locale} />
                ) : viewer ? (
                  <FamilyPage
                    key={viewer.id}
                    locale={locale}
                    workspace={familyWorkspace}
                    currentUserId={viewer.id}
                    subtitle={t.myFamiliesSubtitle}
                  />
                ) : (
                  <p role="alert">
                    {locale === 'ar'
                      ? 'تعذر تحميل الحساب. أعد تحميل الصفحة.'
                      : 'Unable to load your account. Refresh the page.'}
                  </p>
                )
              }
            />
            <Route
              path="/request-catalog"
              element={
                viewer === undefined || familyWorkspace.loading ? (
                  <LoadingIndicator locale={locale} />
                ) : viewer && familyWorkspace.selected ? (
                  <CatalogPage
                    key={viewer.id + ':' + familyWorkspace.selected.id}
                    familyId={familyWorkspace.selected.id}
                    responsible={familyWorkspace.selected.role === 'responsible'}
                    locale={locale}
                    subtitle={t.requestCatalogSubtitle}
                  />
                ) : (
                  <p role="status">
                    {locale === 'ar' ? 'اختر بيتاً أولاً.' : 'Select a home first.'}{' '}
                    <Link to="/family">{t.myFamilies}</Link>
                  </p>
                )
              }
            />
            <Route
              path="/requests"
              element={
                viewer === undefined || (viewer && familyWorkspace.loading) ? (
                  <LoadingIndicator locale={locale} />
                ) : viewer && familyWorkspace.selected ? (
                  <RequestsPage
                    key={viewer.id + ':' + familyWorkspace.selected.id}
                    familyId={familyWorkspace.selected.id}
                    currentUserId={viewer.id}
                    locale={locale}
                    revision={requestRevision}
                    subtitle={t.requestsSubtitle}
                  />
                ) : (
                  <p role="status">
                    {locale === 'ar' ? 'اختر بيتاً أولاً.' : 'Select a home first.'}{' '}
                    <Link to="/family">{t.myFamilies}</Link>
                  </p>
                )
              }
            />
            <Route
              path="/"
              element={
                viewer === undefined || (viewer && familyWorkspace.loading) ? (
                  <LoadingIndicator locale={locale} />
                ) : viewer === null ? (
                  <EmptyState
                    title={locale === 'ar' ? 'تعذر تحميل الحساب' : 'Unable to load your account'}
                    description={
                      locale === 'ar'
                        ? 'أعد تحميل الصفحة للمحاولة مرة أخرى.'
                        : 'Refresh the page to try again.'
                    }
                  />
                ) : familyWorkspace.failed ? (
                  <div className="home-family-state">
                    <EmptyState
                      title={locale === 'ar' ? 'تعذر تحميل البيوت' : 'Unable to load homes'}
                      description={
                        locale === 'ar'
                          ? 'حاول مرة أخرى لعرض لوحة متابعة البيت.'
                          : 'Try again to load your household overview.'
                      }
                    />
                    <button
                      type="button"
                      className="home-action-link"
                      onClick={() => familyWorkspace.refresh()}
                    >
                      {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
                    </button>
                  </div>
                ) : selectedFamily ? (
                  <HomePage
                    key={viewer.id + ':' + selectedFamily.id}
                    familyId={selectedFamily.id}
                    familyName={selectedFamily.name}
                    displayName={formatUserDisplayName(accountProfile)}
                    locale={locale}
                    requestRevision={requestRevision}
                    onNewRequest={() => setQuickFamilyId(selectedFamily.id)}
                  />
                ) : (
                  <div className="home-family-state">
                    <EmptyState
                      title={locale === 'ar' ? 'ابدأ باختيار بيتك' : 'Choose your home'}
                      description={
                        locale === 'ar'
                          ? 'اختر بيتًا أو أنشئ بيتًا جديدًا لعرض طلباته.'
                          : 'Select or create a home to see its requests.'
                      }
                    />
                    <Link className="home-action-link" to="/family">
                      {t.myFamilies}
                    </Link>
                  </div>
                )
              }
            />

            {routes
              .filter(
                (route) =>
                  route.path !== '/' &&
                  route.path !== '/settings' &&
                  route.path !== '/family' &&
                  route.path !== '/requests' &&
                  route.path !== '/request-catalog',
              )
              .map((route) => (
                <Route
                  key={route.path}
                  path={route.path}
                  element={
                    <>
                      <div className="page-heading-copy">
                        <h1>{t[route.label]}</h1>
                        <p className="page-subtitle">{t[route.subtitle]}</p>
                      </div>
                      <EmptyState title={t.pending} description={t.empty} />
                    </>
                  }
                />
              ))}

            <Route
              path="*"
              element={
                <>
                  <h1>{t.notFound}</h1>
                  <Link to="/">{t.home}</Link>
                </>
              }
            />
          </Routes>
        </main>

        <MobileBottomNav
          locale={locale}
          canCreateRequest={
            !!viewer &&
            !!familyWorkspace.selected &&
            !familyWorkspace.loading &&
            !familyWorkspace.failed
          }
          onNewRequest={() => setQuickFamilyId(familyWorkspace.selected?.id ?? null)}
        />
        {viewer && quickFamilyId && quickFamilyId === familyWorkspace.selected?.id && (
          <QuickRequestDialog
            key={viewer.id + ':' + quickFamilyId}
            familyId={quickFamilyId}
            locale={locale}
            onClose={() => setQuickFamilyId(null)}
            onSaved={() => {
              setQuickFamilyId(null);
              setRequestRevision((value) => value + 1);
            }}
          />
        )}
      </div>
    </div>
  );
}
