import { useEffect, useState, type FormEvent } from "react";
import { familyApi, type FamilyRequest } from "../../families/family-api";
import type { Locale } from "../../i18n";

export function EntityRequests({ familyId, locale }: { familyId: string; locale: Locale }) {
  const ar = locale === "ar";
  const [requests, setRequests] = useState<FamilyRequest[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  async function load() { try { setRequests((await familyApi.requests(familyId)).requests); } catch { setError(ar ? "تعذر تحميل الطلبات." : "Couldn't load requests."); } }
  useEffect(() => { void load(); }, [familyId]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim().length < 2) return;
    try { await familyApi.createRequest(familyId, title.trim()); setTitle(""); setError(""); await load(); }
    catch { setError(ar ? "تعذر إضافة الطلب." : "Couldn't add the request."); }
  }
  async function claim(id: string) { await familyApi.claimRequest(familyId, id); await load(); }
  async function purchased(id: string) { await familyApi.purchaseRequest(familyId, id); await load(); }
  return <section className="entity-requests">
    <h2>{ar ? "الطلبات" : "Requests"}</h2>
    <form onSubmit={submit}><input value={title} onChange={event => setTitle(event.target.value)} maxLength={160} minLength={2} required placeholder={ar ? "اكتب طلباً" : "Add a request"} /><button type="submit" disabled={title.trim().length < 2}>{ar ? "إضافة" : "Add"}</button></form>
    {error && <p role="alert">{error}</p>}
    <ul>{requests.map(item => <li key={item.id}><strong>{item.title}</strong><small>{ar ? "طلبه" : "Requested by"}: {item.requestedByName}</small>{item.status === "open" ? <button onClick={() => void claim(item.id)}>{ar ? "هجيبه" : "I’ll get it"}</button> : item.status === "claimed" ? <><small>{ar ? "هيجيبه" : "Getting it"}: {item.claimedByName}</small><button onClick={() => void purchased(item.id)}>{ar ? "اشتريته" : "Bought"}</button></> : <small>{ar ? "اشتريته" : "Bought"}{item.claimedByName ? " · " + item.claimedByName : ""}</small>}</li>)}</ul>
  </section>;
}
