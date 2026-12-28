import { useEffect, useRef, useState, useId, type FormEvent } from 'react';
import { Minus, Plus, Package, ShoppingCart, Trash2 } from 'lucide-react';
import type { FamilyRequest, RequestInput } from '../../../../shared/contracts/requests';
import { CatalogDialog, catalogApi } from '../../request-categories';
import { CategorySelector } from '../../../components/CategorySelector';
import type { RequestCategory } from '../../../../shared/contracts/request-categories';
import type { RequestItem } from '../../../../shared/contracts/request-items';
import { requestApi } from '../api/request-api';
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
  const [existingRequests, setExistingRequests] = useState<FamilyRequest[]>([]);
  const [checkingExisting, setCheckingExisting] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);
  const [existingRequestsRevision, setExistingRequestsRevision] = useState(0);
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
  const selectedCart = cart.filter((entry) => {
    const quantity = Number(entry.quantity);
    return Number.isFinite(quantity) && quantity > 0;
  });
  const cartQuantityTotal = selectedCart.reduce(
    (total, entry) => total + Number(entry.quantity),
    0,
  );
  const formattedCartQuantity = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 6,
  }).format(cartQuantityTotal);
  const validCart =
    selectedCart.length > 0 &&
    selectedCart.every((value) => {
      const quantity = Number(value.quantity);
      return Number.isFinite(quantity) && quantity > 0 && quantity <= 999999;
    });
  const quantityLimitExceeded = selectedCart.some((entry) => {
    const currentQuantity = existingRequests
      .filter((request) => request.itemId === entry.itemId && request.unit === entry.unit)
      .reduce((total, request) => total + request.quantity, 0);
    return currentQuantity + Number(entry.quantity) > 999999;
  });
  function updateCartItem(value: RequestItem, update: Partial<CartItem>) {
    setCart((previous) => {
      const existing = previous.find((entry) => entry.itemId === value.id);
      const nextEntry: CartItem = {
        itemId: value.id,
        title: value.title,
        quantity: update.quantity ?? existing?.quantity ?? '0',
        unit: update.unit ?? existing?.unit ?? value.defaultUnit,
      };
      if (existing) {
        return previous.map((entry) => (entry.itemId === value.id ? nextEntry : entry));
      }
      return [...previous, nextEntry];
    });
  }
  function addToCart(value: RequestItem) {
    setCart((previous) => {
      const existing = previous.find((entry) => entry.itemId === value.id);
      const current = Number(existing?.quantity ?? 0);
      const quantity = Number.isFinite(current) ? current : 0;
      const nextEntry: CartItem = {
        itemId: value.id,
        title: value.title,
        quantity: String(Math.min(quantity + 1, 999999)),
        unit: existing?.unit ?? value.defaultUnit,
      };
      if (existing) {
        return previous.map((entry) => (entry.itemId === value.id ? nextEntry : entry));
      }
      return [...previous, nextEntry];
    });
  }
  function adjustCartQuantity(value: RequestItem, step: -1 | 1) {
    setCart((previous) => {
      const existing = previous.find((entry) => entry.itemId === value.id);
      const current = Number(existing?.quantity ?? 0);
      const quantity = Number.isFinite(current) ? current : 0;
      const nextEntry: CartItem = {
        itemId: value.id,
        title: value.title,
        quantity: String(Math.min(999999, Math.max(0, quantity + step))),
        unit: existing?.unit ?? value.defaultUnit,
      };
      if (existing) {
        return previous.map((entry) => (entry.itemId === value.id ? nextEntry : entry));
      }
      return [...previous, nextEntry];
    });
  }
  function removeCartItem(itemId: string) {
    setCart((previous) => previous.filter((entry) => entry.itemId !== itemId));
  }
  useEffect(() => {
    if (item) return;
    const controller = new AbortController();
    let active = true;
    setCheckingExisting(true);
    setCheckFailed(false);
    setExistingRequests([]);
    void requestApi
      .list(familyId, 'open', controller.signal)
      .then((result) => {
        if (active) setExistingRequests(result.requests);
      })
      .catch(() => {
        if (active) setCheckFailed(true);
      })
      .finally(() => {
        if (active) setCheckingExisting(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [familyId, item, existingRequestsRevision]);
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
    if (busy || creating || newItem || checkingExisting || checkFailed) return;
    if (item) {
      if (selected && !loading && !failed && Number(quantity) > 0 && Number(quantity) <= 999999) {
        onSave({
          type: 'edit',
          input: { itemId: selected.id, title: selected.title, quantity: Number(quantity), unit },
        });
      }
    } else if (validCart && !quantityLimitExceeded) {
      onSave({
        type: 'create',
        inputs: selectedCart.map((value) => ({ ...value, quantity: Number(value.quantity) })),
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
          if (!busy && !creating && !checkingExisting) onClose();
        }}
      >
        <form className="family-dialog-form" onSubmit={submit}>
          <header className="request-dialog-heading">
            <h2 id={id}>
              {item ? t('Edit request', 'تعديل الطلب') : t('Request cart', 'سلة الطلبات')}
            </h2>
            {!item && (
              <output
                className="request-cart-summary"
                aria-label={t(
                  `Total quantity ${formattedCartQuantity}`,
                  `إجمالي الكميات ${formattedCartQuantity}`,
                )}
              >
                <span className="request-cart-summary-icon">
                  <ShoppingCart size={20} aria-hidden="true" />
                  <strong className="request-cart-summary-count">
                    {formattedCartQuantity}
                  </strong>
                </span>
              </output>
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
              {selected && !loading && !failed && (
                <div
                  className="request-cart request-item-list"
                  role="group"
                  aria-label={t('Request item', 'صنف الطلب')}
                >
                  <RequestItemRow
                    item={selected}
                    entry={{
                      itemId: selected.id,
                      title: selected.title,
                      quantity,
                      unit,
                    }}
                    existingRequests={[]}
                    locale={locale}
                    t={t}
                    disabled={busy || creating}
                    onQuantityChange={setQuantity}
                    onUnitChange={setUnit}
                    onAdjustQuantity={(step) =>
                      setQuantity((current) => {
                        const value = Number(current);
                        const safeValue = Number.isFinite(value) ? value : 0;
                        return String(Math.min(999999, Math.max(0, safeValue + step)));
                      })
                    }
                  />
                </div>
              )}
            </>
          ) : (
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
              </div>
              <div className="request-items-scroll">
                {checkingExisting && (
                  <p role="status">
                    {t('Checking open requests...', 'جاري التحقق من الطلبات المفتوحة...')}
                  </p>
                )}
                {categoryId && loading && (
                  <p role="status">{t('Loading items...', 'جاري تحميل الأصناف...')}</p>
                )}
                {categoryId && !loading && !failed && !newItem && (
                  <>
                    {visibleItems.length > 0 ? (
                      <div
                        className="request-cart request-item-list"
                        role="group"
                        aria-label={t('Items', 'الأصناف')}
                      >
                        {visibleItems.map((value) => {
                          const entry = cart.find((current) => current.itemId === value.id) ?? {
                            itemId: value.id,
                            title: value.title,
                            quantity: '0',
                            unit: value.defaultUnit,
                          };

                          return (
                            <RequestItemRow
                              key={value.id}
                              item={value}
                              entry={entry}
                              existingRequests={existingRequests}
                              locale={locale}
                              t={t}
                              disabled={busy || creating}
                              onQuantityChange={(quantity) =>
                                updateCartItem(value, { quantity })
                              }
                              onUnitChange={(nextUnit) =>
                                updateCartItem(value, { unit: nextUnit })
                              }
                              onAdjustQuantity={(step) => adjustCartQuantity(value, step)}
                              onRemove={() => removeCartItem(value.id)}
                            />
                          );
                        })}
                      </div>
                    ) : (
                      <p className="request-empty-products">
                        {t('No matching items', 'لا توجد أصناف مطابقة')}
                      </p>
                    )}
                  </>
                )}
              </div>
              {quantityLimitExceeded && (
                <p className="family-error" role="alert">
                  {t(
                    'A combined quantity cannot exceed 999,999. Reduce the item quantity before saving.',
                    'لا يمكن أن تتجاوز الكمية الإجمالية 999,999. قلّل كمية الصنف قبل الحفظ.',
                  )}
                </p>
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
          {checkFailed && (
            <p className="family-error" role="alert">
              {t(
                'Unable to check the open requests. Retry before saving.',
                'تعذر التحقق من الطلبات المفتوحة. أعد المحاولة قبل الحفظ.',
              )}
              {' '}
              <button
                type="button"
                disabled={checkingExisting}
                onClick={() => setExistingRequestsRevision((value) => value + 1)}
              >
                {t('Retry', 'إعادة المحاولة')}
              </button>
            </p>
          )}
          <div className="family-dialog-actions">
            <button type="button" disabled={busy || creating || checkingExisting} onClick={onClose}>
              {t('Cancel', 'إلغاء')}
            </button>
            {item ? (
              <button
                className="family-primary"
                disabled={
                  busy ||
                  creating ||
                  loading ||
                  failed ||
                  !selected ||
                  !Number.isFinite(Number(quantity)) ||
                  Number(quantity) <= 0 ||
                  Number(quantity) > 999999
                }
                type="submit"
              >
                {t('Save', 'حفظ')}
              </button>
            ) : (
              <button
                className="family-primary"
                type="submit"
                disabled={
                  busy ||
                  creating ||
                  checkingExisting ||
                  checkFailed ||
                  newItem ||
                  !validCart ||
                  quantityLimitExceeded
                }
              >
                {checkingExisting
                  ? t('Checking requests...', 'جاري التحقق من الطلبات...')
                  : t('Save requests', 'حفظ الطلبات')}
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

function RequestItemRow({
  item,
  entry,
  existingRequests,
  locale,
  t,
  disabled,
  onQuantityChange,
  onUnitChange,
  onAdjustQuantity,
  onRemove,
}: {
  item: RequestItem;
  entry: CartItem;
  existingRequests: FamilyRequest[];
  locale: Locale;
  t: (en: string, ar: string) => string;
  disabled: boolean;
  onQuantityChange: (quantity: string) => void;
  onUnitChange: (unit: string) => void;
  onAdjustQuantity: (step: -1 | 1) => void;
  onRemove?: () => void;
}) {
  const quantityValue = Number(entry.quantity);
  const hasQuantity = Number.isFinite(quantityValue) && quantityValue > 0;
  const hasChanges = hasQuantity || entry.unit !== item.defaultUnit;
  const existingByUnit = existingRequests
    .filter((request) => request.itemId === item.id)
    .reduce((quantities, request) => {
      quantities.set(
        request.unit,
        (quantities.get(request.unit) ?? 0) + request.quantity,
      );
      return quantities;
    }, new Map<string, number>());
  const sameUnitQuantity = existingByUnit.get(entry.unit) ?? 0;
  const formatQuantity = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(value);
  const formatUnit = (value: string) => {
    const option = units.find(([key]) => key === value);
    return option ? t(option[1], option[2]) : value;
  };
  const existingUnitSummary = [...existingByUnit.entries()]
    .map(
      ([existingUnit, quantity]) =>
        `${formatQuantity(quantity)} ${formatUnit(existingUnit)}`,
    )
    .join(locale === 'ar' ? '، ' : ', ');

  return (
    <div className="request-cart-line" role="group" aria-label={item.title}>
      <div className="request-cart-main">
        <div className="request-cart-copy">
          <strong className="request-cart-title" title={item.title}>
            <bdi>{item.title}</bdi>
          </strong>
        </div>
        <div className="request-cart-quantity">
          <button
            type="button"
            className="request-cart-step"
            aria-label={t(`Increase quantity for ${item.title}`, `زيادة كمية ${item.title}`)}
            title={t('Increase quantity', 'زيادة الكمية')}
            disabled={disabled || quantityValue >= 999999}
            onClick={() => onAdjustQuantity(1)}
          >
            <Plus size={13} aria-hidden="true" />
          </button>
          <input
            type="number"
            min="0"
            max="999999"
            step="any"
            aria-label={t(`Quantity for ${item.title}`, `كمية ${item.title}`)}
            value={entry.quantity}
            disabled={disabled}
            onChange={(event) => onQuantityChange(event.target.value)}
            onBlur={(event) => {
              if (event.currentTarget.value === '') onQuantityChange('0');
            }}
          />
          <button
            type="button"
            className="request-cart-step"
            aria-label={t(`Decrease quantity for ${item.title}`, `تقليل كمية ${item.title}`)}
            title={t('Decrease quantity', 'تقليل الكمية')}
            disabled={disabled || !Number.isFinite(quantityValue) || quantityValue <= 0}
            onClick={() => onAdjustQuantity(-1)}
          >
            <Minus size={13} aria-hidden="true" />
          </button>
        </div>
        <select
          className="request-cart-unit-select"
          aria-label={t(`Unit for ${item.title}`, `وحدة ${item.title}`)}
          value={entry.unit}
          disabled={disabled}
          onChange={(event) => onUnitChange(event.target.value)}
        >
          {units.map(([key, en, ar]) => (
            <option key={key} value={key}>
              {t(en, ar)}
            </option>
          ))}
        </select>
        {onRemove && (
          <button
            type="button"
            className="request-cart-remove"
            aria-label={t(`Remove ${item.title}`, `حذف ${item.title}`)}
            title={t('Remove item', 'حذف الصنف')}
            disabled={disabled || !hasChanges}
            onClick={onRemove}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      {sameUnitQuantity > 0 ? (
        <div className="request-cart-duplicate-alert" role="note">
          <span>
            {hasQuantity
              ? t(
                  `Requested: ${formatQuantity(sameUnitQuantity)} ${formatUnit(entry.unit)}; after saving: ${formatQuantity(sameUnitQuantity + quantityValue)} ${formatUnit(entry.unit)}.`,
                  `مطلوب: ${formatQuantity(sameUnitQuantity)} ${formatUnit(entry.unit)}، وبعد الحفظ هيبقى ${formatQuantity(sameUnitQuantity + quantityValue)} ${formatUnit(entry.unit)}.`,
                )
              : t(
                  `Requested: ${formatQuantity(sameUnitQuantity)} ${formatUnit(entry.unit)}.`,
                  `مطلوب: ${formatQuantity(sameUnitQuantity)} ${formatUnit(entry.unit)}.`,
                )}
          </span>
        </div>
      ) : existingByUnit.size > 0 ? (
        <div className="request-cart-separate-note">
          <span>
            {t(
              `Requested: ${existingUnitSummary}. This request will stay separate because the unit is different.`,
              `مطلوب: ${existingUnitSummary}، وده هيبقى طلب جديد لاختلاف الوحدة.`,
            )}
          </span>
        </div>
      ) : null}
    </div>
  );
}
