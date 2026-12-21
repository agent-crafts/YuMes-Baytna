import { useEffect, useState } from "react";
import { createAuthClient } from "better-auth/react";
import { Globe, ArrowRight } from "lucide-react";

import { App } from "../App";
import { LoadingIndicator } from "../components/LoadingIndicator";
import { initialLocale, type Locale } from "../i18n";
import { Brand } from "../../components/Brand";
import "./auth.css";

const auth = createAuthClient();

function returnUrl(withError: boolean) {
  const url = new URL(window.location.href);
  url.searchParams.delete("authError");
  if (withError) url.searchParams.set("authError", "1");
  return url.pathname + url.search + url.hash;
}

function SessionLoading({ locale }: { locale: Locale }) {
  return (
    <main
      className="session-loading-page"
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      {/* Only neutral placeholders are shown until the session is verified. */}
      <div className="session-loading-preview" aria-hidden="true">
        <div className="session-preview-header">
          <Brand locale={locale} />
          <span />
        </div>
        <div className="session-preview-content">
          <div className="session-preview-title" />
          <div className="session-preview-subtitle" />
          <div className="session-preview-cards">
            <div />
            <div />
          </div>
          <div className="session-preview-list">
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
      <div className="session-loading-backdrop">
        <LoadingIndicator locale={locale} />
      </div>
    </main>
  );
}

export function AuthGate() {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data, isPending, error, refetch } = auth.useSession();
  const ar = locale === "ar";

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = ar ? "rtl" : "ltr";

    try {
      localStorage.setItem("baytna.locale", locale);
    } catch {}
  }, [locale, ar]);

  async function signIn() {
    setBusy(true);
    setFailed(false);

    try {
      const result = await auth.signIn.social({
        provider: "google",
        callbackURL: returnUrl(false),
        errorCallbackURL: returnUrl(true),
      });

      if (result.error) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const result = await auth.signOut();
    if (result.error) throw new Error("Sign out failed");
    await refetch();
  }

  if (data?.user && !error) {
    return (
      <>
        <App
          user={data.user}
          locale={locale}
          setLocale={setLocale}
          onSignOut={signOut}
        />
      </>
    );
  }

  if (isPending && !error) return <SessionLoading locale={locale} />;

  if (error) {
    return (
      <main
        className="auth-session-page"
        lang={locale}
        dir={ar ? "rtl" : "ltr"}
      >
        <div className="auth-session-status">
          <Brand locale={locale} />
          <p role="alert">
            {ar ? "تعذر التحقق من الجلسة." : "Unable to check your session."}
          </p>
          <button
            type="button"
            className="auth-session-retry"
            onClick={() => refetch()}
          >
            {ar ? "إعادة المحاولة" : "Retry connection"}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <section
          className="auth-identity"
          aria-labelledby="auth-identity-heading"
        >
          <div className="auth-brand">
            <Brand locale={locale} />
          </div>

          <div className="auth-identity-copy">
            <p className="auth-kicker">
              {ar ? "01 / إدارة البيت" : "01 / HOUSEHOLD SPACE"}
            </p>
            <h2 id="auth-identity-heading">
              {ar ? "بيتك كله، في مكان واحد." : "Your home, all in one place."}
            </h2>
            <p>
              {ar
                ? "احتياجات البيت، المصاريف والالتزامات، مع كل العيلة."
                : "Household needs, finances and commitments, together with your family."}
            </p>
          </div>

          <div className="auth-blueprint" aria-hidden="true">
            <svg viewBox="0 0 320 150" fill="none" focusable="false">
              <g stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
                <path d="M24 82 147 24 296 91 173 149Z" />
                <path d="M65 63 214 130M106 43 255 110M98 115 221 57M173 149 173 117" />
                <path d="M24 82V50L147 0 296 67V91M147 0V24" opacity=".55" />
                <path d="M65 63V31M221 57V33" opacity=".55" />
                <path
                  d="M48 83 76 70 104 83 76 96Z"
                  fill="currentColor"
                  fillOpacity=".16"
                />
                <path
                  d="M119 49 147 36 175 49 147 62Z"
                  fill="currentColor"
                  fillOpacity=".16"
                />
                <path
                  d="M191 83 219 70 247 83 219 96Z"
                  fill="currentColor"
                  fillOpacity=".16"
                />
                <path
                  d="M146 113 174 100 202 113 174 126Z"
                  fill="currentColor"
                  fillOpacity=".16"
                />
                <path d="M86 103 139 78 191 102" strokeDasharray="4 5" />
              </g>
            </svg>
            <p>YUMES BAYTNA / HOME 01</p>
          </div>
        </section>

        <section className="auth-access" aria-labelledby="auth-heading">
          <button
            type="button"
            className="auth-language"
            onClick={() => setLocale(ar ? "en" : "ar")}
            lang={ar ? "en" : "ar"}
          >
            <Globe size={16} aria-hidden="true" />
            {ar ? "English" : "العربية"}
          </button>

          <div className="auth-card-content">
            <p className="auth-kicker">
              {ar ? "تسجيل الدخول" : "ACCOUNT ACCESS"}
            </p>
            <h1 id="auth-heading">
              {ar ? "أهلاً بيك في بيتنا" : "Sign in to Baytna"}
            </h1>
            <p className="auth-intro">
              {ar
                ? "استخدم حساب Google الخاص بك لتسجيل الدخول."
                : "Use your Google account to sign in."}
            </p>

            <button
              className="auth-google"
              type="button"
              disabled={busy}
              onClick={signIn}
            >
              <svg
                viewBox="0 0 48 48"
                width="24"
                height="24"
                aria-hidden="true"
                focusable="false"
                className="auth-google-mark"
              >
                <path
                  fill="#4285F4"
                  d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"
                />
                <path
                  fill="#34A853"
                  d="M24 44c5.5 0 10.1-1.8 13.5-4.6l-6.6-5a12.2 12.2 0 0 1-18.2-6.4H6v5.2A20 20 0 0 0 24 44Z"
                />
                <path
                  fill="#FBBC05"
                  d="M12.7 28a12 12 0 0 1 0-8V14.8H6a20 20 0 0 0 0 18.4Z"
                />
                <path
                  fill="#EA4335"
                  d="M24 11.9c3 0 5.7 1 7.8 3l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 6 14.8l6.7 5.2A12 12 0 0 1 24 11.9Z"
                />
              </svg>
              <span>
                {busy
                  ? ar
                    ? "جاري تسجيل الدخول…"
                    : "Signing in…"
                  : ar
                    ? "المتابعة باستخدام Google"
                    : "Continue with Google"}
              </span>
              <ArrowRight
                className="directional-icon"
                size={18}
                aria-hidden="true"
              />
            </button>

            {(failed ||
              new URLSearchParams(location.search).has("authError")) && (
              <p className="auth-error" role="alert">
                {ar
                  ? "تعذر تسجيل الدخول. حاول مرة أخرى."
                  : "Unable to sign in. Please try again."}
              </p>
            )}

            <p className="auth-note">
              {ar
                ? "أول تسجيل دخول هينشئ حسابك تلقائيًا."
                : "Your first sign-in creates your account."}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
