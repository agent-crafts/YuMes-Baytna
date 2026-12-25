import { useState } from "react";
import { Plus } from "lucide-react";
import type { FamilyRequest, RequestInput } from "../../../../shared/contracts/requests";
import { requestApi } from "../api/request-api";
import { RequestForm } from "../components/RequestForm";
import { RequestCard } from "../components/RequestCard";
import { RequestFilters } from "../components/RequestFilters";
import { useRequests } from "../hooks/useRequests";
import type { Locale } from "../../../i18n";
import "../requests.css";

export function EntityRequests({ familyId, familyName, currentUserId, locale }: {
  familyId: string; familyName: string; currentUserId: string; locale: Locale;
}) {
  const t = (en: string, ar: string) => locale === "ar" ? ar : en;
  const { requests, catalog, loading, busy, error, load, mutate } = useRequests(familyId);
  const [editing, setEditing] = useState<FamilyRequest | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | FamilyRequest["status"]>("all");
  const [search, setSearch] = useState("");
  const statuses = [
    { key: "open", label: t("New", "جديد") },
    { key: "claimed", label: t("Not purchased", "لم يتم الشراء") },
    { key: "purchased", label: t("Purchased", "تم الشراء") },
  ] as const;
  function save(input: RequestInput) {
    void mutate(() => editing ? requestApi.edit(familyId, editing.id, input) : requestApi.create(familyId, input), () => setEditing(undefined));
  }
  const visible = requests.filter(r => (filter === "all" || r.status === filter) &&
    (r.title + " " + r.id).toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale)));
  return (
    <div className="entity-requests-page">
      <header className="entity-requests-heading">
        <div><p className="kicker"><bdi>{familyName}</bdi></p><h1>{t("Requests management", "إدارة الطلبات")}</h1></div>
        <button className="family-primary" disabled={busy} onClick={() => setEditing(null)}><Plus size={16}/>{t("New request", "طلب جديد")}</button>
      </header>
      <RequestFilters {...{ statuses, filter, setFilter, requests, locale, t }} />
      <section className="request-panel">
        <div className="request-list-heading">
          <input type="search" aria-label={t("Search", "بحث")} placeholder={t("Search item or request ID", "البحث بالصنف أو رقم الطلب")} value={search} onChange={e => setSearch(e.target.value)} />
          <select aria-label={t("Status", "الحالة")} value={filter} onChange={e => setFilter(e.target.value as typeof filter)}>
            <option value="all">{t("All statuses", "جميع الحالات")}</option>
            {statuses.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
        {error && <p role="alert">{error === "conflict" ? t("Request changed. Try again.", "تم تغيير الطلب. حاول مجدداً.") : t("Request operation failed.", "تعذر تنفيذ العملية.")} <button disabled={busy} onClick={() => void load()}>{t("Refresh", "تحديث")}</button></p>}
        <div className="request-table-scroll">
          <table className="request-table">
            <thead><tr>{[[ "Item / ID", "الصنف / رقم الطلب"], ["Quantity", "الكمية"], ["Status", "الحالة"], ["Requested by", "بواسطة"], ["Created", "تاريخ الإضافة"], ["Actions", "الإجراءات"]].map(([en, ar]) => <th key={en} scope="col">{t(en, ar)}</th>)}</tr></thead>
            <tbody>
              {loading || !visible.length ? <tr><td colSpan={6}>{loading ? t("Loading…", "جاري التحميل…") : t("No matching requests", "لا توجد طلبات مطابقة")}</td></tr> :
                visible.map(item => <RequestCard key={item.id} {...{ item, currentUserId, deleting, busy, t, locale }}
                  statusLabel={statuses.find(s => s.key === item.status)?.label}
                  onAction={action => void mutate(() => requestApi[action](familyId, item.id))}
                  onEdit={() => setEditing(item)}
                  onDelete={() => void mutate(() => requestApi.delete(familyId, item.id), () => setDeleting(null))}
                  onCancelDelete={() => setDeleting(null)} onConfirmDelete={() => setDeleting(item.id)} />)}
            </tbody>
          </table>
        </div>
        <footer className="request-table-footer">{t("Showing", "عرض")} {visible.length} / {requests.length}</footer>
      </section>
      {editing !== undefined && <RequestForm item={editing} {...{ catalog, busy, t }} onClose={() => setEditing(undefined)} onSave={save} />}
    </div>
  );
}
