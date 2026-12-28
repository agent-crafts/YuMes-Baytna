import { useEffect, useRef, useState, type CSSProperties, type Key, type ReactNode } from 'react';
import type { Locale } from '../../i18n';
import { numberLocale } from '../../utils/localized-numbers';
import { LoadingIndicator } from '../LoadingIndicator';
import './responsive-table.css';

export type TableColumn<T> = {
  key: string;
  header?: ReactNode;
  cell: (row: T) => ReactNode;
  mobileHeaderFull?: boolean;
};

export type TablePagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  sizes: readonly number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  loadingMore: boolean;
  failedMore: boolean;
  onLoadMore: () => void;
  onMobileChange: (mobile: boolean) => void;
};

type TableProps<T> = {
  locale: Locale;
  label: string;
  columns: readonly TableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => Key;
  columnTemplate: string;
  mobileLayout: { columns: string; areas: string };
  loading: boolean;
  empty: ReactNode;
  pagination: TablePagination | null;
  className?: string;
};

export function ResponsiveTable<T>({
  locale, label, columns, rows, rowKey, columnTemplate, mobileLayout,
  loading, empty, pagination, className = '',
}: TableProps<T>) {
  const sentinel = useRef<HTMLDivElement>(null);
  const mobileChangeHandler = useRef(pagination?.onMobileChange);
  const loadMoreHandler = useRef(pagination?.onLoadMore);
  const [mobile, setMobile] = useState(() =>
    window.matchMedia('(max-width: 720px)').matches,
  );
  const previousMobile = useRef(mobile);
  const hasPagination = !!pagination;
  const hasMore = !!pagination && pagination.page < pagination.totalPages;
  const loadingMore = pagination?.loadingMore ?? false;
  const failedMore = pagination?.failedMore ?? false;
  const layout = {
    '--table-columns': columnTemplate,
    '--table-mobile-columns': mobileLayout.columns,
    '--table-mobile-areas': mobileLayout.areas,
  } as CSSProperties;

  useEffect(() => {
    const media = window.matchMedia('(max-width: 720px)');
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    mobileChangeHandler.current = pagination?.onMobileChange;
    loadMoreHandler.current = pagination?.onLoadMore;
  }, [pagination?.onLoadMore, pagination?.onMobileChange]);

  useEffect(() => {
    if (!hasPagination || previousMobile.current === mobile) return;
    previousMobile.current = mobile;
    mobileChangeHandler.current?.(mobile);
  }, [hasPagination, mobile]);

  useEffect(() => {
    const target = sentinel.current;
    if (
      !target ||
      !mobile ||
      !hasMore ||
      loading ||
      loadingMore ||
      failedMore ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        loadMoreHandler.current?.();
      }
    }, { rootMargin: '160px 0px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [failedMore, hasMore, loading, loadingMore, mobile]);

  const visibleRows = !mobile && pagination && rows.length > pagination.pageSize
    ? rows.slice(
      (pagination.page - 1) * pagination.pageSize,
      pagination.page * pagination.pageSize,
    )
    : rows;

  return (
    <div
      className={'responsive-table ' + className}
      style={layout}
      aria-label={label}
      aria-busy={loading || !!pagination?.loadingMore}
    >
      <div className="responsive-table-header">
        {columns.map(column => <div key={column.key} className={[
          'responsive-table-heading',
          column.mobileHeaderFull ? 'mobile-header-full' : '',
          column.header == null ? 'empty-header' : '',
          column.key === 'actions' ? 'responsive-table-actions-heading' : '',
        ].join(' ')}>{column.header}</div>)}
      </div>
      <div className="responsive-table-content">
        <ul className="responsive-table-list">
          {visibleRows.map(row => <li className="responsive-table-row" key={rowKey(row)}>
            {columns.map(column => <div className="responsive-table-cell" key={column.key}
              style={{ '--cell-area': column.key } as CSSProperties}>
              {column.cell(row)}
            </div>)}
          </li>)}
        </ul>
        {!loading && rows.length === 0 && <div className="responsive-table-empty">{empty}</div>}
        {pagination && <TablePagination locale={locale} pagination={pagination} loading={loading || pagination.loadingMore} />}
        {loading && <div className="responsive-table-loading"><LoadingIndicator locale={locale} /></div>}
        {pagination && !loading && pagination.page < pagination.totalPages && (
          <div
            ref={sentinel}
            className="responsive-table-infinite-scroll"
            aria-live="polite"
          >
            {pagination.loadingMore ? (
              <LoadingIndicator locale={locale} />
            ) : pagination.failedMore ||
              typeof IntersectionObserver === 'undefined' ? (
              <button
                type="button"
                onClick={pagination.onLoadMore}
              >
                {pagination.failedMore
                  ? locale === 'ar'
                    ? 'إعادة المحاولة'
                    : 'Retry'
                  : locale === 'ar'
                    ? 'تحميل المزيد'
                    : 'Load more'}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

function TablePagination({ locale, pagination, loading }: { locale: Locale; pagination: TablePagination; loading: boolean }) {
  const ar = locale === 'ar';
  const { page, pageSize, totalItems, totalPages, sizes, onPageChange, onPageSizeChange } = pagination;
  const format = new Intl.NumberFormat(numberLocale(locale)).format;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalItems);

  return (
    <nav className="data-table-pagination" aria-label={ar ? 'صفحات النتائج' : 'Result pages'}>
      <span>{totalItems === 0 ? (ar ? 'لا نتائج' : 'No results') : ar
        ? `عرض ${format(first)}–${format(last)} من ${format(totalItems)}`
        : `Showing ${format(first)}–${format(last)} of ${format(totalItems)}`}</span>
      <label className="data-table-page-size">{ar ? 'لكل صفحة' : 'Per page'}
        <select value={pageSize} disabled={loading} onChange={event => onPageSizeChange(Number(event.target.value))}>
          {sizes.map(size => <option key={size} value={size}>{format(size)}</option>)}
        </select>
      </label>
      <div className="data-table-page-buttons">
        <button type="button" disabled={loading || page <= 1} onClick={() => onPageChange(page - 1)}>{ar ? 'السابق' : 'Previous'}</button>
        <span aria-current="page">{ar ? `صفحة ${format(page)} من ${format(Math.max(1, totalPages))}` : `Page ${format(page)} of ${format(Math.max(1, totalPages))}`}</span>
        <button type="button" disabled={loading || page >= totalPages} onClick={() => onPageChange(page + 1)}>{ar ? 'التالي' : 'Next'}</button>
      </div>
    </nav>
  );
}
