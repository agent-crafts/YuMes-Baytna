import type { FormEvent } from "react";
import { Check, Plus, X } from "lucide-react";
import { Panel } from "../../../components/ui";
export function RequestForm({ title, setTitle, editing, busy, submit, reset, t }: {
  title: string; setTitle: (value: string) => void; editing: string | null; busy: boolean;
  submit: (event: FormEvent) => void; reset: () => void; t: (en: string, ar: string) => string;
}) { return (<Panel>
        <form className="entity-request-form" onSubmit={submit}>
          <label htmlFor="entity-request-title">{editing ? t("Edit request", "تعديل الطلب") : t("New request", "طلب جديد")}</label>
          <div className="entity-request-entry">
            <input id="entity-request-title" value={title} onChange={e => setTitle(e.target.value)} maxLength={160} minLength={2} required disabled={busy} placeholder={t("What do you need?", "ماذا تحتاج؟")} />
            <button type="submit" className="family-primary" disabled={busy || title.trim().length < 2}>{editing ? <Check size={17}/> : <Plus size={17}/>} {editing ? t("Save", "حفظ") : t("Add", "إضافة")}</button>
            {editing && <button type="button" disabled={busy} onClick={reset} aria-label={t("Cancel edit", "إلغاء التعديل")}><X size={17}/></button>}
          </div>
        </form>
      </Panel>); }
