import { useEffect, useId, useRef, useState } from 'react';
import { Package } from 'lucide-react';
import type { RequestCategory } from '../../../../shared/contracts/request-categories';
import type { RequestItemCatalogEntry } from '../../../../shared/contracts/request-items';
import { CategorySelector } from '../../../components/CategorySelector';
import type { Locale } from '../../../i18n';
import { units } from '../../requests/request-copy';

export function ItemSelectionDialog({
  categories,
  selectedCategoryId,
  onSelectCategory,
  items,
  locale,
  loading,
  busy,
  error,
  onClose,
  onSelectionChange,
  onSave,
}: {
  categories: readonly RequestCategory[];
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  items: readonly RequestItemCatalogEntry[];
  locale: Locale;
  loading: boolean;
  busy: boolean;
  error: boolean;
  onClose: () => void;
  onSelectionChange: (itemIds: readonly string[], selected: boolean) => void;
  onSave: () => void;
}) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [search, setSearch] = useState('');
  const query = search.trim().toLocaleLowerCase(locale);
  const visibleItems = items.filter((item) =>
    item.title.toLocaleLowerCase(locale).includes(query),
  );
  const hasUnselectedActiveItems = items.some((item) => item.isActive && !item.selected);
  const hasSelectedItems = items.some((item) => item.selected);

  function changeCategorySelection(selected: boolean) {
    const affectedItems = items.filter((item) =>
      selected ? item.isActive && !item.selected : item.selected,
    );
    onSelectionChange(affectedItems.map((item) => item.id), selected);
  }

  useEffect(() => {
    setSearch('');
  }, [selectedCategoryId]);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => {
      if (node?.open) node.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="family-dialog category-selection-dialog item-selection-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="family-dialog-form">
        <h2 id={titleId}>{t('Choose items', 'اختيار الأصناف')}</h2>
        <CategorySelector
          categories={categories}
          selectedId={selectedCategoryId}
          ariaLabel={t('Item categories', 'أقسام الأصناف')}
          disabled={busy}
          onSelect={onSelectCategory}
        />
        <label className="family-field">
          <input
            type="search"
            aria-label={t('Search items', 'ابحث عن صنف')}
            placeholder={t('Search by item name', 'ابحث باسم الصنف')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {loading ? (
          <p role="status">{t('Loading items...', 'جاري تحميل الأصناف...')}</p>
        ) : visibleItems.length > 0 ? (
          <ul className="category-selection-list">
            {visibleItems.map((item) => {
              const unit = units.find(([key]) => key === item.defaultUnit);
              const unitLabel = unit ? t(unit[1], unit[2]) : item.defaultUnit;

              return (
                <li key={item.id}>
                  <label className="category-selection-option">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      disabled={busy || (!item.isActive && !item.selected)}
                      onChange={(event) => onSelectionChange([item.id], event.currentTarget.checked)}
                    />
                    <Package className="category-selection-icon" aria-hidden="true" />
                    <span className="category-selection-copy">
                      <strong>
                        <bdi>{item.title}</bdi>
                      </strong>
                      <small>
                        {item.isActive
                          ? unitLabel
                          : t('Archived item', 'صنف مؤرشف') + ' · ' + unitLabel}
                      </small>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        ) : !error ? (
          <p>{t('No matching items', 'لا توجد أصناف مطابقة')}</p>
        ) : null}
        {error && (
          <p className="family-error" role="alert">
            {t('Unable to load or save item selection.', 'تعذر تحميل اختيار الأصناف أو حفظه.')}
          </p>
        )}
        <footer className="item-selection-footer">
          <label className="item-selection-bulk-row">
            <span>{t('Select all in this category', 'تحديد كل أصناف القسم')}</span>
            <input
              type="checkbox"
              ref={(checkbox) => {
                if (checkbox) {
                  checkbox.indeterminate = hasSelectedItems && hasUnselectedActiveItems;
                }
              }}
              checked={hasSelectedItems && !hasUnselectedActiveItems}
              disabled={busy || loading || (!hasUnselectedActiveItems && !hasSelectedItems)}
              onChange={(event) => changeCategorySelection(event.currentTarget.checked)}
            />
          </label>
          <div className="family-dialog-actions">
            <button type="button" disabled={busy} onClick={onClose}>
              {t('Cancel', 'إلغاء')}
            </button>
            <button
              type="button"
              className="family-primary"
              disabled={busy || loading || items.length === 0}
              onClick={onSave}
            >
              {t('Save selection', 'حفظ الاختيار')}
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
