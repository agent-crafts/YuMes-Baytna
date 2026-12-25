import { useEffect, useId, useRef } from "react";
import type { FamilyRequest } from "../../../../shared/contracts/requests";

export function PurchaseConfirmation({ item, busy, error, t, onClose, onConfirm, action = "purchase" }: {
  item: FamilyRequest;
  action?: "purchase" | "delete";
  busy: boolean;
  error: string | null;
  t: (en: string, ar: string) => string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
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
        <h2 id={id}>{action === "delete" ? t("Confirm deletion", "تأكيد الحذف") : t("Confirm purchase", "تأكيد الشراء")}</h2>
        <p>{action === "delete" ? t("Are you sure you want to delete", "هل أنت متأكد من حذف") : t("Confirm that you purchased", "هل تؤكد شراء")} <strong><bdi>{item.title}</bdi></strong>?</p>
        {error && <p className="family-error" role="alert">{t("Request operation failed.", "تعذر تنفيذ العملية.")}</p>}
        <div className="family-dialog-actions">
          <button type="button" autoFocus disabled={busy} onClick={onClose}>{t("Cancel", "إلغاء")}</button>
          <button type="button" className={action === "delete" ? "family-remove" : "family-primary"} disabled={busy} onClick={onConfirm}>{t("Confirm purchase", "تأكيد الشراء")}</button>
        </div>
      </div>
    </dialog>
  );
}
