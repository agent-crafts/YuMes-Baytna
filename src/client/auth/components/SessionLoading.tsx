import type { Locale } from "../../i18n";
import { Brand } from "../../../components/Brand";
import { LoadingIndicator } from "../../components/LoadingIndicator";

export function SessionLoading({ locale }: { locale: Locale }) {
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

