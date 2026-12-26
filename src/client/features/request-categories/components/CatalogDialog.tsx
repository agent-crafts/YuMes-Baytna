import { useEffect, useRef, useState, useId } from "react";
import { units } from "../../requests/request-copy";
import type { Locale } from "../../../i18n";
export type CatalogAction = { resource: "request-categories" | "request-items"; id?: string; name: string; unit?: string; remove?: boolean };

export function CatalogDialog({ action, locale, busy, error, onClose, onSave }: {
  action: CatalogAction; locale: Locale; busy: boolean; error: boolean;
  onClose: () => void; onSave: (name: string, unit: string) => void;
}) {
  const t = (en: string, ar: string) => locale === "ar" ? ar : en;
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [name, setName] = useState(action.name);
  const [unit, setUnit] = useState(action.unit ?? "piece");
  const item = action.resource === "request-items";
  useEffect(() => {
    const node = ref.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  return (
    <dialog ref={ref} className="family-dialog" aria-labelledby={id} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <form className="family-dialog-form" onSubmit={event => { event.preventDefault(); if (!busy) onSave(name.trim(), unit); }}>
        <h2 id={id}>{action.remove ? t("Confirm deletion", "تأكيد الحذف") : action.id ? t("Edit", "تعديل") : item ? t("New item", "صنف جديد") : t("New category", "تصنيف جديد")}</h2>
        {action.remove ? (
          <p>
            {item
              ? t(
                  "Are you sure you want to delete the item",
                  "هل تريد حذف الصنف",
                )
              : t(
                  "Are you sure you want to delete the category",
                  "هل تريد حذف التصنيف",
                )}{" "}
            <bdi>{action.name}</bdi>?
          </p>
        ) : <>
          <label className="family-field">{t("Name", "الاسم")}
            <input autoFocus required minLength={2} maxLength={160} value={name} disabled={busy} onChange={event => setName(event.target.value)} />
          </label>
          {item && <label className="family-field">{t("Default unit", "وحدة القياس الافتراضية")}
            <select value={unit} disabled={busy} onChange={event => setUnit(event.target.value)}>
              {units.map(([key, en, ar]) => <option key={key} value={key}>{t(en, ar)}</option>)}
            </select>
          </label>}
        </>}
        {error && <p className="family-error" role="alert">{t("Operation failed. Check for duplicates or linked records.", "تعذر التنفيذ. تحقق من التكرار أو البيانات المرتبطة.")}</p>}
        <div className="family-dialog-actions">
          <button type="button" autoFocus={action.remove} disabled={busy} onClick={onClose}>{t("Cancel", "إلغاء")}</button>
          <button type="submit" disabled={busy} className={action.remove ? "family-danger" : "family-primary"}>{action.remove ? t("Delete", "حذف") : t("Save", "حفظ")}</button>
        </div>
      </form>
    </dialog>
  );
}
