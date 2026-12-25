import { units } from "../request-copy";
import { Check, Pencil, Trash2 } from "lucide-react";
import type { FamilyRequest } from "../../../../shared/contracts/requests";
export function RequestCard({ item, locale, statusLabel, currentUserId, deleting, busy, t, onAction, onEdit, onDelete, onCancelDelete, onConfirmDelete }: {
  item: FamilyRequest; locale: string; statusLabel: string | undefined; currentUserId: string; deleting: string | null; busy: boolean;
  t: (en: string, ar: string) => string; onAction: (action: "claim" | "release" | "purchase") => void;
  onEdit: () => void; onDelete: () => void; onCancelDelete: () => void; onConfirmDelete: () => void;
}) { return (<tr>
            <td>
              <strong><bdi>{item.title}</bdi></strong><small className="request-id">{item.id}</small>
              
              {item.claimedByName && <p>{t("Claimed by", "المسؤول عن الشراء")}: <strong><bdi>{item.claimedByName}</bdi></strong></p>}
              {item.purchasedByName && <p>{t("Bought by", "اشتراه")}: <strong><bdi>{item.purchasedByName}</bdi></strong></p>}
              {deleting === item.id && <div role="alert" className="request-delete-confirm"><p>{t("Delete this request permanently?", "حذف هذا الطلب نهائياً؟")}</p><button type="button" disabled={busy} onClick={onDelete}>{t("Delete", "حذف")}</button><button type="button" disabled={busy} onClick={onCancelDelete}>{t("Cancel", "إلغاء")}</button></div>}
            </td><td>{item.quantity} {units.find(u => u[0] === item.unit)?.[locale === "ar" ? 2 : 1] ?? item.unit}</td><td><span className={"entity-request-status " + item.status}>{statusLabel}</span></td><td>{item.requestedByName}</td><td>{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(item.createdAt * 1000)}</td><td><div className="entity-request-actions">
              {item.status === "open" && <button type="button" disabled={busy} onClick={() => onAction("claim")}>{t("I'll get it", "هجيبه")}</button>}
              {item.status === "claimed" && item.claimedById === currentUserId && <button type="button" disabled={busy} onClick={() => onAction("release")}>{t("Release", "إلغاء الحجز")}</button>}
              {(item.status === "open" || (item.status === "claimed" && item.claimedById === currentUserId)) && <button type="button" className="family-primary" disabled={busy} onClick={() => onAction("purchase")}><Check size={16}/>{t("Bought", "اشتريته")}</button>}
              {item.status === "open" && item.requestedById === currentUserId && <><button type="button" disabled={busy} aria-label={t("Edit", "تعديل") + " " + item.title} onClick={onEdit}><Pencil size={16}/></button><button type="button" className="family-remove" disabled={busy} aria-label={t("Delete", "حذف") + " " + item.title} onClick={onConfirmDelete}><Trash2 size={16}/></button></>}
            </div>
          </td></tr>); }
