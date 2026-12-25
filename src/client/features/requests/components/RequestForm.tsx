import { useEffect, useRef, useState, useId, type FormEvent } from "react";
import type { FamilyRequest, RequestInput } from "../../../../shared/contracts/requests";
import { catalogApi } from "../../request-categories/api/catalog-api";
import type { RequestCategory } from "../../../../shared/contracts/request-categories";
import type { RequestItem } from "../../../../shared/contracts/request-items";
import { units } from "../request-copy";

export function RequestForm({ item, familyId, busy, onClose, onSave, t, error }: {
  item: FamilyRequest | null;
  error?: string | null;
  familyId: string;
  busy: boolean;
  onClose: () => void;
  onSave: (input: RequestInput) => void;
  t: (en: string, ar: string) => string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [categories, setCategories] = useState<RequestCategory[]>([]);
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? "");
  const [items, setItems] = useState<RequestItem[]>([]);
  const [itemId, setItemId] = useState(item?.itemId ?? "");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    void catalogApi.categories(familyId, controller.signal).then(result => {
      if (!controller.signal.aborted) setCategories(result.categories);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [familyId, revision]);
  useEffect(() => {
    const controller = new AbortController();
    setItems([]);
    setLoading(!!categoryId);
    if (categoryId) void catalogApi.items(familyId, categoryId, controller.signal).then(result => {
      if (!controller.signal.aborted) setItems(result.items);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [familyId, categoryId, revision]);
  const selected = items.find(value => value.id === itemId && value.categoryId === categoryId);
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1));
  const [unit, setUnit] = useState(item?.unit ?? "piece");
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy && selected && !loading && !failed && Number(quantity) > 0 && Number(quantity) <= 999999) {
      onSave({ itemId: selected.id, title: selected.title, quantity: Number(quantity), unit });
    }
  }
  return (
    <dialog ref={dialog} className="family-dialog request-dialog" aria-labelledby={id} onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}>
      <form className="family-dialog-form" onSubmit={submit}>
        <h2 id={id}>{item ? t("Edit request", "تعديل الطلب") : t("New request", "طلب جديد")}</h2>
        <label className="family-field">{t("Category", "التصنيف")}
          <select autoFocus required value={categoryId} disabled={busy} onChange={e => { setCategoryId(e.target.value); setItemId(""); setUnit("piece"); }}>
            <option value="">{t("Select category", "اختر التصنيف")}</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="family-field">{t("Item", "الصنف")}
          <select required value={itemId} disabled={busy || loading || !categoryId} onChange={e => {
            setItemId(e.target.value);
            const next = items.find(value => value.id === e.target.value);
            if (next) setUnit(next.defaultUnit);
          }}>
            <option value="">{loading ? t("Loading...", "جاري التحميل...") : t("Select item", "اختر الصنف")}</option>
            {items.filter(value => value.categoryId === categoryId).map(value => <option key={value.id} value={value.id}>{value.title}</option>)}
          </select>
        </label>
        {failed && <p className="family-error" role="alert">{t("Unable to load catalog", "تعذر تحميل الأصناف")} <button type="button" onClick={() => setRevision(value => value + 1)}>{t("Retry", "إعادة المحاولة")}</button></p>}
        <div className="request-fields">
          <label className="family-field">{t("Quantity", "الكمية المطلوبة")}
            <input type="number" min="0.001" max="999999" step="any" required value={quantity} disabled={busy} onChange={e => setQuantity(e.target.value)} />
          </label>
          <label className="family-field">{t("Unit", "وحدة القياس")}
            <select value={unit} disabled={busy} onChange={e => setUnit(e.target.value)}>
              {units.map(([key, en, ar]) => <option key={key} value={key}>{t(en, ar)}</option>)}
            </select>
          </label>
        </div>
        {error && <p className="family-error" role="alert">{error}</p>}
        <div className="family-dialog-actions">
          <button type="button" disabled={busy} onClick={onClose}>{t("Cancel", "إلغاء")}</button>
          <button className="family-primary" disabled={busy || loading || failed || !selected} type="submit">{t("Save", "حفظ")}</button>
        </div>
      </form>
    </dialog>
  );
}
