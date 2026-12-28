import { useEffect, useId, useRef } from 'react';
import type { RequestCategoryCatalogEntry } from '../../../../shared/contracts/request-categories';
import type { Locale } from '../../../i18n';
import { CategoryIcon } from '../../../components/CategoryIcons';

export function CategorySelectionDialog({
  categories,
  locale,
  loading,
  busy,
  error,
  onClose,
  onToggle,
  onSave,
}: {
  categories: readonly RequestCategoryCatalogEntry[];
  locale: Locale;
  loading: boolean;
  busy: boolean;
  error: boolean;
  onClose: () => void;
  onToggle: (category: RequestCategoryCatalogEntry) => void;
  onSave: () => void;
}) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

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
      className="family-dialog category-selection-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="family-dialog-form">
        <h2 id={titleId}>{t('Choose categories', 'اختيار الأقسام')}</h2>
        {loading ? (
          <p role="status">{t('Loading categories...', 'جاري تحميل الأقسام...')}</p>
        ) : (
          <ul className="category-selection-list">
            {categories.map((category) => (
              <li key={category.id}>
                <label className="category-selection-option">
                  <input
                    type="checkbox"
                    checked={category.selected}
                    disabled={busy || (!category.isActive && !category.selected)}
                    onChange={() => onToggle(category)}
                  />
                  <CategoryIcon iconKey={category.iconKey} />
                  <span className="category-selection-copy">
                    <strong>
                      <bdi>{category.name}</bdi>
                    </strong>
                    {!category.isActive && <small>{t('Archived category', 'قسم مؤرشف')}</small>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {error && (
          <p className="family-error" role="alert">
            {t('Unable to load or save category selection.', 'تعذر تحميل اختيار الأقسام أو حفظه.')}
          </p>
        )}
        <div className="family-dialog-actions">
          <button type="button" disabled={busy} onClick={onClose}>
            {t('Cancel', 'إلغاء')}
          </button>
          <button
            type="button"
            className="family-primary"
            disabled={busy || loading || categories.length === 0}
            onClick={onSave}
          >
            {t('Save selection', 'حفظ الاختيار')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
