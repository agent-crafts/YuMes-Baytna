import { useEffect, useId, useRef } from "react";
import { Check, ShoppingCart, Trash2 } from "lucide-react";
import type { FamilyRequest } from "../../../../shared/contracts/requests";
import { units } from "../request-copy";
import { formatUserDisplayName } from "../../../utils/format-user-display-name";
import { localizeDigits } from "../../../utils/localized-numbers";
import type { Locale } from "../../../i18n";

export function PurchaseConfirmation({ item, locale, busy, error, t, onClose, onConfirm, action = "purchase" }: {
  item: FamilyRequest;
  locale: Locale;
  action?: "purchase" | "delete";
  busy: boolean;
  error: string | null;
  t: (en: string, ar: string) => string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const unit = units.find(([key]) => key === item.unit);
  const unitLabel = unit ? t(unit[1], unit[2]) : item.unit;
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  return (
    <dialog ref={dialog} className="family-dialog request-dialog" aria-labelledby={id} onCancel={event => {
      event.preventDefault();
      if (!busy) onClose();
    }}>
      <div className="family-dialog-form">
        <div className="family-dialog-heading purchase-confirmation-heading">
          <span className={"family-icon purchase-confirmation-icon" + (action === "delete" ? " is-delete" : "")} aria-hidden="true">
            {action === "delete" ? <Trash2 size={20} /> : <ShoppingCart size={20} />}
          </span>
          <h2 id={id}>{action === "delete" ? t("Confirm deletion", "تأكيد الحذف") : t("Confirm purchase", "تأكيد الشراء")}</h2>
        </div>
        <p className="purchase-confirmation-message">
          {action === "delete"
            ? t("This request will be deleted.", "سيتم حذف هذا الطلب.")
            : t("This request will be marked as purchased.", "سيتم تسجيل هذا الطلب كمشتَرى.")}
        </p>
        <div className="purchase-confirmation-summary">
          <div className="purchase-confirmation-copy">
            <strong><bdi>{item.title}</bdi></strong>
            <span className="purchase-confirmation-quantity">
              {localizeDigits(String(item.quantity), locale)} {unitLabel}
            </span>
            <small>{t("Requested by", "طلب بواسطة")} <bdi>{formatUserDisplayName({ name: item.requestedByName })}</bdi></small>
          </div>
        </div>
        {error && <p className="family-error" role="alert">{t("Request operation failed.", "تعذر تنفيذ العملية.")}</p>}
        <div className="family-dialog-actions">
          <button type="button" autoFocus disabled={busy} onClick={onClose}>{t("Cancel", "إلغاء")}</button>
          <button type="button" className={action === "delete" ? "family-danger" : "family-primary"} disabled={busy} onClick={onConfirm}>
            {action === "delete" ? <Trash2 size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
            {action === "delete" ? t("Delete request", "حذف الطلب") : t("Confirm purchase", "تأكيد الشراء")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
