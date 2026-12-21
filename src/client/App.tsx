import { useEffect, useState } from 'react';
import { Route, Routes, Link, useLocation } from 'react-router-dom';

import { AvatarMenu, type AccountProfile } from './components/AvatarMenu';
import { SettingsPage } from './pages/settings/SettingsPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileHeader } from './components/MobileHeader';
import { messages, type Locale } from './i18n';
import { routes } from './routes';
import { EmptyState, Metric } from './components/ui';

export function App({ locale, setLocale, onSignOut, user }: {
  locale: Locale;
  user: AccountProfile;
  setLocale: (locale: Locale) => void;
  onSignOut: () => Promise<void>;
}) {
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
  const accountLabel = location.pathname === '/profile'
    ? (locale === 'ar' ? 'الملف الشخصي' : 'Profile')
    : location.pathname === '/family'
      ? (locale === 'ar' ? 'العائلة' : 'Family')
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

  useEffect(() => {
    document.title =
      (accountLabel ?? (current ? t[current.label] : t.notFound)) +
      ' | YuMes ' +
      (locale === 'ar' ? 'بيتنا' : 'Baytna');
  }, [current, t, locale, accountLabel]);

  return (
    <div className={'app' + (collapsed ? ' sidebar-collapsed' : '')}>
      <a className="skip" href="#content">
        {t.skip}
      </a>

      <Sidebar
        locale={locale}
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
        onNavigate={() => setExpanded(false)}
      />

      <div className="shell">
        <MobileHeader
          locale={locale}
          accountMenu={<AvatarMenu user={user} locale={locale} onLocaleChange={setLocale} onSignOut={onSignOut} />}
          open={expanded}
          onOpenChange={setExpanded}
        />

        <header className="topbar">
          <span className="breadcrumb">{accountLabel ?? (current ? t[current.label] : t.notFound)}</span>
          <AvatarMenu user={user} locale={locale} onLocaleChange={setLocale} onSignOut={onSignOut} />
        </header>

        <main id="content" tabIndex={-1}>
          <Routes>
            <Route path="/settings" element={<SettingsPage locale={locale} setLocale={setLocale} onSignOut={onSignOut} />} />
            <Route path="/profile" element={<ProfilePage user={user} locale={locale} />} />
            <Route path="/family" element={<><h1>{locale === 'ar' ? 'العائلة' : 'Family'}</h1><EmptyState title={locale === 'ar' ? 'بدون عائلة' : 'No Family'} description={t.empty} /></>} />
            <Route
              path="/"
              element={
                <>
                  <p className="kicker">{t.workspace}</p>
                  <h1>{t.overview}</h1>

                  <section className="hero">
                    <h2>{t.welcome}</h2>
                    <p>{t.description}</p>
                  </section>

                  <div className="metrics">
                    {[t.requests, t.expenses, t.payments, t.balance].map((label) => (
                      <Metric key={label} label={label} />
                    ))}
                  </div>

                  <EmptyState title={t.activity} description={t.activityDescription} />
                </>
              }
            />

            {routes.filter((route) => route.path !== '/' && route.path !== '/settings').map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={
                  <>
                    <h1>{t[route.label]}</h1>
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

        <MobileBottomNav locale={locale} />
      </div>
    </div>
  );
}
