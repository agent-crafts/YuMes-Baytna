import { useEffect, useState, type FormEvent } from "react";
import { Check, Plus, ShoppingBag, Pencil, Trash2, X } from "lucide-react";
import { Panel } from "../../components/ui";
import { familyApi, type FamilyRequest } from "../../families/family-api";
import type { Locale } from "../../i18n";

export function EntityRequests({ familyId, familyName, currentUserId, locale }: {
  familyId: string; familyName: string; currentUserId: string; locale: Locale;
}) {
  const ar = locale === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const [requests, setRequests] = useState<FamilyRequest[]>([]);
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | FamilyRequest["status"]>("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const statuses = [
    { key: "all", label: t("All requests", "كل الطلبات") },
    { key: "open", label: t("Open", "مفتوحة") },
    { key: "claimed", label: t("In progress", "قيد التنفيذ") },
    { key: "purchased", label: t("Bought", "تم الشراء") },
  ] as const;
  async function load() {
    try {
      setRequests((await familyApi.requests(familyId)).requests);
      setError("");
    } catch { setError(t("Couldn't load requests.", "تعذر تحميل الطلبات.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [familyId]);
  async function mutate(action: () => Promise<unknown>, done?: () => void) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await action(); done?.(); await load(); }
    catch { setError(t("Couldn't save the change. Please retry.", "تعذر حفظ التغيير. حاول مرة أخرى.")); }
    finally { setBusy(false); }
  }
  function reset() { setTitle(""); setEditing(null); }
  function submit(event: FormEvent) {
    event.preventDefault();
    const value = title.trim();
    if (value.length < 2) return;
    void mutate(() => editing ? familyApi.updateRequest(familyId, editing, value) : familyApi.createRequest(familyId, value), reset);
  }
  const visible = requests.filter(item => (filter === "all" || item.status === filter) &&
    (item.title + " " + item.requestedByName).toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale)));
  return (
    <div className="entity-requests-page">
      <header className="entity-requests-heading">
        <div><p className="kicker"><bdi>{familyName}</bdi></p><h1>{t("Requests", "الطلبات")}</h1></div>
      </header>
      <div className="request-filters" aria-label={t("Filter requests", "تصفية الطلبات")}>
        {statuses.map(({key,label}) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
          <span>{label}</span><strong>{new Intl.NumberFormat(locale).format(requests.filter(r => key === "all" || r.status === key).length)}</strong>
        </button>)}
      </div>
      <Panel>
        <form className="entity-request-form" onSubmit={submit}>
          <label htmlFor="entity-request-title">{editing ? t("Edit request", "تعديل الطلب") : t("New request", "طلب جديد")}</label>
          <div className="entity-request-entry">
            <input id="entity-request-title" value={title} onChange={e => setTitle(e.target.value)} maxLength={160} minLength={2} required disabled={busy} placeholder={t("What do you need?", "ماذا تحتاج؟")} />
            <button type="submit" className="family-primary" disabled={busy || title.trim().length < 2}>{editing ? <Check size={17}/> : <Plus size={17}/>} {editing ? t("Save", "حفظ") : t("Add", "إضافة")}</button>
            {editing && <button type="button" disabled={busy} onClick={reset} aria-label={t("Cancel edit", "إلغاء التعديل")}><X size={17}/></button>}
          </div>
        </form>
      </Panel>
      <div className="request-list-heading"><h2>{t("Request list", "قائمة الطلبات")}</h2><input type="search" aria-label={t("Search requests", "بحث الطلبات")} placeholder={t("Search requests", "بحث الطلبات")} value={search} onChange={e => setSearch(e.target.value)}/></div>
      {error && <p className="entity-request-error" role="alert">{error} <button type="button" disabled={busy} onClick={() => void load()}>{t("Refresh", "تحديث")}</button></p>}
      {loading ? <Panel><p role="status">{t("Loading…", "جاري التحميل…")}</p></Panel> : visible.length === 0 ? <Panel><div className="entity-request-empty"><ShoppingBag size={24}/><p>{t("No matching requests", "لا توجد طلبات مطابقة")}</p></div></Panel> :
        <ul className="entity-request-list">
          {visible.map(item => <li key={item.id} className="entity-request-card">
            <div className="entity-request-main">
              <div className="entity-request-title-row"><h2><bdi>{item.title}</bdi></h2><span className={"entity-request-status " + item.status}>{statuses.find(s => s.key === item.status)?.label}</span></div>
              <p>{t("Requested by", "صاحب الطلب")}: <strong><bdi>{item.requestedByName}</bdi></strong></p>
              {item.claimedByName && <p>{item.status === "purchased" ? t("Bought by", "اشتراه") : t("Getting it", "المسؤول عن الشراء")}: <strong><bdi>{item.claimedByName}</bdi></strong></p>}
              {deleting === item.id && <div role="alert" className="request-delete-confirm"><p>{t("Delete this request permanently?", "حذف هذا الطلب نهائياً؟")}</p><button type="button" disabled={busy} onClick={() => void mutate(() => familyApi.deleteRequest(familyId,item.id), () => {setDeleting(null); if(editing === item.id) reset();})}>{t("Delete", "حذف")}</button><button type="button" disabled={busy} onClick={() => setDeleting(null)}>{t("Cancel", "إلغاء")}</button></div>}
            </div>
            <div className="entity-request-actions">
              {item.status === "open" && <button type="button" disabled={busy} onClick={() => void mutate(() => familyApi.claimRequest(familyId,item.id))}>{t("I'll get it", "هجيبه")}</button>}
              {item.status !== "purchased" && <button type="button" className="family-primary" disabled={busy} onClick={() => void mutate(() => familyApi.purchaseRequest(familyId,item.id))}><Check size={16}/>{t("Bought", "اشتريته")}</button>}
              {item.requestedById === currentUserId && <><button type="button" disabled={busy} aria-label={t("Edit", "تعديل") + " " + item.title} onClick={() => {setEditing(item.id); setTitle(item.title); document.getElementById("entity-request-title")?.focus();}}><Pencil size={16}/></button><button type="button" className="family-remove" disabled={busy} aria-label={t("Delete", "حذف") + " " + item.title} onClick={() => setDeleting(item.id)}><Trash2 size={16}/></button></>}
            </div>
          </li>)}
        </ul>}
    </div>
  );
}
