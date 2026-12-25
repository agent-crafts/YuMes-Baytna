import { useState } from "react";
import { ResponsiveTable, type TableColumn } from "../../../components/ResponsiveTable";
import { PAGE_SIZES } from "../../../../shared/pagination";
import { units } from "../request-copy";
import { Panel } from "../../../components/ui";
import "../../families/family.css";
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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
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
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const columns: TableColumn<FamilyRequest>[] = [
    { key: "identity", header: t("Item / ID", "الصنف / رقم الطلب"), mobileHeaderFull: true, cell: item => <div className="family-member-identity"><span><strong><bdi>{item.title}</bdi></strong><small className="request-id" title={item.id}>{item.id}</small></span></div> },
    { key: "quantity", header: t("Quantity", "الكمية"), cell: item => <>{item.quantity} {units.find(u => u[0] === item.unit)?.[locale === "ar" ? 2 : 1] ?? item.unit}</> },
    { key: "status", header: t("Status", "الحالة"), cell: item => <span className={"family-role entity-request-status " + item.status}>{statuses.find(s => s.key === item.status)?.label}</span> },
    { key: "owner", header: t("Requested by", "بواسطة"), cell: item => <bdi>{item.requestedByName}</bdi> },
    { key: "date", header: t("Created", "تاريخ الإضافة"), cell: item => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(item.createdAt * 1000) },
    { key: "actions", header: t("Actions", "الإجراءات"), cell: item => <RequestCard {...{ item, currentUserId, deleting, busy, t }}
      onAction={action => void mutate(() => requestApi[action](familyId, item.id))}
      onEdit={() => setEditing(item)}
      onDelete={() => void mutate(() => requestApi.delete(familyId, item.id), () => setDeleting(null))}
      onCancelDelete={() => setDeleting(null)} onConfirmDelete={() => setDeleting(item.id)} /> },
  ];
  return (
    <div className="family-page entity-requests-page">
      <header className="family-heading">
        <div><p className="kicker"><bdi>{familyName}</bdi></p><h1>{t("Requests management", "إدارة الطلبات")}</h1></div>
        <button className="family-primary" disabled={busy} onClick={() => setEditing(null)}><Plus size={16}/>{t("New request", "طلب جديد")}</button>
      </header>
      <RequestFilters {...{ statuses, filter, requests, locale, t }} setFilter={value => { setFilter(value); setPage(1); }} />
      <Panel><div className="request-panel">
        <div className="request-list-heading">
          <input type="search" aria-label={t("Search", "بحث")} placeholder={t("Search item or request ID", "البحث بالصنف أو رقم الطلب")} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          <select aria-label={t("Status", "الحالة")} value={filter} onChange={e => { setFilter(e.target.value as typeof filter); setPage(1); }}>
            <option value="all">{t("All statuses", "جميع الحالات")}</option>
            {statuses.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
        {error && <p className="family-error" role="alert">{error === "conflict" ? t("Request changed. Try again.", "تم تغيير الطلب. حاول مجدداً.") : t("Request operation failed.", "تعذر تنفيذ العملية.")} <button disabled={busy} onClick={() => void load()}>{t("Refresh", "تحديث")}</button></p>}
        <ResponsiveTable locale={locale} label={t("Requests", "الطلبات")} columns={columns}
          rows={visible.slice((currentPage - 1) * pageSize, currentPage * pageSize)} rowKey={item => item.id}
          columnTemplate="minmax(0, 1.4fr) minmax(0, .7fr) minmax(0, 1fr) minmax(0, .8fr) minmax(0, 1fr) minmax(0, 1.8fr)"
          mobileLayout={{ columns: "minmax(0, 1fr) minmax(0, 1fr)", areas: '"identity status" "quantity owner" "date date" "actions actions"' }}
          loading={loading} empty={t("No matching requests", "لا توجد طلبات مطابقة")}
          pagination={{ page: currentPage, pageSize, totalItems: visible.length, totalPages, sizes: PAGE_SIZES, onPageChange: setPage, onPageSizeChange: size => { setPageSize(size); setPage(1); } }}
          className="family-member-table" />
      </div></Panel>
      {editing !== undefined && <RequestForm item={editing} {...{ catalog, busy, t }} onClose={() => setEditing(undefined)} onSave={save} />}
    </div>
  );
}
