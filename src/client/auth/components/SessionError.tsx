import type { Locale } from "../../i18n";
import { Brand } from "../../../components/Brand";

export function SessionError({ locale, retry }: { locale: Locale; retry: () => void }) {
  const ar = locale === "ar";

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
            onClick={retry}
          >
            {ar ? "إعادة المحاولة" : "Retry connection"}
          </button>
        </div>
      </main>
    );
}
