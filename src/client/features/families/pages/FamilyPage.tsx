import { useEffect, useState } from "react";
import {
  Check,
  House,
  Pencil,
  Plus,
  Trash2,
  UserMinus,
  UserRound,
} from "lucide-react";
import { Avatar } from "../../../components/AccountAvatar";
import { LoadingIndicator } from "../../../components/LoadingIndicator";
import { Panel } from "../../../components/ui";
import {
  ResponsiveTable,
  type TableColumn,
} from "../../../components/ResponsiveTable";
import { PAGE_SIZES, type PageSize } from "../../../../shared/pagination";
import { type FamilyMember } from "../api/family-api";
import type { FamilyWorkspace } from "../hooks/useFamilyWorkspace";
import { messages, type Locale } from "../../../i18n";
import { formatUserDisplayName } from "../../../utils/format-user-display-name";
import { numberLocale } from "../../../utils/localized-numbers";
import { FamilyDialog, type FamilyAction } from "../components/FamilyDialog";
import { entityCopy } from "../family-copy";
import "../family.css";
import { useFamilyMembers } from "../hooks/useFamilyMembers";

export function FamilyPage({
  locale,
  workspace,
  currentUserId,
  subtitle,
}: {
  locale: Locale;
  workspace: FamilyWorkspace;
  currentUserId: string;
  subtitle: string;
}) {
  const t = entityCopy[locale];
  const { families, selected, loading, failed, select, refresh } = workspace;
  const familyId = selected?.id;
  const [action, setAction] = useState<FamilyAction | null>(null);
  const {
    members,
    rows,
    pagination,
    memberLoading,
    loadingMore,
    failedMore,
    loadPage,
    loadMore,
    setPageSize,
    reload,
  } = useFamilyMembers(familyId);
  useEffect(() => { refresh(); }, [refresh]);

  const isParent = selected?.role === "responsible";
  const parents = members?.responsibleCount ?? 0;
  const number = new Intl.NumberFormat(numberLocale(locale)).format;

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
              <bdi>{formatUserDisplayName({ name: row.name })}</bdi>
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
        const protectedParent = row.role === "responsible" && parents <= 1;
        return (
          <div className="family-row-actions">
            <button
              type="button"
              title={protectedParent ? t.lastParent : t.editRole}
              aria-label={
                t.editRole +
                " — " +
                formatUserDisplayName({ name: row.name })
              }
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
              aria-label={
                t.remove +
                " — " +
                formatUserDisplayName({ name: row.name })
              }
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
    reload();
    refresh(preferredId);
  }

  return (
    <div className="family-page">
      <header className="family-heading family-compact-heading family-home-heading">
        <div className="page-heading-copy">
          <h1>{t.title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <div className="family-actions">
          <button
            type="button"
            className="family-primary"
            aria-label={t.create}
            disabled={loading}
            onClick={() => setAction({ kind: "create" })}
          >
            <span className="add-action-icon" aria-hidden="true">
              <House size={18} />
              <Plus size={11} className="add-action-icon-plus" />
            </span>
            <span className="family-action-label">{t.create}</span>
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
        <div className="family-layout family-selector-layout">
          <Panel>
            <select
              className="family-picker-select"
              aria-label={locale === "ar" ? "اختيار البيت" : "Select home"}
              value={familyId ?? ""}
              onChange={(event) => select(event.currentTarget.value)}
            >
              {families.map((family) => (
                <option key={family.id} value={family.id}>
                  {family.name} · {t[family.role]} · {t.members} (
                  {number(family.memberCount)})
                </option>
              ))}
            </select>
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
                    <House size={24} aria-hidden="true" />
                  </span>
                  <div className="family-detail-title">
                    <small>{t.current}</small>
                    <h2 id="current-family-heading">
                      <bdi>{selected.name}</bdi>
                    </h2>
                  </div>
                  {isParent && (
                    <div className="family-detail-actions">
                      <button
                        type="button"
                        title={t.rename}
                        aria-label={t.rename}
                        onClick={() =>
                          setAction({ kind: "rename", family: selected })
                        }
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="family-remove"
                        title={t.deleteEntity}
                        aria-label={t.deleteEntity}
                        onClick={() =>
                          setAction({ kind: "delete", family: selected })
                        }
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </Panel>
              <div className="family-members-heading family-compact-heading">
                <div className="page-heading-copy">
                  <h2>
                    {t.members} ({number(selected.memberCount)})
                  </h2>
                  <p className="page-subtitle">
                    {messages[locale].familyMembersSubtitle}
                  </p>
                </div>
                {isParent && (
                  <button
                    type="button"
                    className="family-primary"
                    aria-label={t.add}
                    onClick={() => setAction({ kind: "add", family: selected })}
                  >
                    <span className="add-action-icon" aria-hidden="true">
                      <UserRound size={17} />
                      <Plus size={11} className="add-action-icon-plus" />
                    </span>
                    <span className="family-action-label">{t.add}</span>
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
                  pagination={pagination && !members?.failed ? {
                    page: pagination.page,
                    pageSize: pagination.pageSize,
                    totalItems: pagination.totalItems,
                    totalPages: pagination.totalPages,
                    sizes: PAGE_SIZES,
                    onPageChange: page => void loadPage(page),
                    onPageSizeChange: size => setPageSize(size as PageSize),
                    loadingMore,
                    failedMore,
                    onLoadMore: loadMore,
                    onMobileChange: mobile => {
                      void loadPage(mobile ? 1 : pagination.page);
                    },
                  } : null}
                />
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
