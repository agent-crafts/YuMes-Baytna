import { Check, Pencil, Trash2 } from "lucide-react";
import type { FamilyRequest } from "../../../../shared/contracts/requests";
export function RequestCard({ item, currentUserId, deleting, busy, t, onAction, onEdit, onDelete, onCancelDelete, onConfirmDelete }: {
  item: FamilyRequest; currentUserId: string; deleting: string | null; busy: boolean;
  t: (en: string, ar: string) => string; onAction: (action: "claim" | "release" | "purchase") => void;
  onEdit: () => void; onDelete: () => void; onCancelDelete: () => void; onConfirmDelete: () => void;
}) { return (<div className="family-row-actions entity-request-actions">{deleting === item.id && <><button disabled={busy} onClick={onDelete}>{t("Confirm delete", "تأكيد الحذف")}</button><button disabled={busy} onClick={onCancelDelete}>{t("Cancel", "إلغاء")}</button></>}
              {item.status === "open" && <button type="button" disabled={busy} onClick={() => onAction("claim")}>{t("I'll get it", "هجيبه")}</button>}
              {item.status === "claimed" && item.claimedById === currentUserId && <button type="button" disabled={busy} onClick={() => onAction("release")}>{t("Release", "إلغاء الحجز")}</button>}
              {(item.status === "open" || (item.status === "claimed" && item.claimedById === currentUserId)) && <button type="button" className="family-primary" disabled={busy} onClick={() => onAction("purchase")}><Check size={16}/>{t("Bought", "اشتريته")}</button>}
              {item.status === "open" && item.requestedById === currentUserId && <><button type="button" disabled={busy} aria-label={t("Edit", "تعديل") + " " + item.title} onClick={onEdit}><Pencil size={16}/></button><button type="button" className="family-remove" disabled={busy} aria-label={t("Delete", "حذف") + " " + item.title} onClick={onConfirmDelete}><Trash2 size={16}/></button></>}
            </div>
          ); }
