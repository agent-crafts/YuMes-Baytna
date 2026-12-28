import { useId } from 'react';
import type { LucideIcon } from 'lucide-react';
import { LoadingIndicator } from '../../components/LoadingIndicator';
import type { Locale } from '../../i18n';

export function HomeStatCard({
  label,
  icon: Icon,
  value,
  loading,
  locale,
}: {
  label: string;
  icon: LucideIcon;
  value: string | undefined;
  loading: boolean;
  locale: Locale;
}) {
  const titleId = useId();

  return (
    <section
      className="panel home-card home-stat-card"
      aria-labelledby={titleId}
      aria-busy={loading}
    >
      <div className="home-card-title">
        <span className="home-card-icon">
          <Icon size={22} aria-hidden="true" />
        </span>
        <h3 id={titleId}>{label}</h3>
      </div>

      <div className="home-stat-measure">
        {loading ? (
          <LoadingIndicator locale={locale} />
        ) : value !== undefined ? (
          <strong className="home-stat-value">
            <bdi>{value}</bdi>
          </strong>
        ) : (
          <span>{locale === 'ar' ? 'تعذر التحميل' : 'Unavailable'}</span>
        )}
      </div>
    </section>
  );
}
