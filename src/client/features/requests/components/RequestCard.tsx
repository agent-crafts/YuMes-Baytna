import { Check, Pencil, Trash2 } from "lucide-react";
import type { FamilyRequest } from "../../../../shared/contracts/requests";
export function RequestCard({ item, statusLabel, currentUserId, deleting, busy, t, onAction, onEdit, onDelete, onCancelDelete, onConfirmDelete }: {
  item: FamilyRequest; statusLabel: string | undefined; currentUserId: string; deleting: string | null; busy: boolean;
  t: (en: string, ar: string) => string; onAction: (action: "claim" | "release" | "purchase") => void;
  onEdit: () => void; onDelete: () => void; onCancelDelete: () => void; onConfirmDelete: () => void;
}) { return (<li className="entity-request-card">
            <div className="entity-request-main">
              <div className="entity-request-title-row"><h2><bdi>{item.title}</bdi></h2><span className={"entity-request-status " + item.status}>{statusLabel}</span></div>
              <p>{t("Requested by", "صاحب الطلب")}: <strong><bdi>{item.requestedByName}</bdi></strong></p>
              {item.claimedByName && <p>{t("Claimed by", "المسؤول عن الشراء")}: <strong><bdi>{item.claimedByName}</bdi></strong></p>}
              {item.purchasedByName && <p>{t("Bought by", "اشتراه")}: <strong><bdi>{item.purchasedByName}</bdi></strong></p>}
              {deleting === item.id && <div role="alert" className="request-delete-confirm"><p>{t("Delete this request permanently?", "حذف هذا الطلب نهائياً؟")}</p><button type="button" disabled={busy} onClick={onDelete}>{t("Delete", "حذف")}</button><button type="button" disabled={busy} onClick={onCancelDelete}>{t("Cancel", "إلغاء")}</button></div>}
            </div>
            <div className="entity-request-actions">
              {item.status === "open" && <button type="button" disabled={busy} onClick={() => onAction("claim")}>{t("I'll get it", "هجيبه")}</button>}
              {item.status === "claimed" && item.claimedById === currentUserId && <button type="button" disabled={busy} onClick={() => onAction("release")}>{t("Release", "إلغاء الحجز")}</button>}
              {(item.status === "open" || (item.status === "claimed" && item.claimedById === currentUserId)) && <button type="button" className="family-primary" disabled={busy} onClick={() => onAction("purchase")}><Check size={16}/>{t("Bought", "اشتريته")}</button>}
              {item.status === "open" && item.requestedById === currentUserId && <><button type="button" disabled={busy} aria-label={t("Edit", "تعديل") + " " + item.title} onClick={onEdit}><Pencil size={16}/></button><button type="button" className="family-remove" disabled={busy} aria-label={t("Delete", "حذف") + " " + item.title} onClick={onConfirmDelete}><Trash2 size={16}/></button></>}
            </div>
          </li>); }
