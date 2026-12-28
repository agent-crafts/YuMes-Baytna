import { useEffect, useId, useRef, useState } from 'react';
import { ResponsiveTable, type TableColumn } from '../../../components/ResponsiveTable';
import { CategorySelector } from '../../../components/CategorySelector';
import { PAGE_SIZES } from '../../../../shared/pagination';
import { catalogApi } from '../../request-categories/api/catalog-api';
import type { RequestCategory } from '../../../../shared/contracts/request-categories';
import { formatRequestCategoryPath, units } from '../request-copy';
import '../../families/family.css';
import { Plus, Search, ShoppingCart } from 'lucide-react';
import type { FamilyRequest } from '../../../../shared/contracts/requests';
import { requestApi } from '../api/request-api';
import { RequestForm, type RequestFormSubmission } from '../components/RequestForm';
import { PurchaseConfirmation } from '../components/PurchaseConfirmation';
import { RequestCard } from '../components/RequestCard';
import { useRequests } from '../hooks/useRequests';
import type { Locale } from '../../../i18n';
import { formatUserDisplayName } from '../../../utils/format-user-display-name';
import { localizeDigits, numberLocale } from '../../../utils/localized-numbers';
import '../requests.css';

export function EntityRequests({
  familyId,
  currentUserId,
  locale,
  revision = 0,
  subtitle,
}: {
  familyId: string;
  currentUserId: string;
  locale: Locale;
  revision?: number;
  subtitle: string;
}) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const date = new Intl.DateTimeFormat(numberLocale(locale), { dateStyle: 'medium' });
  const quantityLimit = new Intl.NumberFormat(numberLocale(locale)).format(999999);
  const filtersId = useId();
  const [filter, setFilter] = useState<FamilyRequest['status']>('open');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<RequestCategory[]>([]);
  const [categoryFailed, setCategoryFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setCategoryFailed(false);
    void catalogApi
      .categories(familyId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCategories(result.categories);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryFailed(true);
      });
    return () => controller.abort();
  }, [familyId]);
  const [search, setSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const previousRevision = useRef(revision);
  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const {
    requests,
    pagination,
    loading,
    loadingMore,
    busy,
    error,
    load,
    loadPage,
    loadMore,
    mutate,
  } = useRequests(familyId, filter, categoryId || undefined, pageSize, searchQuery);
  useEffect(() => {
    if (previousRevision.current === revision) return;
    previousRevision.current = revision;
    void load();
  }, [categoryId, filter, load, revision, searchQuery]);
  const [editing, setEditing] = useState<FamilyRequest | null | undefined>(undefined);
  const [purchasing, setPurchasing] = useState<FamilyRequest | null>(null);
  const [deleting, setDeleting] = useState<FamilyRequest | null>(null);
  const statuses = [
    { key: 'open', label: t('New', 'جديد') },
    { key: 'purchased', label: t('Purchased', 'تم الشراء') },
  ] as const;
  const searchToggleLabel = filtersOpen
    ? t('Hide search', 'إخفاء البحث')
    : t('Show search', 'إظهار البحث');
  function save(submission: RequestFormSubmission) {
    void mutate(
      () => {
        if (submission.type === 'create') {
          return requestApi.createMany(familyId, { requests: submission.inputs });
        }
        if (!editing) throw new Error('Cannot edit a request that is not selected');
        return requestApi.edit(familyId, editing.id, submission.input);
      },
      () => {
        setEditing(undefined);
        if (submission.type === 'create') {
          setCategoryId('');
          setFilter('open');
          setSearch('');
          setSearchQuery('');
        }
      },
    );
  }
  const columns: TableColumn<FamilyRequest>[] = [
    {
      key: 'identity',
      header: t('Item / Details', 'الصنف / التفاصيل'),
      mobileHeaderFull: true,
      cell: (item) => (
        <div className="family-member-identity">
          <span>
            <strong>
              <bdi>{item.title}</bdi>
            </strong>
            <small className="request-id">
              <bdi>{formatUserDisplayName({ name: item.requestedByName })}</bdi> ·{' '}
              {date.format(item.createdAt * 1000)}
            </small>
          </span>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: t('Quantity', 'الكمية'),
      cell: (item) => {
        const categoryLabel = formatRequestCategoryPath(item.categoryPath, item.categoryName);
        return (
          <div className="request-quantity-meta">
            <span className="family-role request-quantity-badge">
              {localizeDigits(String(item.quantity), locale)}{' '}
              {units.find((unit) => unit[0] === item.unit)?.[locale === 'ar' ? 2 : 1] ?? item.unit}
            </span>
            {categoryLabel && (
              <span className="family-role request-category-badge">{categoryLabel}</span>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: t('Status', 'الحالة'),
      cell: (item) => (
        <span className={'family-role entity-request-status ' + item.status}>
          {statuses.find((s) => s.key === item.status)?.label}
        </span>
      ),
    },
    {
      key: 'actions',
      header: t('Actions', 'الإجراءات'),
      cell: (item) => (
        <RequestCard
          {...{ item, currentUserId, locale, busy, t }}
          onAction={() => setPurchasing(item)}
          onEdit={() => setEditing(item)}
          onConfirmDelete={() => setDeleting(item)}
        />
      ),
    },
  ];
  return (
    <div className="family-page entity-requests-page">
      <header className="family-heading family-compact-heading">
        <div className="page-heading-copy">
          <h1>{t('Requests', 'الطلبات')}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <div className="request-heading-actions">
          <button
            type="button"
            className="request-filter-toggle"
            aria-label={searchToggleLabel}
            title={searchToggleLabel}
            aria-expanded={filtersOpen}
            aria-controls={filtersId}
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <Search size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="family-primary"
            aria-label={t('New request', 'طلب جديد')}
            disabled={busy}
            onClick={() => setEditing(null)}
          >
            <span className="add-action-icon" aria-hidden="true">
              <ShoppingCart size={18} />
              <Plus size={11} className="add-action-icon-plus" />
            </span>
            <span className="family-action-label">{t('New request', 'طلب جديد')}</span>
          </button>
        </div>
      </header>
      <div className="request-panel">
        <div id={filtersId} className={'request-filters' + (filtersOpen ? ' is-open' : '')}>
          <label className="request-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label={t('Search', 'بحث')}
              placeholder={t('Search item or request ID', 'البحث بالصنف أو رقم الطلب')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div
            className="request-status-tabs"
            role="group"
            aria-label={t('Request status', 'حالة الطلب')}
          >
            {statuses.map((status) => (
              <button
                key={status.key}
                type="button"
                className="request-status-tab"
                aria-pressed={filter === status.key}
                disabled={busy}
                onClick={() => setFilter(status.key)}
              >
                {status.label}
              </button>
            ))}
          </div>
        </div>
        <CategorySelector
          categories={categories}
          selectedId={categoryId}
          ariaLabel={t('Filter requests by category', 'تصفية الطلبات حسب القسم')}
          allLabel={t('All categories', 'كل الأقسام')}
          disabled={busy || categoryFailed}
          onSelect={setCategoryId}
        />
        {categoryFailed && (
          <p className="family-error" role="alert">
            {t('Unable to load categories', 'تعذر تحميل الأقسام')}
          </p>
        )}
        {error && (
          <p className="family-error" role="alert">
            {error === 'conflict'
              ? t('Request changed. Try again.', 'تم تغيير الطلب. حاول مجدداً.')
              : error === 'quantity_limit'
                ? t(
                    `A combined quantity cannot exceed ${quantityLimit}. Reduce the cart quantity and try again.`,
                    `لا يمكن أن تتجاوز الكمية الإجمالية ${quantityLimit}. قلّل كمية السلة وحاول مرة أخرى.`,
                  )
                : error === 'load'
                  ? t('Unable to load requests.', 'تعذر تحميل الطلبات.')
                  : t('Request operation failed.', 'تعذر تنفيذ العملية.')}
          </p>
        )}
        <ResponsiveTable
          locale={locale}
          label={t('Requests', 'الطلبات')}
          columns={columns}
          rows={requests}
          rowKey={(item) => item.id}
          columnTemplate="minmax(0, 1.8fr) minmax(0, .7fr) minmax(0, 1fr) minmax(0, 1.8fr)"
          mobileLayout={{
            columns: 'minmax(0, 1fr) auto',
            areas: '"identity status" "quantity actions"',
          }}
          loading={loading}
          empty={t('No matching requests', 'لا توجد طلبات مطابقة')}
          pagination={
            pagination
              ? {
                  page: pagination.page,
                  pageSize: pagination.pageSize,
                  totalItems: pagination.totalItems,
                  totalPages: pagination.totalPages,
                  sizes: PAGE_SIZES,
                  onPageChange: (page) => void loadPage(page),
                  onPageSizeChange: setPageSize,
                  loadingMore,
                  failedMore: error === 'load' && requests.length > 0,
                  onLoadMore: loadMore,
                  onMobileChange: (mobile) => {
                    void loadPage(mobile ? 1 : pagination.page);
                  },
                }
              : null
          }
          className="family-member-table"
        />
      </div>
      {purchasing && (
        <PurchaseConfirmation
          item={purchasing}
          locale={locale}
          busy={busy}
          error={error}
          t={t}
          onClose={() => setPurchasing(null)}
          onConfirm={() =>
            void mutate(
              () => requestApi.purchase(familyId, purchasing.id),
              () => setPurchasing(null),
            )
          }
        />
      )}
      {deleting && (
        <PurchaseConfirmation
          action="delete"
          item={deleting}
          locale={locale}
          busy={busy}
          error={error}
          t={t}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            void mutate(
              () => requestApi.delete(familyId, deleting.id),
              () => setDeleting(null),
            )
          }
        />
      )}
      {editing !== undefined && (
        <RequestForm
          item={editing}
          {...{ familyId, locale, busy, t }}
          onClose={() => setEditing(undefined)}
          onSave={save}
        />
      )}
    </div>
  );
}
