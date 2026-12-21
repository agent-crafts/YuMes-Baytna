import type { CSSProperties, Key, ReactNode } from 'react';
import type { Locale } from '../../i18n';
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
  pagination?: TablePagination | null;
  className?: string;
};

export function ResponsiveTable<T>({
  locale, label, columns, rows, rowKey, columnTemplate, mobileLayout,
  loading, empty, pagination, className = '',
}: TableProps<T>) {
  const layout = {
    '--table-columns': columnTemplate,
    '--table-mobile-columns': mobileLayout.columns,
    '--table-mobile-areas': mobileLayout.areas,
  } as CSSProperties;

  return (
    <div className={'responsive-table ' + className} style={layout} aria-label={label} aria-busy={loading}>
      <div className="responsive-table-header">
        {columns.map(column => <div key={column.key} className={[
          'responsive-table-heading',
          column.mobileHeaderFull ? 'mobile-header-full' : '',
          column.header == null ? 'empty-header' : '',
        ].join(' ')}>{column.header}</div>)}
      </div>
      <div className="responsive-table-content">
        <ul className="responsive-table-list">
          {rows.map(row => <li className="responsive-table-row" key={rowKey(row)}>
            {columns.map(column => <div className="responsive-table-cell" key={column.key}
              style={{ '--cell-area': column.key } as CSSProperties}>
              {column.cell(row)}
            </div>)}
          </li>)}
        </ul>
        {!loading && rows.length === 0 && <div className="responsive-table-empty">{empty}</div>}
        {pagination && <TablePagination locale={locale} pagination={pagination} loading={loading} />}
        {loading && <div className="responsive-table-loading"><LoadingIndicator locale={locale} /></div>}
      </div>
    </div>
  );
}

function TablePagination({ locale, pagination, loading }: { locale: Locale; pagination: TablePagination; loading: boolean }) {
  const ar = locale === 'ar';
  const { page, pageSize, totalItems, totalPages, sizes, onPageChange, onPageSizeChange } = pagination;
  const format = (n: number) => new Intl.NumberFormat(locale).format(n);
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
