import { useEffect, useRef, useState, useId } from 'react';
import { FolderTree, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  isCategoryIconKey,
  type CategoryIconKey,
  type GlobalRequestCategory,
} from '../../../../shared/contracts/request-categories';
import { CATEGORY_ICON_OPTIONS } from '../../../components/category-icon-options';
import { Panel } from '../../../components/ui';
import { CategoryIcon } from '../../../components/CategoryIcons';
import type { Locale } from '../../../i18n';
import { adminCategoryApi } from '../api/admin-category-api';
import '../../families/family.css';
import './admin-categories.css';

type CategoryAction = {
  id?: string;
  name: string;
  iconKey: CategoryIconKey;
  archive?: boolean;
  restore?: boolean;
};

export function AdminCategoriesPage({ locale, subtitle }: { locale: Locale; subtitle: string }) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const [categories, setCategories] = useState<GlobalRequestCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState<CategoryAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    void adminCategoryApi
      .categories(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCategories(result.categories);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  function open(next: CategoryAction) {
    setError(false);
    setAction(next);
  }

  async function save(name: string, iconKey: CategoryIconKey) {
    if (!action || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(false);
    try {
      if (action.archive && action.id) {
        await adminCategoryApi.archive(action.id);
      } else if (action.restore && action.id) {
        await adminCategoryApi.restore(action.id);
      } else if (action.id) {
        await adminCategoryApi.update(action.id, {
          name,
          iconKey,
        });
      } else {
        await adminCategoryApi.create({
          name,
          iconKey,
        });
      }
      setAction(null);
      setRevision((value) => value + 1);
    } catch {
      setError(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="family-page admin-categories-page">
      <header className="family-heading family-compact-heading">
        <div className="page-heading-copy">
          <h1>{t('Shared categories', 'الأقسام المشتركة')}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <button
          type="button"
          className="family-primary"
          disabled={busy}
          onClick={() => open({ name: '', iconKey: 'general' })}
        >
          <span className="add-action-icon" aria-hidden="true">
            <FolderTree size={18} />
            <Plus size={11} className="add-action-icon-plus" />
          </span>
          <span className="family-action-label">{t('New category', 'قسم جديد')}</span>
        </button>
      </header>
      {loading ? (
        <Panel>
          <p role="status">{t('Loading categories...', 'جاري تحميل الأقسام...')}</p>
        </Panel>
      ) : failed ? (
        <Panel>
          <div className="family-feedback" role="alert">
            <p>{t('Unable to load categories.', 'تعذر تحميل الأقسام.')}</p>
            <button type="button" onClick={() => setRevision((value) => value + 1)}>
              {t('Retry', 'إعادة المحاولة')}
            </button>
          </div>
        </Panel>
      ) : categories.length === 0 ? (
        <Panel>
          <div className="family-empty">
            <FolderTree size={25} aria-hidden="true" />
            <h2>{t('No categories yet', 'لا توجد أقسام بعد')}</h2>
          </div>
        </Panel>
      ) : (
        <Panel>
          <ul
            className="admin-category-list"
            aria-label={t('Shared categories', 'الأقسام المشتركة')}
          >
            {categories.map((category) => (
              <li className="admin-category-row" key={category.id}>
                <span className="admin-category-icon" aria-hidden="true">
                  <CategoryIcon iconKey={category.iconKey} />
                </span>
                <div className="admin-category-copy">
                  <strong>
                    <bdi>{category.name}</bdi>
                  </strong>
                  {!category.isActive && <small>{t('Archived', 'مؤرشف')}</small>}
                </div>
                <div className="family-row-actions">
                  {category.isActive ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={t('Edit', 'تعديل') + ' — ' + category.name}
                        onClick={() =>
                          open({
                            id: category.id,
                            name: category.name,
                            iconKey: category.iconKey,
                          })
                        }
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="family-remove"
                        disabled={busy}
                        aria-label={t('Archive', 'أرشفة') + ' — ' + category.name}
                        onClick={() =>
                          open({
                            id: category.id,
                            name: category.name,
                            iconKey: category.iconKey,
                            archive: true,
                          })
                        }
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={t('Restore', 'استعادة') + ' — ' + category.name}
                      onClick={() =>
                        open({
                          id: category.id,
                          name: category.name,
                          iconKey: category.iconKey,
                          restore: true,
                        })
                      }
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {action && (
        <AdminCategoryDialog
          action={action}
          locale={locale}
          busy={busy}
          error={error}
          onClose={() => setAction(null)}
          onSave={(name, iconKey) => void save(name, iconKey)}
        />
      )}
    </div>
  );
}

function AdminCategoryDialog({
  action,
  locale,
  busy,
  error,
  onClose,
  onSave,
}: {
  action: CategoryAction;
  locale: Locale;
  busy: boolean;
  error: boolean;
  onClose: () => void;
  onSave: (name: string, iconKey: CategoryIconKey) => void;
}) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [name, setName] = useState(action.name);
  const [iconKey, setIconKey] = useState<CategoryIconKey>(action.iconKey);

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
      className="family-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <form
        className="family-dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && !action.archive) onSave(name.trim(), iconKey);
          if (!busy && action.archive) onSave(action.name, action.iconKey);
        }}
      >
        {action.archive ? (
          <>
            <h2 id={titleId}>{t('Archive category', 'أرشفة القسم')}</h2>
            <p>
              {t(
                'This category will no longer be available for selection. Existing items and request history will be kept.',
                'لن يكون هذا القسم متاحاً للاختيار، وستظل الأصناف وسجل الطلبات محفوظة.',
              )}
            </p>
            <strong>
              <bdi>{action.name}</bdi>
            </strong>
          </>
        ) : action.restore ? (
          <>
            <h2 id={titleId}>{t('Restore category', 'استعادة القسم')}</h2>
            <p>
              {t(
                'Make this category available again to homes that selected it.',
                'إتاحة هذا القسم مجدداً للبيوت التي اختارته.',
              )}
            </p>
            <strong>
              <bdi>{action.name}</bdi>
            </strong>
          </>
        ) : (
          <>
            <h2 id={titleId}>
              {action.id ? t('Edit category', 'تعديل القسم') : t('New category', 'قسم جديد')}
            </h2>
            <label className="family-field">
              {t('Name', 'الاسم')}
              <input
                autoFocus
                required
                minLength={2}
                maxLength={160}
                value={name}
                disabled={busy}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="family-field">
              {t('Category icon', 'أيقونة القسم')}
              <span className="admin-category-icon-picker">
                <select
                  value={iconKey}
                  disabled={busy}
                  onChange={(event) => {
                    if (isCategoryIconKey(event.target.value)) {
                      setIconKey(event.target.value);
                    }
                  }}
                >
                  {CATEGORY_ICON_OPTIONS.map((option) => (
                    <option key={option.key} value={option.key}>
                      {t(option.en, option.ar)}
                    </option>
                  ))}
                </select>
                <CategoryIcon iconKey={iconKey} />
              </span>
            </label>
          </>
        )}
        {error && (
          <p className="family-error" role="alert">
            {t(
              'Unable to save this category. Check its name and icon.',
              'تعذر حفظ القسم. تحقق من الاسم والأيقونة.',
            )}
          </p>
        )}
        <div className="family-dialog-actions">
          <button type="button" autoFocus={action.archive} disabled={busy} onClick={onClose}>
            {t('Cancel', 'إلغاء')}
          </button>
          <button
            type="submit"
            disabled={busy || (!action.archive && !action.restore && name.trim().length < 2)}
            className={action.archive ? 'family-danger' : 'family-primary'}
          >
            {action.archive
              ? t('Archive', 'أرشفة')
              : action.restore
                ? t('Restore', 'استعادة')
                : t('Save', 'حفظ')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
