import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, House, Package, Plus, ShoppingCart } from 'lucide-react';
import { LoadingIndicator } from '../../components/LoadingIndicator';
import { PAGE_SIZES } from '../../../shared/pagination';
import { messages, type Locale } from '../../i18n';
import { formatRequestCategoryPath, units, useRequests } from '../../features/requests';
import { numberLocale } from '../../utils/localized-numbers';
import { HomeStatCard } from './HomeStatCard';
import './home.css';

export function HomePage({
  familyId,
  familyName,
  displayName,
  locale,
  requestRevision,
  onNewRequest,
}: {
  familyId: string;
  familyName: string;
  displayName: string;
  locale: Locale;
  requestRevision: number;
  onNewRequest: () => void;
}) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const copy = messages[locale];
  const { requests, pagination, loading, error, load } = useRequests(
    familyId,
    'open',
    undefined,
    PAGE_SIZES[0],
    '',
  );

  const previousRevision = useRef(requestRevision);
  useEffect(() => {
    if (previousRevision.current === requestRevision) return;
    previousRevision.current = requestRevision;
    void load();
  }, [load, requestRevision]);

  const number = new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 6 });
  return (
    <div className="home-page">
      <header className="home-hero">
        <div className="home-hero-copy">
          <p className="home-household">
            <House size={16} aria-hidden="true" />
            <span>
              {t('Welcome', 'أهلاً')}
              {displayName && (
                <>
                  {locale === 'en' ? ', ' : ' '}
                  <bdi>{displayName}</bdi>
                </>
              )}
            </span>
          </p>
          <h1>
            <bdi>{familyName}</bdi>
          </h1>
          <p className="home-hero-subtitle">
            {t('See what your home needs at a glance.', 'تابع احتياجات بيتك من مكان واحد.')}
          </p>
          <button type="button" className="home-primary-action" onClick={onNewRequest}>
            <Plus size={19} aria-hidden="true" />
            {copy.newRequest}
          </button>
        </div>
        <HouseholdIllustration />
      </header>

      <section className="home-dashboard" aria-labelledby="home-dashboard-title">
        <header className="home-dashboard-heading">
          <h2 id="home-dashboard-title">{t('Household overview', 'نظرة على البيت')}</h2>
        </header>

        <div className="home-stat-grid">
          <HomeStatCard
            label={copy.requests}
            icon={ShoppingCart}
            value={pagination ? number.format(pagination.totalItems) : undefined}
            loading={loading}
            locale={locale}
          />
        </div>

        <section className="panel home-card home-requests" aria-labelledby="home-requests-title">
          <header className="home-card-heading">
            <div className="home-card-title">
              <span className="home-card-icon">
                <ShoppingCart size={19} aria-hidden="true" />
              </span>
              <div>
                <h3 id="home-requests-title">{t('Recent requests', 'أحدث الطلبات')}</h3>
                <p>{t('Open requests to shop for', 'طلبات مفتوحة لسه محتاجة تتجاب')}</p>
              </div>
            </div>
            <Link
              className="home-text-link"
              to="/requests"
              aria-label={t('View all requests', 'عرض كل الطلبات')}
            >
              {t('View all', 'عرض الكل')}
              <ArrowRight className="directional-icon" size={15} aria-hidden="true" />
            </Link>
          </header>

          {loading ? (
            <div className="home-feedback">
              <LoadingIndicator locale={locale} />
            </div>
          ) : error === 'load' ? (
            <div className="home-feedback" role="alert">
              <p>{t('Unable to load requests.', 'تعذر تحميل الطلبات.')}</p>
              <button type="button" className="home-action-link" onClick={() => void load()}>
                {t('Retry', 'إعادة المحاولة')}
              </button>
            </div>
          ) : requests.length > 0 ? (
            <ul className="home-request-list">
              {requests.slice(0, 3).map((request) => {
                const unit =
                  units.find(([key]) => key === request.unit)?.[locale === 'ar' ? 2 : 1] ??
                  request.unit;
                const category = formatRequestCategoryPath(
                  request.categoryPath,
                  request.categoryName,
                );

                return (
                  <li key={request.id}>
                    <span className="home-request-icon" aria-hidden="true">
                      <Package size={16} />
                    </span>
                    <div className="home-request-info">
                      <strong>
                        <bdi>{request.title}</bdi>
                      </strong>
                      <small>
                        <bdi>{category}</bdi>
                      </small>
                    </div>
                    <bdi className="home-request-quantity">
                      {number.format(request.quantity)} {unit}
                    </bdi>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="home-feedback">
              <ShoppingCart size={23} aria-hidden="true" />
              <p>{t('No open requests right now.', 'لا توجد طلبات مفتوحة حاليًا.')}</p>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}

function HouseholdIllustration() {
  return (
    <svg className="home-hero-art" viewBox="0 0 224 154" aria-hidden="true">
      <circle className="home-art-glow" cx="113" cy="80" r="63" />
      <path className="home-art-base" d="M12 144c28-14 56-18 96-14 45 4 73-3 104 14Z" />
      <path className="home-art-walls" d="M55 77 103 41l47 36v59H55Z" />
      <path className="home-art-wing" d="M150 76h22l22 24v36h-44Z" />
      <path className="home-art-outline" d="m47 81 56-43 54 43m14-5 24 25" />
      <path className="home-art-wing" d="M93 135v-23a11 11 0 0 1 22 0v23Z" />
      <rect className="home-art-light" x="72" y="86" width="14" height="15" rx="3" />
      <rect className="home-art-light" x="120" y="86" width="14" height="15" rx="3" />
      <rect className="home-art-light" x="161" y="105" width="16" height="14" rx="3" />
      <circle className="home-art-light" cx="104" cy="67" r="6" />
      <path
        className="home-art-leaves"
        d="M43 136c-20-10-25-24-20-37 12 4 19 14 20 24 0-17 7-25 16-28 4 17-2 30-16 41Zm150 1c2-13 9-21 20-23 2 12-6 21-20 23Z"
      />
      <path className="home-art-sparkles" d="M174 35v14m-7-7h14M42 47v9m-4-4h8m104-29h.1" />
    </svg>
  );
}
