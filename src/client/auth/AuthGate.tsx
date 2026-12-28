import { useEffect, useState } from "react";
import { useAuthentication } from "./hooks/useAuthentication";
import { LoginPage } from "./components/LoginPage";

import { App } from "../App";
import { SessionLoading } from "./components/SessionLoading";
import { initialLocale, type Locale } from "../i18n";
import "./auth.css";

export function AuthGate() {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const { busy, failed, data, isPending, error, refetch, signIn, signOut } = useAuthentication();
  const ar = locale === "ar";

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = ar ? "rtl" : "ltr";

    try {
      localStorage.setItem("baytna.locale", locale);
    } catch {}
  }, [locale, ar]);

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
      <LoginPage
        locale={locale}
        setLocale={setLocale}
        busy={busy}
        failed={failed}
        signIn={signIn}
        sessionError
        retrySession={() => void refetch()}
      />
    );
  }
  return <LoginPage locale={locale} setLocale={setLocale} busy={busy} failed={failed} signIn={signIn} />;
}
