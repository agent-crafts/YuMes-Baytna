import { useEffect, useRef, useState, useId, type FormEvent } from "react";
import type { FamilyRequest, RequestInput, RequestCatalogItem } from "../../../../shared/contracts/requests";
import { units } from "../request-copy";

export function RequestForm({ item, catalog, busy, onClose, onSave, t, error }: {
  item: FamilyRequest | null;
  error?: string | null;
  catalog: RequestCatalogItem[];
  busy: boolean;
  onClose: () => void;
  onSave: (input: RequestInput) => void;
  t: (en: string, ar: string) => string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [title, setTitle] = useState(item?.title ?? "");
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1));
  const [unit, setUnit] = useState(item?.unit ?? "piece");
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  const suggestions = catalog
    .filter(r => r.title !== title && r.title.toLowerCase().includes(title.toLowerCase())).slice(0, 6);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy && title.trim().length >= 2 && Number(quantity) > 0 && Number(quantity) <= 999999) {
      onSave({ title: title.trim(), quantity: Number(quantity), unit });
    }
  }
  return (
    <dialog ref={dialog} className="family-dialog request-dialog" aria-labelledby={id} onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}>
      <form className="family-dialog-form" onSubmit={submit}>
        <h2 id={id}>{item ? t("Edit request", "تعديل الطلب") : t("New request", "طلب جديد")}</h2>
        <label className="family-field">{t("Item", "الصنف")}
          <input autoFocus required minLength={2} maxLength={160} value={title} disabled={busy} onChange={e => setTitle(e.target.value)} autoComplete="off" />
        </label>
        {suggestions.length > 0 && <div className="request-suggestions">
          {suggestions.map(r => <button key={r.title} type="button" disabled={busy} onClick={() => { setTitle(r.title); setUnit(r.unit); }}>{r.title}</button>)}
        </div>}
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
          <button className="family-primary" disabled={busy} type="submit">{t("Save", "حفظ")}</button>
        </div>
      </form>
    </dialog>
  );
}
