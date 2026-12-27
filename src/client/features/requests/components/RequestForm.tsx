import { useEffect, useRef, useState, useId, type FormEvent } from 'react';
import { Minus, Plus, Package, ShoppingCart, Trash2 } from 'lucide-react';
import type { FamilyRequest, RequestInput } from '../../../../shared/contracts/requests';
import { CatalogDialog, catalogApi } from '../../request-categories';
import { CategorySelector } from '../../../components/CategorySelector';
import type { RequestCategory } from '../../../../shared/contracts/request-categories';
import type { RequestItem } from '../../../../shared/contracts/request-items';
import { units } from '../request-copy';
import type { Locale } from '../../../i18n';

type CartItem = Omit<RequestInput, 'quantity'> & { quantity: string };
type RequestStep = 'items' | 'cart';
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
  const [requestStep, setRequestStep] = useState<RequestStep>('items');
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
  function adjustCartQuantity(itemId: string, step: -1 | 1) {
    setCart((previous) =>
      previous.map((entry) => {
        if (entry.itemId !== itemId) return entry;

        const current = Number(entry.quantity);
        const quantity = Number.isFinite(current) ? current : 0;

        return {
          ...entry,
          quantity: String(Math.min(999999, Math.max(1, quantity + step))),
        };
      }),
    );
  }
  useEffect(() => {
    const controller = new AbortController();
    setCategoryLoading(true);
    setFailed(false);
    void catalogApi
      .categories(familyId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setCategories(result.categories);
          if (!item) {
            setCategoryId((current) =>
              result.categories.some((category) => category.id === current)
                ? current
                : (result.categories[0]?.id ?? ''),
            );
          }
        }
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
    if (!node) return;

    const previousOverflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';

    return () => {
      if (node.open) node.close();
      document.body.style.overflow = previousOverflow;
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
    if (!item) {
      const submitter =
        event.nativeEvent instanceof SubmitEvent ? event.nativeEvent.submitter : null;
      if (
        requestStep !== 'cart' ||
        submitter?.getAttribute('data-request-action') !== 'save'
      )
        return;
    }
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
        className={
          'family-dialog request-dialog request-form-dialog' +
          (item ? '' : ' request-create-dialog')
        }
        aria-labelledby={id}
        onCancel={(e) => {
          e.preventDefault();
          if (!busy && !creating) onClose();
        }}
      >
        <form className="family-dialog-form" onSubmit={submit}>
          <header className="request-dialog-heading">
            <h2 id={id}>
              {item ? t('Edit request', 'تعديل الطلب') : t('New request', 'طلب جديد')}
            </h2>
            {!item && (
              <div
                className="request-step-navigation"
                role="group"
                aria-label={t('Request steps', 'خطوات الطلب')}
              >
                <button
                  type="button"
                  className="request-step-button"
                  aria-label={t('Choose items', 'اختيار الأصناف')}
                  title={t('Choose items', 'اختيار الأصناف')}
                  aria-pressed={requestStep === 'items'}
                  disabled={busy || creating}
                  onClick={() => setRequestStep('items')}
                >
                  <Package size={20} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="request-step-button"
                  aria-label={t(
                    `Open cart, ${cart.length} items`,
                    `فتح السلة، ${cart.length} أصناف`,
                  )}
                  title={t('Open cart', 'فتح السلة')}
                  aria-pressed={requestStep === 'cart'}
                  disabled={busy || creating || cart.length === 0}
                  onClick={() => setRequestStep('cart')}
                >
                  <ShoppingCart size={20} aria-hidden="true" />
                  {cart.length > 0 && (
                    <span className="request-step-count" aria-hidden="true">
                      {cart.length}
                    </span>
                  )}
                </button>
              </div>
            )}
          </header>
          {item ? (
            <>
              <div className="family-field">
                {categoryLoading ? (
                  <p>{t('Loading categories...', 'جاري تحميل الأقسام...')}</p>
                ) : categories.length > 0 ? (
                  <CategorySelector
                    categories={categories}
                    selectedId={categoryId}
                    ariaLabel={t('Category', 'القسم')}
                    disabled={busy || creating}
                    onSelect={selectCategory}
                  />
                ) : !failed ? (
                  <p>{t('No categories available', 'لا توجد أقسام متاحة')}</p>
                ) : null}
              </div>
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
                      <Package size={17} />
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
              {requestStep === 'items' ? (
                <>
                  <div className="family-field">
                    {categoryLoading ? (
                      <p>{t('Loading categories...', 'جاري تحميل الأقسام...')}</p>
                    ) : categories.length > 0 ? (
                      <CategorySelector
                        categories={categories}
                        selectedId={categoryId}
                        ariaLabel={t('Category', 'القسم')}
                        disabled={busy || creating}
                        onSelect={selectCategory}
                      />
                    ) : !failed ? (
                      <p>{t('No categories available', 'لا توجد أقسام متاحة')}</p>
                    ) : null}
                  </div>
                  <div className="request-product-toolbar">
                    <label className="family-field">
                      <input
                        type="search"
                        aria-label={t('Search items', 'ابحث عن صنف')}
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
                          <Package size={17} />
                          <Plus size={11} className="add-action-icon-plus" />
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="request-items-scroll">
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
                              <span className="request-product-identity">
                                <Package
                                  className="request-product-icon"
                                  size={20}
                                  aria-hidden="true"
                                />
                                <span className="request-product-title">
                                  <bdi>{value.title}</bdi>
                                </span>
                              </span>
                              <Plus className="request-product-add" size={18} aria-hidden="true" />
                            </button>
                          ))
                        ) : (
                          <p className="request-empty-products">
                            {t('No matching items', 'لا توجد أصناف مطابقة')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <section
                  className="request-items-scroll request-cart-review-scroll"
                  aria-label={t('Selected items', 'الأصناف المختارة')}
                >
                  {cart.length > 0 ? (
                    <div className="request-cart request-cart-review">
                      <div className="request-cart-heading">
                        <strong>{t('Cart', 'السلة')}</strong>
                        <span>
                          {cart.length} {t('items', 'أصناف')}
                        </span>
                      </div>
                      {cart.map((entry) => {
                        const quantityValue = Number(entry.quantity);
                        return (
                          <div className="request-cart-line" key={entry.itemId}>
                            <strong className="request-cart-title" title={entry.title}>
                              <bdi>{entry.title}</bdi>
                            </strong>
                            <div className="request-cart-quantity">
                              <button
                                type="button"
                                className="request-cart-step"
                                aria-label={t(
                                  `Increase quantity for ${entry.title}`,
                                  `زيادة كمية ${entry.title}`,
                                )}
                                title={t('Increase quantity', 'زيادة الكمية')}
                                disabled={busy || creating || quantityValue >= 999999}
                                onClick={() => adjustCartQuantity(entry.itemId, 1)}
                              >
                                <Plus size={13} aria-hidden="true" />
                              </button>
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
                              <button
                                type="button"
                                className="request-cart-step"
                                aria-label={t(
                                  `Decrease quantity for ${entry.title}`,
                                  `تقليل كمية ${entry.title}`,
                                )}
                                title={t('Decrease quantity', 'تقليل الكمية')}
                                disabled={
                                  busy ||
                                  creating ||
                                  !Number.isFinite(quantityValue) ||
                                  quantityValue <= 1
                                }
                                onClick={() => adjustCartQuantity(entry.itemId, -1)}
                              >
                                <Minus size={13} aria-hidden="true" />
                              </button>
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
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="request-empty-products">
                      {t('No items selected', 'لم يتم اختيار أصناف')}
                    </p>
                  )}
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
            {item ? (
              <button
                className="family-primary"
                disabled={busy || creating || loading || failed || !selected}
                type="submit"
              >
                {t('Save', 'حفظ')}
              </button>
            ) : requestStep === 'items' ? (
              <button
                type="button"
                className="family-primary"
                disabled={busy || creating || newItem || !validCart}
                onClick={(event) => {
                  event.preventDefault();
                  setRequestStep('cart');
                }}
              >
                {t('View cart', 'عرض السلة')} ({cart.length})
              </button>
            ) : (
              <button
                className="family-primary"
                data-request-action="save"
                disabled={busy || creating || newItem || !validCart}
                type="submit"
              >
                {t('Save requests', 'حفظ الطلبات')}
              </button>
            )}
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
