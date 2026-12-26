import { useEffect, useRef, useState } from "react";
import type { Locale } from "../../../i18n";
import type { RequestInput } from "../../../../shared/contracts/requests";
import { requestApi } from "../api/request-api";
import { RequestForm } from "./RequestForm";
import "../../families/family.css";
import "../requests.css";

export function QuickRequestDialog({ familyId, locale, onClose, onSaved }: {
  familyId: string;
  locale: Locale;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = (en: string, ar: string) => locale === "ar" ? ar : en;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, [familyId]);
  async function save(input: RequestInput) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await requestApi.create(familyId, input);
      if (active.current) onSaved();
    } catch {
      if (active.current) setError(t("Unable to save request.", "تعذر حفظ الطلب."));
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  }
  return <RequestForm item={null} familyId={familyId} locale={locale} busy={busy} error={error} t={t} onClose={onClose} onSave={input => void save(input)} />;
}
