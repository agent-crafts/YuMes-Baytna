import { useEffect, useRef, useState } from 'react';
import { Download, LogOut, Monitor, Shield, Smartphone, UserRound, Palette, Globe, Sun, Moon, CalendarDays, Coins } from 'lucide-react';
import { auth } from '../../auth/api/auth.client';
import { SettingsSelect, CountryFlag } from '../../components/SettingsSelect';
import { SignOutDialog } from '../../components/SignOutDialog';
import { Link } from 'react-router-dom';
import { VERSION } from '../../../shared/version';
import { openInstallDialog, useInstallState } from '../../pwa';
import { updatePreferences, usePreferences, type Preferences } from '../../theme';
import type { Locale } from '../../i18n';
import { localizeDigits, numberLocale } from '../../utils/localized-numbers';
import './settings.css';

type SessionRow = { id: string; createdAt: string | Date; userAgent?: string | null };

export function SettingsPage({ locale, setLocale, onSignOut, subtitle }: {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  onSignOut: () => Promise<void>;
  subtitle: string;
}) {
  const ar = locale === 'ar';
  const prefs = usePreferences();
  const installState = useInstallState();
  const [notice, setNotice] = useState('');
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [currentId, setCurrentId] = useState('');
  const [sessionsFailed, setSessionsFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirm = useRef<HTMLDialogElement>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(
    () => 'Notification' in window ? Notification.permission : 'unsupported',
  );

  async function loadSessions() {
    setSessionsFailed(false);
    try {
      const result = await auth.listSessions();
      setSessions(result.sessions);
      setCurrentId(result.currentSessionId);
    } catch {
      setSessionsFailed(true);
    }
  }

  useEffect(() => { void loadSessions(); }, []);

  async function revokeOthers() {
    if (busy || !window.confirm(ar ? 'إنهاء جميع الجلسات الأخرى؟' : 'End all other sessions?')) return;
    setBusy(true);
    try {
      await auth.revokeOtherSessions();
      await loadSessions();
      setNotice(ar ? 'تم إنهاء الجلسات الأخرى.' : 'Other sessions ended.');
    } catch {
      setNotice(ar ? 'تعذر إنهاء الجلسات.' : 'Unable to end sessions.');
    } finally { setBusy(false); }
  }

  async function askNotifications() {
    if (!('Notification' in window)) return;
    try { setNotificationPermission(await Notification.requestPermission()); }
    catch { setNotice(ar ? 'تعذر طلب إذن الإشعارات.' : 'Unable to request notification permission.'); }
  }

  const regionalLocale = ar ? 'ar-EG' : 'en-GB';
  const dateLocale = numberLocale(locale, regionalLocale);
  const dateSample = prefs.date === 'iso'
    ? localizeDigits('2026-01-15', locale)
    : new Intl.DateTimeFormat(dateLocale).format(new Date(2026, 0, 15));
  const formatSessionDate = new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium' }).format;
  const currencyLocale = numberLocale(locale, prefs.currency === 'USD' ? 'en-US' : regionalLocale);
  const currencySample = new Intl.NumberFormat(currencyLocale, {
    style: 'currency',
    currency: prefs.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(100);

  return (
    <div className="settings-page">
      <div className="page-heading-copy">
        <h1>{ar ? 'الإعدادات' : 'Settings'}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {notice && <p className="settings-notice" role="status">{notice}</p>}
      <section className="panel settings-group">
        <h2><UserRound size={19} aria-hidden="true" />{ar ? 'الحساب' : 'Account'}</h2>
        <Link className="settings-row settings-action" to="/profile">
          <span><UserRound size={18} aria-hidden="true" />{ar ? 'الملف الشخصي' : 'Profile'}</span>
          <span className="settings-link-arrow" aria-hidden="true">‹</span>
        </Link>
        <SettingsSelect label={ar ? 'اللغة' : 'Language'} icon={<Globe size={18} />} value={locale}
          onChange={(value) => setLocale(value as Locale)}
          options={[
            { value: 'ar', label: 'العربية', icon: <CountryFlag country="eg" /> },
            { value: 'en', label: 'English', icon: <CountryFlag country="gb" /> },
          ]} />
        <button type="button" className="settings-row settings-action settings-signout" onClick={() => confirm.current?.showModal()}>
          <span><LogOut size={18} aria-hidden="true" />{ar ? 'تسجيل الخروج' : 'Sign out'}</span>
          <span className="settings-link-arrow" aria-hidden="true">‹</span>
        </button>
      </section>
      <section className="panel settings-group">
        <h2><Palette size={19} aria-hidden="true" />{ar ? 'التفضيلات' : 'Preferences'}</h2>
        <SettingsSelect label={ar ? 'المظهر' : 'Appearance'} icon={<Palette size={18} />} value={prefs.theme}
          onChange={(value) => updatePreferences({ theme: value as Preferences['theme'] })}
          options={[
            { value: 'system', label: ar ? 'حسب الجهاز' : 'System', icon: <Monitor size={16} /> },
            { value: 'light', label: ar ? 'فاتح' : 'Light', icon: <Sun size={16} /> },
            { value: 'dark', label: ar ? 'داكن' : 'Dark', icon: <Moon size={16} /> },
          ]} />
        <SettingsSelect subtitle={dateSample} label={ar ? 'تنسيق التاريخ' : 'Date format'} icon={<CalendarDays size={18} />} value={prefs.date}
          onChange={(value) => updatePreferences({ date: value as Preferences['date'] })}
          options={[{ value: 'locale', label: ar ? 'حسب اللغة' : 'Locale' }, { value: 'iso', label: 'YYYY-MM-DD' }]} />
        <SettingsSelect subtitle={currencySample} label={ar ? 'العملة' : 'Currency'} icon={<Coins size={18} />} value={prefs.currency}
          onChange={(value) => updatePreferences({ currency: value as Preferences['currency'] })}
          options={[{ value: 'EGP', label: 'EGP' }, { value: 'USD', label: 'USD' }, { value: 'SAR', label: 'SAR' }]} />
        <div className="settings-row">
          <span>{ar ? 'إذن الإشعارات' : 'Notification permission'}</span>
          {notificationPermission === 'default' ? (
            <button type="button" onClick={askNotifications}>{ar ? 'طلب الإذن' : 'Request permission'}</button>
          ) : <span className="settings-hint">{notificationPermission === 'granted' ? (ar ? 'مسموح' : 'Allowed') : notificationPermission === 'denied' ? (ar ? 'محظور' : 'Blocked') : (ar ? 'غير مدعوم' : 'Unsupported')}</span>}
        </div>
        <p className="settings-hint">{ar ? 'إرسال الإشعارات غير مفعّل حاليًا.' : 'Notification delivery is not enabled yet.'}</p>
      </section>
      <section className="panel settings-group">
        <h2><Smartphone size={19} aria-hidden="true" />{ar ? 'التطبيق' : 'App'}</h2>
        <div className="settings-row"><span>{ar ? 'تثبيت التطبيق' : 'Install app'}</span>
          {installState === 'installed' ? <span>{ar ? 'مثبت' : 'Installed'}</span> : (
            <button type="button" className="settings-primary" onClick={openInstallDialog}><Download size={16} aria-hidden="true" /> {ar ? 'تثبيت' : 'Install'}</button>
          )}
        </div>
        <div className="settings-row"><span>{ar ? 'الإصدار' : 'Version'}</span><bdi>{VERSION}</bdi></div>
      </section>
      <section className="panel settings-group">
        <h2><Shield size={19} aria-hidden="true" />{ar ? 'الخصوصية' : 'Privacy'}</h2>
        <h3><Monitor size={16} aria-hidden="true" /> {ar ? 'الجلسات النشطة' : 'Active sessions'}</h3>
        {sessionsFailed ? <button type="button" onClick={loadSessions}>{ar ? 'إعادة تحميل الجلسات' : 'Retry sessions'}</button> :
          sessions === null ? <p role="status">{ar ? 'جاري التحميل…' : 'Loading…'}</p> : (
            <ul className="settings-sessions">
              {sessions.map((session) => (
                <li key={session.id}>
                  <span>{session.id === currentId ? (ar ? 'الجلسة الحالية' : 'Current session') : (ar ? 'جلسة أخرى' : 'Other session')}</span>
                  <small>
                    {prefs.date === 'iso'
                      ? localizeDigits(new Date(String(session.createdAt)).toISOString().slice(0, 10), locale)
                      : formatSessionDate(new Date(String(session.createdAt)))}
                  </small>
                </li>
              ))}
            </ul>
          )}
        {sessions && sessions.some((session) => session.id !== currentId) && (
          <button type="button" disabled={busy} onClick={revokeOthers}>{ar ? 'إنهاء الجلسات الأخرى' : 'End other sessions'}</button>
        )}
        <details>
          <summary>{ar ? 'بيانات الخصوصية' : 'Privacy information'}</summary>
          <p className="settings-hint">{ar ? 'يستخدم بيتنا بيانات حساب Google لإنشاء حسابك وإدارة جلسات الدخول. تُحفظ تفضيلات العرض على هذا الجهاز.' : 'Baytna uses Google account details to create your account and manage sign-in sessions. Display preferences are stored on this device.'}</p>
        </details>
      </section>
      <SignOutDialog dialogRef={confirm} locale={locale} onSignOut={onSignOut} />
    </div>
  );
}
