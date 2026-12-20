import { useEffect, useState } from 'react';
import { Route, Routes, Link, useLocation } from 'react-router-dom';

import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileHeader } from './components/MobileHeader';
import { initialLocale, messages, type Locale } from './i18n';
import { routes } from './routes';
import { EmptyState, Metric } from './components/ui';

export function App() {
  const [locale, setLocale] = useState<Locale>(initialLocale);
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
      (current ? t[current.label] : t.notFound) +
      ' | YuMes ' +
      (locale === 'ar' ? 'بيتنا' : 'Baytna');
  }, [current, t, locale]);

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
          onLocaleChange={setLocale}
          open={expanded}
          onOpenChange={setExpanded}
        />

        <header className="topbar">
          <span className="breadcrumb">{current ? t[current.label] : t.notFound}</span>
          <label className="language">
            {t.language}
            <select value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
              <option value="ar" lang="ar">العربية</option>
              <option value="en" lang="en">English</option>
            </select>
          </label>
        </header>

        <main id="content" tabIndex={-1}>
          <Routes>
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

            {routes.filter((route) => route.path !== '/').map((route) => (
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
