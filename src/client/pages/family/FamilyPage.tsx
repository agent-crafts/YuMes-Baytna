import { useEffect, useState } from "react";
import {
  Check,
  House,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserMinus,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { Avatar } from "../../components/AccountAvatar";
import { LoadingIndicator } from "../../components/LoadingIndicator";
import { Panel } from "../../components/ui";
import {
  ResponsiveTable,
  type TableColumn,
} from "../../components/ResponsiveTable";
import { familyApi, type FamilyMember } from "../../families/family-api";
import type { FamilyWorkspace } from "../../families/useFamilyWorkspace";
import type { Locale } from "../../i18n";
import { FamilyDialog, type FamilyAction } from "./FamilyDialog";
import { familyCopy } from "./family-copy";
import "./family.css";

export function FamilyPage({
  locale,
  workspace,
  currentUserId,
}: {
  locale: Locale;
  workspace: FamilyWorkspace;
  currentUserId: string;
}) {
  const t = familyCopy[locale];
  const { families, selected, loading, failed, select, refresh } = workspace;
  const familyId = selected?.id;
  const [action, setAction] = useState<FamilyAction | null>(null);
  const [memberState, setMemberState] = useState<{
    familyId: string;
    rows: FamilyMember[];
    failed: boolean;
  }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    setMemberState(undefined);
    if (!familyId) return;
    const controller = new AbortController();
    familyApi
      .members(familyId, controller.signal)
      .then(({ members }) => {
        if (!controller.signal.aborted)
          setMemberState({ familyId, rows: members, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setMemberState({ familyId, rows: [], failed: true });
      });
    return () => controller.abort();
  }, [familyId, attempt]);

  const members = memberState?.familyId === familyId ? memberState : undefined;
  const rows = members?.rows ?? [];
  const memberLoading = Boolean(familyId && !members);
  const isParent = selected?.role === "parent";
  const parents = rows.filter((row) => row.role === "parent").length;
  const number = (value: number) => new Intl.NumberFormat(locale).format(value);

  const columns: TableColumn<FamilyMember>[] = [
    {
      key: "identity",
      header: t.member,
      mobileHeaderFull: true,
      cell: (row) => (
        <div className="family-member-identity">
          <Avatar user={{ name: row.name, email: "" }} />
          <span>
            <strong>
              <bdi>{row.name}</bdi>
            </strong>
            {row.userId === currentUserId && <small>{t.you}</small>}
          </span>
        </div>
      ),
    },
    {
      key: "role",
      header: t.role,
      cell: (row) => (
        <span className={"family-role " + row.role}>{t[row.role]}</span>
      ),
    },
  ];
  if (selected && isParent) {
    columns.push({
      key: "actions",
      header: t.actions,
      cell: (row) => {
        const protectedParent = row.role === "parent" && parents <= 1;
        return (
          <div className="family-row-actions">
            <button
              type="button"
              title={protectedParent ? t.lastParent : t.editRole}
              aria-label={t.editRole + " — " + row.name}
              disabled={protectedParent || memberLoading}
              onClick={() =>
                setAction({ kind: "role", family: selected, member: row })
              }
            >
              <Pencil size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              title={protectedParent ? t.lastParent : t.remove}
              aria-label={t.remove + " — " + row.name}
              disabled={protectedParent || memberLoading}
              className="family-remove"
              onClick={() =>
                setAction({ kind: "remove", family: selected, member: row })
              }
            >
              <UserMinus size={17} aria-hidden="true" />
            </button>
          </div>
        );
      },
    });
  }

  function saved(preferredId?: string) {
    setAction(null);
    setMemberState(undefined);
    setAttempt((value) => value + 1);
    refresh(preferredId);
  }

  return (
    <div className="family-page">
      <header className="family-heading">
        <h1>{t.title}</h1>
        <div className="family-actions">
          <button
            type="button"
            className="family-icon-button"
            aria-label={t.refresh}
            title={t.refresh}
            disabled={loading}
            onClick={() => refresh()}
          >
            <RefreshCw size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="family-primary"
            disabled={loading}
            onClick={() => setAction({ kind: "create" })}
          >
            <Plus size={18} aria-hidden="true" />
            {t.create}
          </button>
        </div>
      </header>
      {loading ? (
        <Panel>
          <div className="family-loading">
            <LoadingIndicator locale={locale} />
          </div>
        </Panel>
      ) : failed ? (
        <Panel>
          <div className="family-feedback" role="alert">
            <p>{t.loadFailed}</p>
            <button type="button" onClick={() => refresh()}>
              {t.retry}
            </button>
          </div>
        </Panel>
      ) : families.length === 0 ? (
        <Panel>
          <div className="family-empty">
            <span className="family-icon">
              <House size={25} aria-hidden="true" />
            </span>
            <h2>{t.empty}</h2>
            <p>{t.emptyHint}</p>
          </div>
        </Panel>
      ) : (
        <div className="family-layout">
          <Panel>
            <ul className="family-list" aria-label={t.title}>
              {families.map((family) => {
                const active = family.id === familyId;
                return (
                  <li key={family.id}>
                    <button
                      type="button"
                      className={
                        "family-choice" + (active ? " is-selected" : "")
                      }
                      aria-pressed={active}
                      onClick={() => select(family.id)}
                    >
                      <span className="family-icon">
                        <House size={21} aria-hidden="true" />
                      </span>
                      <span className="family-choice-name">
                        <strong>
                          <bdi>{family.name}</bdi>
                        </strong>
                        <small>
                          {t[family.role]} · {t.members} (
                          {number(family.memberCount)})
                        </small>
                      </span>
                      {active && (
                        <Check
                          size={18}
                          className="family-selected-check"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>
          {selected && (
            <section
              className="family-detail"
              aria-labelledby="current-family-heading"
            >
              <Panel>
                <div className="family-detail-heading">
                  <span className="family-icon">
                    <UsersRound size={24} aria-hidden="true" />
                  </span>
                  <div className="family-detail-title">
                    <small>{t.current}</small>
                    <h2 id="current-family-heading">
                      <bdi>{selected.name}</bdi>
                    </h2>
                    <span className={"family-role " + selected.role}>
                      {t[selected.role]}
                    </span>
                  </div>
                  {isParent && (
                    <div className="family-detail-actions">
                      <button
                        type="button"
                        onClick={() =>
                          setAction({ kind: "rename", family: selected })
                        }
                      >
                        <Pencil size={16} aria-hidden="true" />
                        {t.rename}
                      </button>
                      <button
                        type="button"
                        className="family-remove"
                        onClick={() =>
                          setAction({ kind: "delete", family: selected })
                        }
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        {t.deleteFamily}
                      </button>
                    </div>
                  )}
                </div>
              </Panel>
              <div className="family-members-heading">
                <h2>
                  {t.members} ({number(selected.memberCount)})
                </h2>
                {isParent && (
                  <button
                    type="button"
                    className="family-primary"
                    onClick={() => setAction({ kind: "add", family: selected })}
                  >
                    <UserPlus size={17} aria-hidden="true" />
                    {t.add}
                  </button>
                )}
              </div>
              {members?.failed ? (
                <Panel>
                  <div className="family-feedback" role="alert">
                    <p>{t.membersFailed}</p>
                    <button type="button" onClick={() => refresh()}>
                      {t.retry}
                    </button>
                  </div>
                </Panel>
              ) : (
                <ResponsiveTable
                  locale={locale}
                  label={t.members}
                  columns={columns}
                  rows={rows}
                  rowKey={(row) => row.userId}
                  columnTemplate={
                    isParent
                      ? "minmax(0, 1fr) auto auto"
                      : "minmax(0, 1fr) auto"
                  }
                  mobileLayout={
                    isParent
                      ? {
                          columns: "minmax(0, 1fr) auto",
                          areas: '"identity identity" "role actions"',
                        }
                      : {
                          columns: "minmax(0, 1fr) auto",
                          areas: '"identity role"',
                        }
                  }
                  loading={memberLoading}
                  empty={t.noMembers}
                  className="family-member-table"
                />
              )}
              {isParent && members && !members.failed && parents <= 1 && (
                <small className="family-parent-note">{t.lastParent}</small>
              )}
            </section>
          )}
        </div>
      )}
      {action && (
        <FamilyDialog
          action={action}
          locale={locale}
          onClose={() => setAction(null)}
          onSaved={saved}
        />
      )}
    </div>
  );
}
