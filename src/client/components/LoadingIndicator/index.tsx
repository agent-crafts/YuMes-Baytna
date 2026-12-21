import type { Locale } from '../../i18n';
import './loading-indicator.css';

export function LoadingIndicator({ locale }: { locale: Locale }) {
  return (
    <span className="app-loading-indicator" role="status" aria-label={locale === 'ar' ? 'جاري التحميل' : 'Loading'}>
      <span className="app-loading-spinner" aria-hidden="true" />
    </span>
  );
}
