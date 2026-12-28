import { useEffect, useRef, useState, useId } from "react";
import { Trash2 } from "lucide-react";
import { units } from "../../requests/request-copy";
import type { Locale } from "../../../i18n";
export type CatalogAction =
  | { resource: "request-categories"; id: string; name: string; remove?: boolean }
  | { resource: "request-items"; id?: string; name: string; unit?: string; remove?: boolean };

export function CatalogDialog({ action, locale, busy, error, onClose, onSave }: {
  action: CatalogAction; locale: Locale; busy: boolean; error: boolean;
  onClose: () => void; onSave: (name: string, unit: string) => void;
}) {
  const t = (en: string, ar: string) => locale === "ar" ? ar : en;
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [name, setName] = useState(action.name);
  const [unit, setUnit] = useState(
    action.resource === "request-items" ? action.unit ?? "piece" : "piece",
  );
  const item = action.resource === "request-items";
  const category = action.resource === "request-categories";
  useEffect(() => {
    const node = ref.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  return (
    <dialog ref={ref} className="family-dialog" aria-labelledby={id} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <form className="family-dialog-form" onSubmit={event => { event.preventDefault(); if (!busy) onSave(name.trim(), unit); }}>
        {action.remove ? (
          <>
            <div className="family-dialog-heading catalog-delete-heading">
              <span className="family-icon catalog-delete-icon" aria-hidden="true">
                <Trash2 size={20} />
              </span>
              <h2 id={id}>{t("Confirm deletion", "تأكيد الحذف")}</h2>
            </div>
            <p className="catalog-delete-message">
              {item
                ? t(
                    "Are you sure you want to delete this item?",
                    "هل أنت متأكد من حذف هذا الصنف؟",
                  )
                : t(
                    "Remove this category from this home? Its items and request history will be kept.",
                    "هل تريد إزالة هذا القسم من البيت؟ ستظل أصنافه وسجل طلباته محفوظة.",
                  )}
            </p>
            <div className="catalog-delete-summary">
              <strong>
                <bdi>{action.name}</bdi>
              </strong>
            </div>
          </>
        ) : <>
          <h2 id={id}>
            {category
              ? t("Edit category", "تعديل القسم")
              : action.id
                ? t("Edit item", "تعديل الصنف")
                : t("New item", "صنف جديد")}
          </h2>
          <label className="family-field">{category ? t("Name in this home", "الاسم في هذا البيت") : t("Name", "الاسم")}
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
          <button type="submit" disabled={busy} className={action.remove ? "family-danger" : "family-primary"}>
            {action.remove && <Trash2 size={16} aria-hidden="true" />}
            {action.remove
              ? item
                ? t("Delete", "حذف")
                : t("Remove", "إزالة")
              : t("Save", "حفظ")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
