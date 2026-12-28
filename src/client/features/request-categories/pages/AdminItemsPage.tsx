import { useEffect, useId, useRef, useState } from 'react';
import { Package, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { GlobalRequestCategory } from '../../../../shared/contracts/request-categories';
import type {
  GlobalRequestItem,
  RequestItemInput,
} from '../../../../shared/contracts/request-items';
import { Panel } from '../../../components/ui';
import type { Locale } from '../../../i18n';
import { units } from '../../requests/request-copy';
import { adminCategoryApi } from '../api/admin-category-api';
import { adminItemApi } from '../api/admin-item-api';
import '../../families/family.css';
import './admin-items.css';

type ItemAction = {
  id?: string;
  categoryId: string;
  title: string;
  defaultUnit: string;
  archive?: boolean;
  restore?: boolean;
};

export function AdminItemsPage({ locale, subtitle }: { locale: Locale; subtitle: string }) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const [categories, setCategories] = useState<GlobalRequestCategory[]>([]);
  const [items, setItems] = useState<GlobalRequestItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState<ItemAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    void Promise.all([
      adminCategoryApi.categories(controller.signal),
      adminItemApi.items(controller.signal),
    ])
      .then(([categoryResult, itemResult]) => {
        if (!controller.signal.aborted) {
          setCategories(categoryResult.categories);
          setItems(itemResult.items);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  function open(next: ItemAction) {
    setError(false);
    setAction(next);
  }

  async function save(name: string, defaultUnit: string, categoryId: string) {
    if (!action || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(false);
    try {
      if (action.archive && action.id) {
        await adminItemApi.archive(action.id);
      } else if (action.restore && action.id) {
        await adminItemApi.restore(action.id);
      } else {
        const input: RequestItemInput = {
          categoryId,
          title: name,
          defaultUnit,
        };
        if (action.id) await adminItemApi.update(action.id, input);
        else await adminItemApi.create(input);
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

  const visibleItems = items.filter(
    (item) => !categoryFilter || item.categoryId === categoryFilter,
  );

  return (
    <div className="family-page admin-items-page">
      <header className="family-heading family-compact-heading">
        <div className="page-heading-copy">
          <h1>{t('Shared items', 'الأصناف المشتركة')}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <button
          type="button"
          className="family-primary"
          disabled={busy || categories.every((category) => !category.isActive)}
          onClick={() =>
            open({
              categoryId: categories.find((category) => category.isActive)?.id ?? '',
              title: '',
              defaultUnit: 'piece',
            })
          }
        >
          <span className="add-action-icon" aria-hidden="true">
            <Package size={18} />
            <Plus size={11} className="add-action-icon-plus" />
          </span>
          <span className="family-action-label">{t('New item', 'صنف جديد')}</span>
        </button>
      </header>
      <label className="family-field">
        {t('Category', 'القسم')}
        <select
          value={categoryFilter}
          disabled={loading || failed}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="">{t('All categories', 'كل الأقسام')}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
              {!category.isActive ? ` — ${t('Archived', 'مؤرشف')}` : ''}
            </option>
          ))}
        </select>
      </label>
      {loading ? (
        <Panel>
          <p role="status">{t('Loading items...', 'جاري تحميل الأصناف...')}</p>
        </Panel>
      ) : failed ? (
        <Panel>
          <div className="family-feedback" role="alert">
            <p>{t('Unable to load shared items.', 'تعذر تحميل الأصناف المشتركة.')}</p>
            <button type="button" onClick={() => setRevision((value) => value + 1)}>
              {t('Retry', 'إعادة المحاولة')}
            </button>
          </div>
        </Panel>
      ) : visibleItems.length === 0 ? (
        <Panel>
          <div className="family-empty">
            <Package size={25} aria-hidden="true" />
            <h2>{t('No items yet', 'لا توجد أصناف بعد')}</h2>
          </div>
        </Panel>
      ) : (
        <Panel>
          <ul className="admin-item-list" aria-label={t('Shared items', 'الأصناف المشتركة')}>
            {visibleItems.map((item) => {
              const unit = units.find(([key]) => key === item.defaultUnit);
              const unitLabel = unit ? t(unit[1], unit[2]) : item.defaultUnit;

              return (
                <li className="admin-item-row" key={item.id}>
                  <span className="admin-item-icon" aria-hidden="true">
                    <Package size={20} />
                  </span>
                  <div className="admin-item-copy">
                    <strong>
                      <bdi>{item.title}</bdi>
                    </strong>
                    <small>
                      {item.categoryName} · {unitLabel}
                      {!item.isActive ? ` · ${t('Archived', 'مؤرشف')}` : ''}
                    </small>
                  </div>
                  <div className="family-row-actions">
                    {item.isActive ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={t('Edit', 'تعديل') + ' — ' + item.title}
                          onClick={() =>
                            open({
                              id: item.id,
                              categoryId: item.categoryId,
                              title: item.title,
                              defaultUnit: item.defaultUnit,
                            })
                          }
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="family-remove"
                          disabled={busy}
                          aria-label={t('Archive', 'أرشفة') + ' — ' + item.title}
                          onClick={() =>
                            open({
                              id: item.id,
                              categoryId: item.categoryId,
                              title: item.title,
                              defaultUnit: item.defaultUnit,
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
                        disabled={
                          busy ||
                          !categories.some(
                            (category) => category.id === item.categoryId && category.isActive,
                          )
                        }
                        aria-label={t('Restore', 'استعادة') + ' — ' + item.title}
                        onClick={() =>
                          open({
                            id: item.id,
                            categoryId: item.categoryId,
                            title: item.title,
                            defaultUnit: item.defaultUnit,
                            restore: true,
                          })
                        }
                      >
                        <RotateCcw size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      {action && (
        <AdminItemDialog
          action={action}
          categories={categories}
          locale={locale}
          busy={busy}
          error={error}
          onClose={() => setAction(null)}
          onSave={(name, defaultUnit, categoryId) => void save(name, defaultUnit, categoryId)}
        />
      )}
    </div>
  );
}

function AdminItemDialog({
  action,
  categories,
  locale,
  busy,
  error,
  onClose,
  onSave,
}: {
  action: ItemAction;
  categories: readonly GlobalRequestCategory[];
  locale: Locale;
  busy: boolean;
  error: boolean;
  onClose: () => void;
  onSave: (name: string, defaultUnit: string, categoryId: string) => void;
}) {
  const t = (en: string, ar: string) => (locale === 'ar' ? ar : en);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [name, setName] = useState(action.title);
  const [defaultUnit, setDefaultUnit] = useState(action.defaultUnit);
  const [categoryId, setCategoryId] = useState(action.categoryId);
  const activeCategories = categories.filter((category) => category.isActive);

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
          if (!busy && !action.archive && !action.restore) {
            onSave(name.trim(), defaultUnit, categoryId);
          }
          if (!busy && (action.archive || action.restore)) {
            onSave(action.title, action.defaultUnit, action.categoryId);
          }
        }}
      >
        {action.archive ? (
          <>
            <h2 id={titleId}>{t('Archive item', 'أرشفة الصنف')}</h2>
            <p>
              {t(
                'This item will no longer be available for selection. Existing requests will be kept.',
                'لن يكون هذا الصنف متاحاً للاختيار، وستظل الطلبات السابقة محفوظة.',
              )}
            </p>
            <strong>
              <bdi>{action.title}</bdi>
            </strong>
          </>
        ) : action.restore ? (
          <>
            <h2 id={titleId}>{t('Restore item', 'استعادة الصنف')}</h2>
            <p>
              {t(
                'Make this item available again to homes that selected its category.',
                'إتاحة هذا الصنف مجدداً للبيوت التي اختارت قسمه.',
              )}
            </p>
            <strong>
              <bdi>{action.title}</bdi>
            </strong>
          </>
        ) : (
          <>
            <h2 id={titleId}>
              {action.id ? t('Edit item', 'تعديل الصنف') : t('New item', 'صنف جديد')}
            </h2>
            <label className="family-field">
              {t('Category', 'القسم')}
              <select
                required
                value={categoryId}
                disabled={busy || !!action.id}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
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
              {t('Default unit', 'وحدة القياس الافتراضية')}
              <select
                value={defaultUnit}
                disabled={busy}
                onChange={(event) => setDefaultUnit(event.target.value)}
              >
                {units.map(([key, en, ar]) => (
                  <option key={key} value={key}>
                    {t(en, ar)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {error && (
          <p className="family-error" role="alert">
            {t(
              'Unable to save this item. Check its name, category, and unit.',
              'تعذر حفظ الصنف. تحقق من الاسم والقسم والوحدة.',
            )}
          </p>
        )}
        <div className="family-dialog-actions">
          <button type="button" disabled={busy} onClick={onClose}>
            {t('Cancel', 'إلغاء')}
          </button>
          <button
            type="submit"
            disabled={
              busy ||
              (!action.archive && !action.restore && (name.trim().length < 2 || !categoryId))
            }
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
