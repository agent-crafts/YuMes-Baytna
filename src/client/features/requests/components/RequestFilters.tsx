import type { FamilyRequest } from "../../../../shared/contracts/requests";
type Filter = "all" | FamilyRequest["status"];
export function RequestFilters({ statuses, filter, setFilter, requests, locale, t }: {
  statuses: readonly { key: Filter; label: string }[]; filter: Filter; setFilter: (value: Filter) => void;
  requests: FamilyRequest[]; locale: string; t: (en: string, ar: string) => string;
}) { return (<div className="request-filters" aria-label={t("Filter requests", "تصفية الطلبات")}>
        {statuses.map(({key,label}) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(filter === key ? "all" : key)}>
          <span className={"request-metric-label " + key}><i aria-hidden="true"/>{label}</span><strong>{new Intl.NumberFormat(locale).format(requests.filter(r => key === "all" || r.status === key).length)}</strong>
        </button>)}
      </div>); }
