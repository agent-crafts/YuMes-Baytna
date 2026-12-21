import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { House, Pencil, UserPlus, UserMinus, Shield } from "lucide-react";
import type { Locale } from "../../i18n";
import {
  familyApi,
  FamilyApiError,
  type Family,
  type FamilyMember,
  type FamilyRole,
} from "../../families/family-api";
import { familyCopy } from "./family-copy";

export type FamilyAction =
  | { kind: "create" }
  | { kind: "rename" | "add"; family: Family }
  | { kind: "role" | "remove"; family: Family; member: FamilyMember };

export function FamilyDialog({
  action,
  locale,
  onClose,
  onSaved,
}: {
  action: FamilyAction;
  locale: Locale;
  onClose: () => void;
  onSaved: (preferredId?: string) => void;
}) {
  const t = familyCopy[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const id = useId();
  const [name, setName] = useState(
    action.kind === "rename" ? action.family.name : "",
  );
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<FamilyRole>(
    action.kind === "role" ? action.member.role : "member",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => {
      if (node?.open) node.close();
    };
  }, []);

  const titles = {
    create: t.create,
    rename: t.rename,
    add: t.add,
    role: t.editRole,
    remove: t.remove,
  };
  const icons = {
    create: House,
    rename: Pencil,
    add: UserPlus,
    role: Shield,
    remove: UserMinus,
  };
  const Icon = icons[action.kind];
  const nameForm = action.kind === "rename" || action.kind === "create";
  const roleForm = action.kind === "add" || action.kind === "role";
  const valid = nameForm
    ? name.trim().length >= 2 &&
      name.trim().length <= 80 &&
      (action.kind !== "rename" || name.trim() !== action.family.name)
    : action.kind === "add"
      ? email.trim().length > 0
      : action.kind === "role"
        ? role !== action.member.role
        : true;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !valid) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      let preferredId: string | undefined;
      switch (action.kind) {
        case "create":
          preferredId = (await familyApi.create(name.trim())).family.id;
          break;
        case "rename":
          await familyApi.rename(action.family.id, name.trim());
          break;
        case "add":
          await familyApi.addMember(action.family.id, email.trim(), role);
          break;
        case "role":
          await familyApi.changeRole(
            action.family.id,
            action.member.userId,
            role,
          );
          break;
        case "remove":
          await familyApi.removeMember(action.family.id, action.member.userId);
          break;
      }
      onSaved(preferredId);
    } catch (failure) {
      const status = failure instanceof FamilyApiError ? failure.status : 0;
      setError(
        status === 403
          ? t.denied
          : status === 409
            ? action.kind === "add"
              ? t.addFailed
              : t.conflict
            : t.actionFailed,
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="family-dialog"
      aria-labelledby={id + "-title"}
      onCancel={(event) => {
        event.preventDefault();
        if (!lock.current) onClose();
      }}
    >
      <form onSubmit={submit} className="family-dialog-form" aria-busy={busy}>
        <div className="family-dialog-heading">
          <span className="family-icon">
            <Icon size={22} aria-hidden="true" />
          </span>
          <h2 id={id + "-title"}>{titles[action.kind]}</h2>
        </div>
        {(action.kind === "role" || action.kind === "remove") && (
          <strong className="family-dialog-member">
            <bdi>{action.member.name}</bdi>
          </strong>
        )}
        {nameForm && (
          <label className="family-field">
            {t.name}
            <input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t.namePlaceholder}
              maxLength={80}
              minLength={2}
              required
              disabled={busy}
            />
          </label>
        )}
        {action.kind === "add" && (
          <label className="family-field">
            {t.email}
            <input
              autoFocus
              type="email"
              dir="ltr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="off"
              maxLength={254}
              required
              disabled={busy}
              aria-describedby={id + "-hint"}
            />
            <small id={id + "-hint"}>{t.emailHint}</small>
          </label>
        )}
        {roleForm && (
          <label className="family-field">
            {t.role}
            <select
              autoFocus={action.kind === "role"}
              value={role}
              onChange={(event) => setRole(event.target.value as FamilyRole)}
              disabled={busy}
            >
              <option value="member">{t.member}</option>
              <option value="parent">{t.parent}</option>
            </select>
          </label>
        )}
        {action.kind === "remove" && (
          <div>
            <p>{t.removeConfirm}</p>
            <small>{t.removeHint}</small>
          </div>
        )}
        {error && (
          <p className="family-error" role="alert">
            {error}
          </p>
        )}
        <div className="family-dialog-actions">
          <button
            type="button"
            autoFocus={action.kind === "remove"}
            onClick={onClose}
            disabled={busy}
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={busy || !valid}
            className={
              action.kind === "remove" ? "family-danger" : "family-primary"
            }
          >
            {busy
              ? action.kind === "remove"
                ? t.removing
                : t.saving
              : action.kind === "remove"
                ? t.remove
                : t.save}
          </button>
        </div>
      </form>
    </dialog>
  );
}
