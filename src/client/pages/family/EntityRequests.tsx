import { useEffect, useState, type FormEvent } from "react";
import { Check, Plus, ShoppingBag } from "lucide-react";
import { Panel } from "../../components/ui";
import { familyApi, type FamilyRequest } from "../../families/family-api";
import type { Locale } from "../../i18n";

export function EntityRequests({
  familyId,
  locale,
}: {
  familyId: string;
  locale: Locale;
}) {
  const ar = locale === "ar";
  const [requests, setRequests] = useState<FamilyRequest[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      setRequests((await familyApi.requests(familyId)).requests);
      setError("");
    } catch {
      setError(ar ? "تعذر تحميل الطلبات." : "Couldn't load requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    void load();
  }, [familyId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = title.trim();
    if (value.length < 2 || saving) return;

    setSaving(true);
    try {
      await familyApi.createRequest(familyId, value);
      setTitle("");
      await load();
    } catch {
      setError(ar ? "تعذر إضافة الطلب." : "Couldn't add the request.");
    } finally {
      setSaving(false);
    }
  }

  async function updateRequest(action: () => Promise<unknown>) {
    try {
      await action();
      await load();
    } catch {
      setError(ar ? "تعذر تحديث الطلب." : "Couldn't update the request.");
    }
  }

  return (
    <div className="entity-requests-page">
      <header className="entity-requests-heading">
        <div>
          <p className="kicker">{ar ? "الكيان الحالي" : "Current entity"}</p>
          <h1>{ar ? "الطلبات" : "Requests"}</h1>
        </div>
        <span className="entity-requests-count">
          {new Intl.NumberFormat(locale).format(requests.length)}
        </span>
      </header>

      <Panel>
        <form className="entity-request-form" onSubmit={submit}>
          <label htmlFor="entity-request-title">
            {ar ? "إيه اللي محتاجينه؟" : "What do you need?"}
          </label>
          <div className="entity-request-entry">
            <input
              id="entity-request-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
              minLength={2}
              required
              placeholder={ar ? "مثال: لبن" : "e.g. Milk"}
              disabled={saving}
            />
            <button
              type="submit"
              className="family-primary"
              disabled={saving || title.trim().length < 2}
            >
              <Plus size={17} aria-hidden="true" />
              {ar ? "إضافة طلب" : "Add request"}
            </button>
          </div>
        </form>
      </Panel>

      {error && <p className="entity-request-error" role="alert">{error}</p>}

      {loading ? (
        <Panel><p role="status">{ar ? "جاري تحميل الطلبات…" : "Loading requests…"}</p></Panel>
      ) : requests.length === 0 ? (
        <Panel>
          <div className="entity-request-empty">
            <ShoppingBag size={24} aria-hidden="true" />
            <p>{ar ? "مفيش طلبات لسه." : "No requests yet."}</p>
          </div>
        </Panel>
      ) : (
        <ul className="entity-request-list">
          {requests.map((item) => (
            <li key={item.id} className="entity-request-card">
              <div className="entity-request-main">
                <div className="entity-request-title-row">
                  <h2>{item.title}</h2>
                  <span className={"entity-request-status " + item.status}>
                    {item.status === "purchased"
                      ? ar ? "اتشرى" : "Bought"
                      : item.status === "claimed"
                        ? ar ? "حد هيجيبه" : "Someone’s getting it"
                        : ar ? "مفتوح" : "Open"}
                  </span>
                </div>
                <p>
                  {ar ? "طلبه" : "Requested by"} <strong>{item.requestedByName}</strong>
                </p>
                {item.status === "claimed" && item.claimedByName && (
                  <p>
                    {ar ? "هيجيبه" : "Getting it"} <strong>{item.claimedByName}</strong>
                  </p>
                )}
                {item.status === "purchased" && item.claimedByName && (
                  <p>
                    {ar ? "اشتراه" : "Bought by"} <strong>{item.claimedByName}</strong>
                  </p>
                )}
              </div>
              {item.status !== "purchased" && (
                <div className="entity-request-actions">
                  {item.status === "open" && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateRequest(() => familyApi.claimRequest(familyId, item.id))
                      }
                    >
                      {ar ? "هجيبه" : "I’ll get it"}
                    </button>
                  )}
                  <button
                    type="button"
                    className={item.status === "claimed" ? "family-primary" : ""}
                    onClick={() =>
                      void updateRequest(() => familyApi.purchaseRequest(familyId, item.id))
                    }
                  >
                    <Check size={16} aria-hidden="true" />
                    {ar ? "اشتريته" : "Bought"}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
