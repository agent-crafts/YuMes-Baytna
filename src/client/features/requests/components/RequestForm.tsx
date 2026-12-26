import { useEffect, useRef, useState, useId, type FormEvent } from 'react';
import { Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import type { FamilyRequest, RequestInput } from '../../../../shared/contracts/requests';
import { CatalogDialog, catalogApi } from '../../request-categories';
import type { RequestCategory } from '../../../../shared/contracts/request-categories';
import type { RequestItem } from '../../../../shared/contracts/request-items';
import { units } from '../request-copy';
import type { Locale } from '../../../i18n';

type CartItem = Omit<RequestInput, 'quantity'> & { quantity: string };
export type RequestFormSubmission =
  | { type: 'create'; inputs: RequestInput[] }
  | { type: 'edit'; input: RequestInput };

export function RequestForm({
  item,
  familyId,
  busy,
  onClose,
  onSave,
  t,
  error,
  locale,
}: {
  item: FamilyRequest | null;
  error?: string | null;
  familyId: string;
  locale: Locale;
  busy: boolean;
  onClose: () => void;
  onSave: (submission: RequestFormSubmission) => void;
  t: (en: string, ar: string) => string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [categories, setCategories] = useState<RequestCategory[]>([]);
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? '');
  const [items, setItems] = useState<RequestItem[]>([]);
  const [itemId, setItemId] = useState(item?.itemId ?? '');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [newItem, setNewItem] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(false);
  const createLock = useRef(false);
  const visibleItems = items.filter(
    (value) =>
      value.categoryId === categoryId &&
      value.title.toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale)),
  );
  const validCart =
    cart.length > 0 &&
    cart.every((value) => {
      const quantity = Number(value.quantity);
      return Number.isFinite(quantity) && quantity > 0 && quantity <= 999999;
    });
  function addToCart(value: RequestItem) {
    setCart((previous) => {
      const existing = previous.find((entry) => entry.itemId === value.id);
      if (existing) {
        return previous.map((entry) =>
          entry.itemId === value.id
            ? { ...entry, quantity: String(Math.min(Number(entry.quantity) + 1, 999999)) }
            : entry,
        );
      }
      return [
        ...previous,
        {
          itemId: value.id,
          title: value.title,
          quantity: '1',
          unit: value.defaultUnit,
        },
      ];
    });
  }
  function updateCart(itemId: string, update: Partial<CartItem>) {
    setCart((previous) =>
      previous.map((entry) => (entry.itemId === itemId ? { ...entry, ...update } : entry)),
    );
  }
  useEffect(() => {
    const controller = new AbortController();
    setCategoryLoading(true);
    setFailed(false);
    void catalogApi
      .categories(familyId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCategories(result.categories);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoryLoading(false);
      });
    return () => controller.abort();
  }, [familyId, revision]);
  useEffect(() => {
    const controller = new AbortController();
    setItems([]);
    setLoading(!!categoryId);
    if (categoryId)
      void catalogApi
        .items(familyId, categoryId, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) setItems(result.items);
        })
        .catch(() => {
          if (!controller.signal.aborted) setFailed(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    return () => controller.abort();
  }, [familyId, categoryId, revision]);
  const selected = items.find((value) => value.id === itemId && value.categoryId === categoryId);
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1));
  const [unit, setUnit] = useState(item?.unit ?? 'piece');
  function selectCategory(nextCategoryId: string) {
    setCategoryId(nextCategoryId);
    setItemId('');
    setSearch('');
    setUnit('piece');
    setNewItem(false);
    setCreateError(false);
  }
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => {
      if (node?.open) node.close();
    };
  }, []);

  async function createItem(title: string, defaultUnit: string) {
    if (createLock.current || !categoryId || title.trim().length < 2) return;
    createLock.current = true;
    setCreating(true);
    setCreateError(false);
    try {
      const normalizedTitle = title.trim();
      const result = await catalogApi.createFromRequest(familyId, {
        categoryId,
        title: normalizedTitle,
        defaultUnit,
      });
      const createdItem = {
        id: result.id,
        familyId,
        categoryId,
        title: normalizedTitle,
        defaultUnit,
      };
      setItems((previous) => [...previous, createdItem]);
      if (item) {
        setItemId(result.id);
        setUnit(defaultUnit);
      } else {
        addToCart(createdItem);
      }
      setNewItem(false);
    } catch {
      setCreateError(true);
    } finally {
      createLock.current = false;
      setCreating(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || creating || newItem) return;
    if (item) {
      if (selected && !loading && !failed && Number(quantity) > 0 && Number(quantity) <= 999999) {
        onSave({
          type: 'edit',
          input: { itemId: selected.id, title: selected.title, quantity: Number(quantity), unit },
        });
      }
    } else if (validCart) {
      onSave({
        type: 'create',
        inputs: cart.map((value) => ({ ...value, quantity: Number(value.quantity) })),
      });
    }
  }
  return (
    <>
      <dialog
        ref={dialog}
        className="family-dialog request-dialog"
        aria-labelledby={id}
        onCancel={(e) => {
          e.preventDefault();
          if (!busy && !creating) onClose();
        }}
      >
        <form className="family-dialog-form" onSubmit={submit}>
          <h2 id={id}>{item ? t('Edit request', 'تعديل الطلب') : t('New request', 'طلب جديد')}</h2>
          <div className="family-field">
            <span>{t('Category', 'التصنيف')}</span>
            {categoryLoading ? (
              <p>{t('Loading categories...', 'جاري تحميل التصنيفات...')}</p>
            ) : categories.length > 0 ? (
              <div
                className="request-category-list"
                role="group"
                aria-label={t('Category', 'التصنيف')}
              >
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    className="request-category-chip"
                    aria-pressed={categoryId === category.id}
                    disabled={busy || creating}
                    onClick={() => selectCategory(category.id)}
                  >
                    <bdi>{category.name}</bdi>
                  </button>
                ))}
              </div>
            ) : !failed ? (
              <p>{t('No categories available', 'لا توجد تصنيفات متاحة')}</p>
            ) : null}
          </div>
          {item ? (
            <>
              <div className="request-item-picker">
                <label className="family-field">
                  {t('Item', 'الصنف')}
                  <select
                    required
                    value={itemId}
                    disabled={busy || creating || loading || !categoryId || newItem}
                    onChange={(e) => {
                      setItemId(e.target.value);
                      const next = items.find((value) => value.id === e.target.value);
                      if (next) setUnit(next.defaultUnit);
                    }}
                  >
                    <option value="">
                      {loading
                        ? t('Loading...', 'جاري التحميل...')
                        : t('Select item', 'اختر الصنف')}
                    </option>
                    {items
                      .filter((value) => value.categoryId === categoryId)
                      .map((value) => (
                        <option key={value.id} value={value.id}>
                          {value.title}
                        </option>
                      ))}
                  </select>
                </label>
                {categoryId && !loading && !failed && !newItem && (
                  <button
                    type="button"
                    className="family-primary request-add-item"
                    aria-label={t('Add new item', 'إضافة صنف جديد')}
                    title={t('Add new item', 'إضافة صنف جديد')}
                    disabled={busy || creating}
                    onClick={() => {
                      setNewItem(true);
                      setCreateError(false);
                    }}
                  >
                    <span className="add-action-icon" aria-hidden="true">
                      <ShoppingBasket size={17} />
                      <Plus size={11} className="add-action-icon-plus" />
                    </span>
                  </button>
                )}
              </div>
              <div className="request-fields">
                <label className="family-field">
                  {t('Quantity', 'الكمية المطلوبة')}
                  <input
                    type="number"
                    min="0.001"
                    max="999999"
                    step="any"
                    required
                    value={quantity}
                    disabled={busy}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </label>
                <label className="family-field">
                  {t('Unit', 'وحدة القياس')}
                  <select value={unit} disabled={busy} onChange={(e) => setUnit(e.target.value)}>
                    {units.map(([key, en, ar]) => (
                      <option key={key} value={key}>
                        {t(en, ar)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          ) : (
            <>
              <div className="request-product-toolbar">
                <label className="family-field">
                  {t('Search items', 'ابحث عن صنف')}
                  <input
                    type="search"
                    value={search}
                    disabled={busy || creating || !categoryId}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t('Search by item name', 'ابحث باسم الصنف')}
                  />
                </label>
                {categoryId && !loading && !failed && !newItem && (
                  <button
                    type="button"
                    className="family-primary request-add-item"
                    aria-label={t('Create catalog item', 'إضافة صنف للكتالوج')}
                    title={t('Create catalog item', 'إضافة صنف للكتالوج')}
                    disabled={busy || creating}
                    onClick={() => {
                      setNewItem(true);
                      setCreateError(false);
                    }}
                  >
                    <span className="add-action-icon" aria-hidden="true">
                      <ShoppingBasket size={17} />
                      <Plus size={11} className="add-action-icon-plus" />
                    </span>
                  </button>
                )}
              </div>
              {categoryId && !loading && !failed && !newItem && (
                <div
                  className="request-product-grid"
                  role="group"
                  aria-label={t('Items', 'الأصناف')}
                >
                  {visibleItems.length > 0 ? (
                    visibleItems.map((value) => (
                      <button
                        key={value.id}
                        type="button"
                        className="request-product-card"
                        aria-pressed={cart.some((entry) => entry.itemId === value.id)}
                        disabled={busy || creating}
                        onClick={() => addToCart(value)}
                      >
                        <span className="request-product-title">
                          <bdi>{value.title}</bdi>
                        </span>
                        <span className="request-product-unit">
                          {units.find((unitOption) => unitOption[0] === value.defaultUnit)?.[
                            locale === 'ar' ? 2 : 1
                          ] ?? value.defaultUnit}
                        </span>
                        <Plus size={17} aria-hidden="true" />
                      </button>
                    ))
                  ) : (
                    <p className="request-empty-products">
                      {t('No matching items', 'لا توجد أصناف مطابقة')}
                    </p>
                  )}
                </div>
              )}
              {cart.length > 0 && (
                <section
                  className="request-cart"
                  aria-label={t('Selected items', 'الأصناف المختارة')}
                >
                  <div className="request-cart-heading">
                    <strong>{t('Cart', 'السلة')}</strong>
                    <span>
                      {cart.length} {t('items', 'أصناف')}
                    </span>
                  </div>
                  {cart.map((entry) => (
                    <div className="request-cart-line" key={entry.itemId}>
                      <strong className="request-cart-title">
                        <bdi>{entry.title}</bdi>
                      </strong>
                      <div className="request-cart-controls">
                        <div className="request-cart-quantity">
                          <input
                            type="number"
                            min="0.001"
                            max="999999"
                            step="any"
                            required
                            aria-label={t(`Quantity for ${entry.title}`, `كمية ${entry.title}`)}
                            value={entry.quantity}
                            disabled={busy || creating}
                            onChange={(event) =>
                              updateCart(entry.itemId, { quantity: event.target.value })
                            }
                          />
                        </div>
                        <select
                          aria-label={t(`Unit for ${entry.title}`, `وحدة ${entry.title}`)}
                          value={entry.unit}
                          disabled={busy || creating}
                          onChange={(event) =>
                            updateCart(entry.itemId, { unit: event.target.value })
                          }
                        >
                          {units.map(([key, en, ar]) => (
                            <option key={key} value={key}>
                              {t(en, ar)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="request-cart-remove"
                          aria-label={t(`Remove ${entry.title}`, `حذف ${entry.title}`)}
                          disabled={busy || creating}
                          onClick={() =>
                            setCart((previous) =>
                              previous.filter((value) => value.itemId !== entry.itemId),
                            )
                          }
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
          {failed && (
            <p className="family-error" role="alert">
              {t('Unable to load catalog', 'تعذر تحميل الأصناف')}{' '}
              <button type="button" onClick={() => setRevision((value) => value + 1)}>
                {t('Retry', 'إعادة المحاولة')}
              </button>
            </p>
          )}
          {error && (
            <p className="family-error" role="alert">
              {error}
            </p>
          )}
          <div className="family-dialog-actions">
            <button type="button" disabled={busy} onClick={onClose}>
              {t('Cancel', 'إلغاء')}
            </button>
            <button
              className="family-primary"
              disabled={
                busy || creating || newItem || (item ? loading || failed || !selected : !validCart)
              }
              type="submit"
            >
              {item ? t('Save', 'حفظ') : t('Save requests', 'حفظ الطلبات')}
            </button>
          </div>
        </form>
      </dialog>
      {newItem && (
        <CatalogDialog
          action={{ resource: 'request-items', name: '', unit }}
          locale={locale}
          busy={busy || creating}
          error={createError}
          onClose={() => setNewItem(false)}
          onSave={(name, defaultUnit) => void createItem(name, defaultUnit)}
        />
      )}
    </>
  );
}
