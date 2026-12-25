import { useState, type FormEvent } from "react";
import { ShoppingBag } from "lucide-react";
import { Panel } from "../../../components/ui";
import type { FamilyRequest } from "../../../../shared/contracts/requests";
import { requestApi } from "../api/request-api";
import { RequestCard } from "../components/RequestCard";
import { RequestForm } from "../components/RequestForm";
import { RequestFilters } from "../components/RequestFilters";
import { useRequests } from "../hooks/useRequests";
import "../requests.css";
import type { Locale } from "../../../i18n";

export function EntityRequests({ familyId, familyName, currentUserId, locale }: {
  familyId: string; familyName: string; currentUserId: string; locale: Locale;
}) {
  const ar = locale === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const { requests, loading, busy, error, load, mutate } = useRequests(familyId);
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | FamilyRequest["status"]>("all");
  const [search, setSearch] = useState("");
  const statuses = [
    { key: "all", label: t("All requests", "كل الطلبات") },
    { key: "open", label: t("Open", "مفتوحة") },
    { key: "claimed", label: t("In progress", "قيد التنفيذ") },
    { key: "purchased", label: t("Bought", "تم الشراء") },
  ] as const;
  function reset() { setTitle(""); setEditing(null); }
  function submit(event: FormEvent) {
    event.preventDefault();
    const value = title.trim();
    if (value.length < 2) return;
    void mutate(() => editing ? requestApi.edit(familyId, editing, value) : requestApi.create(familyId, value), reset);
  }
  const visible = requests.filter(item => (filter === "all" || item.status === filter) &&
    (item.title + " " + item.requestedByName).toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale)));
  return (
    <div className="entity-requests-page">
      <header className="entity-requests-heading">
        <div><p className="kicker"><bdi>{familyName}</bdi></p><h1>{t("Requests", "الطلبات")}</h1></div>
      </header>
      <RequestFilters {...{ statuses, filter, setFilter, requests, locale, t }} />
      <RequestForm {...{ title, setTitle, editing, busy, submit, reset, t }} />
      <div className="request-list-heading"><h2>{t("Request list", "قائمة الطلبات")}</h2><input type="search" aria-label={t("Search requests", "بحث الطلبات")} placeholder={t("Search requests", "بحث الطلبات")} value={search} onChange={e => setSearch(e.target.value)}/></div>
      {error && <p className="entity-request-error" role="alert">{error === "conflict" ? t("Request changed. Refresh and try again.", "تم تغيير الطلب. حدّث القائمة وحاول مجدداً.") : error === "load" ? t("Could not load requests.", "تعذر تحميل الطلبات.") : t("Could not save.", "تعذر حفظ التغيير.")} <button type="button" disabled={busy} onClick={() => void load()}>{t("Refresh", "تحديث")}</button></p>}
      {loading ? <Panel><p role="status">{t("Loading…", "جاري التحميل…")}</p></Panel> : visible.length === 0 ? <Panel><div className="entity-request-empty"><ShoppingBag size={24}/><p>{t("No matching requests", "لا توجد طلبات مطابقة")}</p></div></Panel> :
        <ul className="entity-request-list">
          {visible.map(item => <RequestCard key={item.id} {...{ item, currentUserId, deleting, busy, t }}
            statusLabel={statuses.find(s => s.key === item.status)?.label}
            onAction={action => void mutate(() => requestApi[action](familyId, item.id))}
            onEdit={() => { setEditing(item.id); setTitle(item.title); document.getElementById("entity-request-title")?.focus(); }}
            onDelete={() => void mutate(() => requestApi.delete(familyId,item.id), () => { setDeleting(null); if (editing === item.id) reset(); })}
            onCancelDelete={() => setDeleting(null)} onConfirmDelete={() => setDeleting(item.id)} />)}
        </ul>}
    </div>
  );
}
