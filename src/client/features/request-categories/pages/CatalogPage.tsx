import { useEffect, useState, useRef } from "react";
import { Check, Tags, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { Panel } from "../../../components/ui";
import { LoadingIndicator } from "../../../components/LoadingIndicator";
import { ResponsiveTable, type TableColumn } from "../../../components/ResponsiveTable";
import { PAGE_SIZES } from "../../../../shared/pagination";
import type { RequestCategory } from "../../../../shared/contracts/request-categories";
import type { RequestItem } from "../../../../shared/contracts/request-items";
import type { Locale } from "../../../i18n";
import { units } from "../../requests/request-copy";
import { catalogApi } from "../api/catalog-api";
import { CatalogDialog, type CatalogAction } from "../components/CatalogDialog";
import "../../families/family.css";

export function CatalogPage({ familyId, responsible, locale }: { familyId: string; responsible: boolean; locale: Locale }) {
  const t = (en: string, ar: string) => locale === "ar" ? ar : en;
  const [categories, setCategories] = useState<RequestCategory[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [items, setItems] = useState<RequestItem[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [itemLoading, setItemLoading] = useState(true);
  const [categoryFailed, setCategoryFailed] = useState(false);
  const [itemFailed, setItemFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState<CatalogAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const lock = useRef(false);
  const selected = categories.find(category => category.id === selectedId) ?? categories[0];
  const categoryId = selected?.id;
  useEffect(() => {
    const controller = new AbortController();
    setCategoryLoading(true);
    setCategoryFailed(false);
    void catalogApi.categories(familyId, controller.signal).then(result => {
      if (!controller.signal.aborted) setCategories(result.categories);
    }).catch(() => { if (!controller.signal.aborted) setCategoryFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setCategoryLoading(false); });
    return () => controller.abort();
  }, [familyId, revision]);
  useEffect(() => {
    const controller = new AbortController();
    setItems([]);
    setItemFailed(false);
    setItemLoading(!!categoryId);
    if (categoryId) void catalogApi.items(familyId, categoryId, controller.signal).then(result => {
      if (!controller.signal.aborted) setItems(result.items);
    }).catch(() => { if (!controller.signal.aborted) setItemFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setItemLoading(false); });
    return () => controller.abort();
  }, [familyId, categoryId, revision]);
  function open(next: CatalogAction) { setError(false); setAction(next); }
  async function save(name: string, unit: string) {
    if (!action || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(false);
    try {
      if (action.remove && action.id) await catalogApi.remove(familyId, action.resource, action.id);
      else await catalogApi.save(familyId, action.resource, action.id, action.resource === "request-categories" ? { name } : { title: name, defaultUnit: unit, categoryId });
      setAction(null);
      setRevision(value => value + 1);
    } catch { setError(true); }
    finally { lock.current = false; setBusy(false); }
  }
  const visible = items.filter(item => item.categoryId === categoryId && item.title.toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale)));
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const columns: TableColumn<RequestItem>[] = [
    { key: "identity", header: t("Item", "الصنف"), mobileHeaderFull: true, cell: item => <div className="family-member-identity"><span><strong><bdi>{item.title}</bdi></strong></span></div> },
    { key: "unit", header: t("Unit", "الوحدة"), cell: item => <span className="family-role">{units.find(unit => unit[0] === item.defaultUnit)?.[locale === "ar" ? 2 : 1] ?? item.defaultUnit}</span> },
  ];
  if (responsible) columns.push({ key: "actions", header: t("Actions", "الإجراءات"), cell: item => <div className="family-row-actions">
    <button type="button" disabled={busy || itemLoading} title={t("Edit", "تعديل")} aria-label={t("Edit", "تعديل") + " — " + item.title} onClick={() => open({ resource: "request-items", id: item.id, name: item.title, unit: item.defaultUnit })}><Pencil size={16} aria-hidden="true" /></button>
    <button type="button" disabled={busy || itemLoading} className="family-remove" title={t("Delete", "حذف")} aria-label={t("Delete", "حذف") + " — " + item.title} onClick={() => open({ resource: "request-items", id: item.id, name: item.title, remove: true })}><Trash2 size={16} aria-hidden="true" /></button>
  </div> });
  return <div className="family-page">
    <header className="family-heading"><h1>{t("Categories and items", "التصنيفات والأصناف")}</h1>
      {responsible && <button type="button" className="family-primary" disabled={categoryLoading || busy} onClick={() => open({ resource: "request-categories", name: "" })}><Plus size={18} aria-hidden="true" />{t("New category", "تصنيف جديد")}</button>}
    </header>
    {categoryLoading ? <Panel><div className="family-loading"><LoadingIndicator locale={locale} /></div></Panel> : categoryFailed ? <Panel><div className="family-feedback" role="alert"><p>{t("Unable to load categories", "تعذر تحميل التصنيفات")}</p><button onClick={() => setRevision(value => value + 1)}>{t("Retry", "إعادة المحاولة")}</button></div></Panel> : !selected ? <Panel><div className="family-empty"><Tags size={25} /><h2>{t("No categories", "لا توجد تصنيفات")}</h2></div></Panel> :
      <div className="family-layout">
        <Panel><ul className="family-list" aria-label={t("Categories", "التصنيفات")}>{categories.map(category => <li key={category.id}><button type="button" className={"family-choice" + (category.id === categoryId ? " is-selected" : "")} aria-pressed={category.id === categoryId} onClick={() => { setSelectedId(category.id); setSearch(""); setPage(1); }}>
          <span className="family-icon"><Tags size={21} aria-hidden="true" /></span><span className="family-choice-name"><strong><bdi>{category.name}</bdi></strong></span>{category.id === categoryId && <Check size={18} className="family-selected-check" aria-hidden="true" />}
        </button></li>)}</ul></Panel>
        <section className="family-detail">
          <Panel><div className="family-detail-heading"><span className="family-icon"><Package size={24} aria-hidden="true" /></span><div className="family-detail-title"><small>{t("Selected category", "التصنيف الحالي")}</small><h2><bdi>{selected.name}</bdi></h2></div>
            {responsible && <div className="family-detail-actions"><button type="button" aria-label={t("Edit category", "تعديل التصنيف")} disabled={busy} onClick={() => open({ resource: "request-categories", id: selected.id, name: selected.name })}><Pencil size={16} /></button><button type="button" className="family-remove" aria-label={t("Delete category", "حذف التصنيف")} disabled={busy || itemLoading || items.length > 0} onClick={() => open({ resource: "request-categories", id: selected.id, name: selected.name, remove: true })}><Trash2 size={16} /></button></div>}
          </div></Panel>
          <div className="family-members-heading"><h2>{t("Items", "الأصناف")} ({new Intl.NumberFormat(locale).format(items.length)})</h2>{responsible && <button type="button" className="family-primary" disabled={busy} onClick={() => open({ resource: "request-items", name: "" })}><Plus size={17} />{t("New item", "صنف جديد")}</button>}</div>
          <label className="family-field"><input type="search" aria-label={t("Search items", "بحث الأصناف")} placeholder={t("Search items", "بحث الأصناف")} value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} /></label>
          {itemFailed ? <Panel><div className="family-feedback" role="alert"><p>{t("Unable to load items", "تعذر تحميل الأصناف")}</p><button onClick={() => setRevision(value => value + 1)}>{t("Retry", "إعادة المحاولة")}</button></div></Panel> : <ResponsiveTable locale={locale} label={t("Items", "الأصناف")} columns={columns} rows={visible.slice((currentPage - 1) * pageSize, currentPage * pageSize)} rowKey={item => item.id} columnTemplate={responsible ? "minmax(0, 1fr) auto auto" : "minmax(0, 1fr) auto"} mobileLayout={{ columns: "minmax(0, 1fr) auto", areas: responsible ? '"identity identity" "unit actions"' : '"identity unit"' }} loading={itemLoading} empty={t("No items", "لا توجد أصناف")} className="family-member-table" pagination={{ page: currentPage, pageSize, totalItems: visible.length, totalPages, sizes: PAGE_SIZES, onPageChange: setPage, onPageSizeChange: size => { setPageSize(size); setPage(1); } }} />}
        </section>
      </div>}
    {action && <CatalogDialog action={action} locale={locale} busy={busy} error={error} onClose={() => setAction(null)} onSave={(name, unit) => void save(name, unit)} />}
  </div>;
}
