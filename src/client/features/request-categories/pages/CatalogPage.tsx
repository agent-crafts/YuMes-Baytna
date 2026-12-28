import { useCallback, useEffect, useState, useRef } from 'react';
import { Pencil, Plus, Package, LayoutGrid, Trash2 } from 'lucide-react';
import { Panel } from '../../../components/ui';
import { LoadingIndicator } from '../../../components/LoadingIndicator';
import { ResponsiveTable, type TableColumn } from '../../../components/ResponsiveTable';
import { CategorySelector } from '../../../components/CategorySelector';
import { PAGE_SIZES } from '../../../../shared/pagination';
import type { RequestCategory } from '../../../../shared/contracts/request-categories';
import type { RequestCategoryCatalogEntry } from '../../../../shared/contracts/request-categories';
import type { RequestItem } from '../../../../shared/contracts/request-items';
import type { PaginationMetadata } from '../../../../shared/pagination';
import { messages, type Locale } from '../../../i18n';
import { units } from '../../requests/request-copy';
import { catalogApi } from '../api/catalog-api';
import { CatalogDialog, type CatalogAction } from '../components/CatalogDialog';
import { CategorySelectionDialog } from '../components/CategorySelectionDialog';
import '../../families/family.css';

export function CatalogPage({
  familyId,
  responsible,
  locale,
  subtitle,
}: {
  familyId: string;
  responsible: boolean;
  locale: Locale;
  subtitle: string;
}) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const [categories, setCategories] = useState<RequestCategory[]>([]);
  const [selectionCategories, setSelectionCategories] = useState<RequestCategoryCatalogEntry[]>([]);
  const [selectionOpen, setSelectionOpen] = useState(false);
  const [selectionLoading, setSelectionLoading] = useState(false);
  const [selectionError, setSelectionError] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [items, setItems] = useState<RequestItem[]>([]);
  const [itemPagination, setItemPagination] = useState<PaginationMetadata | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [itemLoading, setItemLoading] = useState(true);
  const [itemLoadingMore, setItemLoadingMore] = useState(false);
  const [categoryFailed, setCategoryFailed] = useState(false);
  const [itemFailed, setItemFailed] = useState(false);
  const [itemMoreFailed, setItemMoreFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState<CatalogAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const lock = useRef(false);
  const loadMoreLock = useRef(false);
  const itemController = useRef<AbortController | null>(null);
  const selected = categories.find((category) => category.id === selectedId) ?? categories[0];
  const categoryId = selected?.id;
  const loadItems = useCallback(
    async (requestedPage: number, append = false) => {
      if (!categoryId) {
        itemController.current?.abort();
        loadMoreLock.current = false;
        setItems([]);
        setItemPagination(null);
        setItemLoading(false);
        setItemLoadingMore(false);
        setItemFailed(false);
        setItemMoreFailed(false);
        return;
      }
      if (append) {
        if (loadMoreLock.current) return;
        loadMoreLock.current = true;
        setItemLoadingMore(true);
        setItemMoreFailed(false);
      } else {
        itemController.current?.abort();
        loadMoreLock.current = false;
        setItemLoading(true);
        setItemLoadingMore(false);
        setItemFailed(false);
        setItemMoreFailed(false);
      }
      const controller = new AbortController();
      itemController.current = controller;
      try {
        const result = await catalogApi.itemsPage(
          familyId,
          categoryId,
          requestedPage,
          pageSize,
          searchQuery,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setItems((previous) => {
            if (!append) return result.items;
            const seen = new Set(previous.map((item) => item.id));
            const nextItems = result.items.filter((item) => {
              if (seen.has(item.id)) return false;
              seen.add(item.id);
              return true;
            });
            return [...previous, ...nextItems];
          });
          setItemPagination(result.pagination);
          if (!append) setPage(result.pagination.page);
          setItemFailed(false);
          setItemMoreFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          if (append) {
            setItemMoreFailed(true);
          } else {
            setItems([]);
            setItemPagination(null);
            setItemFailed(true);
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          if (append) {
            loadMoreLock.current = false;
            setItemLoadingMore(false);
          } else {
            setItemLoading(false);
          }
        }
      }
    },
    [familyId, categoryId, pageSize, searchQuery],
  );
  const loadMoreItems = useCallback(() => {
    if (
      itemLoading ||
      itemLoadingMore ||
      !itemPagination ||
      itemPagination.page >= itemPagination.totalPages
    ) {
      return;
    }
    void loadItems(itemPagination.page + 1, true);
  }, [itemLoading, itemLoadingMore, itemPagination, loadItems]);
  useEffect(() => {
    const controller = new AbortController();
    setCategoryLoading(true);
    setCategoryFailed(false);
    void catalogApi
      .categories(familyId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCategories(result.categories);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoryLoading(false);
      });
    return () => controller.abort();
  }, [familyId, revision]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    if (categoryLoading) return;
    setPage(1);
    void loadItems(1);
    return () => itemController.current?.abort();
  }, [categoryLoading, loadItems, revision]);
  function open(next: CatalogAction) {
    setError(false);
    setAction(next);
  }
  async function openCategorySelection() {
    setSelectionOpen(true);
    setSelectionLoading(true);
    setSelectionError(false);
    setSelectionCategories([]);
    try {
      const result = await catalogApi.selectionCatalog(familyId, new AbortController().signal);
      setSelectionCategories(result.categories);
    } catch {
      setSelectionError(true);
    } finally {
      setSelectionLoading(false);
    }
  }
  function toggleCategorySelection(category: RequestCategoryCatalogEntry) {
    if (lock.current || (!category.isActive && !category.selected)) return;
    setSelectionError(false);
    setSelectionCategories((previous) =>
      previous.map((entry) =>
        entry.id === category.id ? { ...entry, selected: !category.selected } : entry,
      ),
    );
  }
  async function saveCategorySelection() {
    if (lock.current || selectionLoading || selectionCategories.length === 0) return;
    lock.current = true;
    setBusy(true);
    setSelectionError(false);
    try {
      await catalogApi.saveSelection(familyId, {
        categoryIds: selectionCategories
          .filter((category) => category.selected)
          .map((category) => category.id),
      });
      setSelectionOpen(false);
      setRevision((value) => value + 1);
    } catch {
      setSelectionError(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function save(name: string, unit: string) {
    if (!action || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(false);
    try {
      if (action.remove && action.id) await catalogApi.remove(familyId, action.resource, action.id);
      else
        await catalogApi.save(
          familyId,
          action.resource,
          action.id,
          action.resource === 'request-categories'
            ? { name }
            : { title: name, defaultUnit: unit, categoryId },
        );
      setAction(null);
      setRevision((value) => value + 1);
    } catch {
      setError(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const formatUnitLabel = (unitKey: string) =>
    units.find((unit) => unit[0] === unitKey)?.[locale === 'ar' ? 2 : 1] ?? unitKey;
  const columns: TableColumn<RequestItem>[] = [
    {
      key: 'identity',
      header: t('Item', 'الصنف'),
      mobileHeaderFull: true,
      cell: (item) => (
        <div className="family-member-identity">
          <Package className="catalog-item-icon" size={30} aria-hidden="true" />
          <span className="catalog-item-copy">
            <strong>
              <bdi>{item.title}</bdi>
            </strong>
            <small className="catalog-mobile-unit">{formatUnitLabel(item.defaultUnit)}</small>
          </span>
        </div>
      ),
    },
    {
      key: 'unit',
      header: <span className="catalog-unit-header">{t('Unit', 'الوحدة')}</span>,
      cell: (item) => (
        <span className="family-role catalog-table-unit">{formatUnitLabel(item.defaultUnit)}</span>
      ),
    },
  ];
  if (responsible)
    columns.push({
      key: 'actions',
      header: t('Actions', 'الإجراءات'),
      cell: (item) => (
        <div className="family-row-actions">
          <button
            type="button"
            disabled={busy || itemLoading}
            title={t('Edit', 'تعديل')}
            aria-label={t('Edit', 'تعديل') + ' — ' + item.title}
            onClick={() =>
              open({
                resource: 'request-items',
                id: item.id,
                name: item.title,
                unit: item.defaultUnit,
              })
            }
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={busy || itemLoading}
            className="family-remove"
            title={t('Delete', 'حذف')}
            aria-label={t('Delete', 'حذف') + ' — ' + item.title}
            onClick={() =>
              open({ resource: 'request-items', id: item.id, name: item.title, remove: true })
            }
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      ),
    });
  return (
    <div className="family-page">
      <header className="family-heading family-compact-heading">
        <div className="page-heading-copy">
          <h1>{t('Categories', 'الأقسام')}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        {responsible && (
          <button
            type="button"
            className="family-primary"
            aria-label={t('Add categories', 'إضافة أقسام')}
            disabled={busy || selectionLoading}
            onClick={() => void openCategorySelection()}
          >
            <span className="add-action-icon" aria-hidden="true">
              <LayoutGrid size={18} />
              <Plus size={11} className="add-action-icon-plus" />
            </span>
            <span className="family-action-label">{t('Add categories', 'إضافة أقسام')}</span>
          </button>
        )}
      </header>
      {categoryLoading ? (
        <Panel>
          <div className="family-loading">
            <LoadingIndicator locale={locale} />
          </div>
        </Panel>
      ) : categoryFailed ? (
        <Panel>
          <div className="family-feedback" role="alert">
            <p>{t('Unable to load categories', 'تعذر تحميل الأقسام')}</p>
            <button onClick={() => setRevision((value) => value + 1)}>
              {t('Retry', 'إعادة المحاولة')}
            </button>
          </div>
        </Panel>
      ) : !selected ? (
        <Panel>
          <div className="family-empty">
            <LayoutGrid size={25} />
            <h2>{t('No categories', 'لا توجد أقسام')}</h2>
          </div>
        </Panel>
      ) : (
        <div className="family-detail">
          <CategorySelector
            categories={categories}
            selectedId={categoryId ?? ''}
            ariaLabel={t('Categories', 'الأقسام')}
            onSelect={(nextCategoryId) => {
              setSelectedId(nextCategoryId);
              setSearch('');
              setSearchQuery('');
              setPage(1);
            }}
          />
          <section className="family-detail">
            <Panel>
              <div className="family-detail-heading">
                <span className="family-icon">
                  <LayoutGrid size={24} aria-hidden="true" />
                </span>
                <div className="family-detail-title">
                  <small>{t('Selected category', 'القسم المحدد')}</small>
                  <h2>
                    <bdi>{selected.name}</bdi>
                  </h2>
                </div>
                {responsible && (
                  <div className="family-detail-actions">
                    <button
                      type="button"
                      aria-label={t('Edit category', 'تعديل القسم')}
                      disabled={busy}
                      onClick={() =>
                        open({
                          resource: 'request-categories',
                          id: selected.id,
                          name: selected.name,
                        })
                      }
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="family-remove"
                      aria-label={t('Remove category from home', 'إزالة القسم من البيت')}
                      title={t('Remove category from home', 'إزالة القسم من البيت')}
                      disabled={busy}
                      onClick={() =>
                        open({
                          resource: 'request-categories',
                          id: selected.id,
                          name: selected.name,
                          remove: true,
                        })
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            </Panel>
            <div className="family-members-heading family-compact-heading">
              <div className="page-heading-copy">
                <h2>
                  <Package size={18} aria-hidden="true" style={{ verticalAlign: 'middle' }} />{' '}
                  {t('Items', 'الأصناف')} (
                  {new Intl.NumberFormat(locale).format(itemPagination?.totalItems ?? items.length)}
                  )
                </h2>
                <p className="page-subtitle">{messages[locale].catalogItemsSubtitle}</p>
              </div>
              {responsible && (
                <button
                  type="button"
                  className="family-primary"
                  aria-label={t('New item', 'صنف جديد')}
                  disabled={busy}
                  onClick={() => open({ resource: 'request-items', name: '' })}
                >
                  <span className="add-action-icon" aria-hidden="true">
                    <Package size={17} />
                    <Plus size={11} className="add-action-icon-plus" />
                  </span>
                  <span className="family-action-label">{t('New item', 'صنف جديد')}</span>
                </button>
              )}
            </div>
            <label className="family-field">
              <input
                type="search"
                aria-label={t('Search items', 'بحث الأصناف')}
                placeholder={t('Search items', 'بحث الأصناف')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            {itemFailed ? (
              <Panel>
                <div className="family-feedback" role="alert">
                  <p>{t('Unable to load items', 'تعذر تحميل الأصناف')}</p>
                  <button onClick={() => setRevision((value) => value + 1)}>
                    {t('Retry', 'إعادة المحاولة')}
                  </button>
                </div>
              </Panel>
            ) : (
              <ResponsiveTable
                locale={locale}
                label={t('Items', 'الأصناف')}
                columns={columns}
                rows={items}
                rowKey={(item) => item.id}
                columnTemplate={responsible ? 'minmax(0, 1fr) auto auto' : 'minmax(0, 1fr) auto'}
                mobileLayout={{
                  columns: responsible ? 'minmax(0, 1fr) auto' : 'minmax(0, 1fr)',
                  areas: responsible ? '"identity actions"' : '"identity"',
                }}
                loading={itemLoading}
                empty={t('No items', 'لا توجد أصناف')}
                className="family-member-table catalog-items-table"
                pagination={
                  itemPagination
                    ? {
                        page,
                        pageSize: itemPagination.pageSize,
                        totalItems: itemPagination.totalItems,
                        totalPages: itemPagination.totalPages,
                        sizes: PAGE_SIZES,
                        onPageChange: (nextPage) => {
                          setPage(nextPage);
                          void loadItems(nextPage);
                        },
                        onPageSizeChange: (size) => {
                          setPage(1);
                          setPageSize(size);
                        },
                        loadingMore: itemLoadingMore,
                        failedMore: itemMoreFailed,
                        onLoadMore: loadMoreItems,
                        onMobileChange: (mobile) => {
                          const targetPage = mobile ? 1 : itemPagination.page;
                          setPage(targetPage);
                          void loadItems(targetPage);
                        },
                      }
                    : null
                }
              />
            )}
          </section>
        </div>
      )}
      {action && (
        <CatalogDialog
          action={action}
          locale={locale}
          busy={busy}
          error={error}
          onClose={() => setAction(null)}
          onSave={(name, unit) => void save(name, unit)}
        />
      )}
      {selectionOpen && (
        <CategorySelectionDialog
          categories={selectionCategories}
          locale={locale}
          loading={selectionLoading}
          busy={busy}
          error={selectionError}
          onClose={() => setSelectionOpen(false)}
          onToggle={toggleCategorySelection}
          onSave={() => void saveCategorySelection()}
        />
      )}
    </div>
  );
}
