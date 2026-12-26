import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { House, Pencil, UserPlus, UserMinus, Shield, Trash2 } from "lucide-react";
import type { Locale } from "../../../i18n";
import { formatUserDisplayName } from "../../../utils/format-user-display-name";
import {
  familyApi,
  FamilyApiError,
  type Family,
  type FamilyMember,
  type FamilyRole,
} from "../api/family-api";
import { entityCopy } from "../family-copy";

export type FamilyAction =
  | { kind: "create" }
  | { kind: "rename" | "add" | "delete"; family: Family }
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
  const t = entityCopy[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const id = useId();
  const [name, setName] = useState(
    action.kind === "rename" ? action.family.name : "",
  );
  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState<FamilyRole>(
    action.kind === "role" ? action.member.role : "member",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmingTransfer, setConfirmingTransfer] = useState(false);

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
    delete: t.deleteEntity,
    add: t.add,
    role: t.editRole,
    remove: t.remove,
  };
  const icons = {
    create: House,
    rename: Pencil,
    delete: Trash2,
    add: UserPlus,
    role: Shield,
    remove: UserMinus,
  };
  const Icon = icons[action.kind];
  const destructive = action.kind === "delete" || action.kind === "remove";
  const nameForm = action.kind === "rename" || action.kind === "create";
  const roleForm = action.kind === "add" || action.kind === "role";
  const transferTarget =
    action.kind === "add"
      ? identifier.trim()
      : action.kind === "role"
        ? formatUserDisplayName({ name: action.member.name })
        : "";
  const valid = nameForm
    ? name.trim().length >= 2 &&
      name.trim().length <= 80 &&
      (action.kind !== "rename" || name.trim() !== action.family.name)
    : action.kind === "add"
      ? identifier.trim().length > 0
      : action.kind === "role"
        ? role !== action.member.role
        : true;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !valid) return;
    const transfersResponsibility =
      role === "responsible" &&
      (action.kind === "add" ||
        (action.kind === "role" && action.member.role === "member"));
    if (transfersResponsibility && !confirmingTransfer) {
      setError("");
      setConfirmingTransfer(true);
      return;
    }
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
        case "delete":
          await familyApi.delete(action.family.id);
          break;
        case "add":
          await familyApi.addMember(
            action.family.id,
            identifier.trim(),
            role,
            confirmingTransfer,
          );
          break;
        case "role":
          await familyApi.changeRole(
            action.family.id,
            action.member.userId,
            role,
            confirmingTransfer,
          );
          break;
        case "remove":
          await familyApi.removeMember(action.family.id, action.member.userId);
          break;
      }
      onSaved(preferredId);
    } catch (failure) {
      const apiError =
        failure instanceof FamilyApiError ? failure : undefined;
      if (apiError?.code === "invalid_member_identifier") {
        setError(t.invalidIdentifier);
      } else if (apiError?.code === "member_not_found") {
        setError(t.memberNotFound);
      } else if (apiError?.code === "member_ambiguous") {
        setError(t.memberAmbiguous);
      } else if (apiError?.status === 403) {
        setError(t.denied);
      } else if (apiError?.status === 409) {
        setError(
          apiError.code === "responsibility_transfer_conflict"
            ? t.transferConflict
            : action.kind === "add"
              ? t.addFailed
              : t.conflict,
        );
      } else {
        setError(t.actionFailed);
      }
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
            <bdi>{formatUserDisplayName({ name: action.member.name })}</bdi>
          </strong>
        )}
        {action.kind === "delete" && (
          <div>
            <strong className="family-dialog-member">
              <bdi>{action.family.name}</bdi>
            </strong>
            <p>{t.deleteConfirm}</p>
            <small>{t.deleteHint}</small>
          </div>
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
            {t.identifier}
            <input
              autoFocus
              type="text"
              inputMode="text"
              dir="ltr"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder={t.identifierPlaceholder}
              autoComplete="off"
              maxLength={254}
              required
              disabled={busy || confirmingTransfer}
              aria-describedby={id + "-hint"}
            />
            <small id={id + "-hint"}>{t.identifierHint}</small>
          </label>
        )}
        {roleForm && (
          <label className="family-field">
            {t.role}
            <select
              autoFocus={action.kind === "role"}
              value={role}
              onChange={(event) => setRole(event.target.value as FamilyRole)}
              disabled={busy || confirmingTransfer}
            >
              <option value="member">{t.member}</option>
              <option value="responsible">{t.responsible}</option>
            </select>
          </label>
        )}
        {action.kind === "remove" && (
          <div>
            <p>{t.removeConfirm}</p>
            <small>{t.removeHint}</small>
          </div>
        )}
        {confirmingTransfer && (
          <p role="alert">{t.transferConfirm(transferTarget)}</p>
        )}
        {error && (
          <p className="family-error" role="alert">
            {error}
          </p>
        )}
        <div className="family-dialog-actions">
          <button
            type="button"
            autoFocus={destructive}
            onClick={() => {
              if (confirmingTransfer) {
                setConfirmingTransfer(false);
                setError("");
              } else {
                onClose();
              }
            }}
            disabled={busy}
          >
            {confirmingTransfer ? t.back : t.cancel}
          </button>
          <button
            type="submit"
            disabled={busy || !valid}
            className={destructive ? "family-danger" : "family-primary"}
          >
            {busy
              ? action.kind === "delete"
                ? t.deleting
                : action.kind === "remove"
                  ? t.removing
                  : t.saving
                : confirmingTransfer
                  ? t.confirmTransfer
              : destructive
                ? titles[action.kind]
                : t.save}
          </button>
        </div>
      </form>
    </dialog>
  );
}
