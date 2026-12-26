import { useCallback, useEffect, useRef, useState } from "react";
import { PAGE_SIZES, type PageSize, type PaginationMetadata } from "../../../../shared/pagination";
import { familyApi, type FamilyMember } from "../api/family-api";

type MemberPage = {
  familyId: string;
  rows: FamilyMember[];
  responsibleCount: number;
  pagination: PaginationMetadata;
  failed: boolean;
};

export function useFamilyMembers(familyId: string | undefined) {
  const [memberState, setMemberState] = useState<MemberPage>();
  const [pageSize, setPageSize] = useState<PageSize>(PAGE_SIZES[0]);
  const [loading, setLoading] = useState(Boolean(familyId));
  const [loadingMore, setLoadingMore] = useState(false);
  const [failedMore, setFailedMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const moreLock = useRef(false);
  const controller = useRef<AbortController | null>(null);

  const loadPage = useCallback(async (page: number, append = false) => {
    if (!familyId) return;
    if (append) {
      if (moreLock.current) return;
      moreLock.current = true;
      setLoadingMore(true);
      setFailedMore(false);
    } else {
      controller.current?.abort();
      moreLock.current = false;
      setLoading(true);
      setLoadingMore(false);
      setFailedMore(false);
    }

    const next = new AbortController();
    controller.current = next;
    try {
      const result = await familyApi.membersPage(
        familyId,
        page,
        pageSize,
        next.signal,
      );
      if (!next.signal.aborted) {
        setMemberState(previous => {
          if (!append || previous?.familyId !== familyId) {
            return {
              familyId,
              rows: result.members,
              responsibleCount: result.responsibleCount,
              pagination: result.pagination,
              failed: false,
            };
          }
          const seen = new Set(previous.rows.map(member => member.userId));
          const nextMembers = result.members.filter(member => {
            if (seen.has(member.userId)) return false;
            seen.add(member.userId);
            return true;
          });
          return {
            familyId,
            rows: [...previous.rows, ...nextMembers],
            responsibleCount: result.responsibleCount,
            pagination: result.pagination,
            failed: false,
          };
        });
        setFailedMore(false);
      }
    } catch {
      if (!next.signal.aborted) {
        if (append) {
          setFailedMore(true);
        } else {
          setMemberState({
            familyId,
            rows: [],
            responsibleCount: 0,
            pagination: {
              page: 1,
              pageSize,
              totalItems: 0,
              totalPages: 0,
            },
            failed: true,
          });
        }
      }
    } finally {
      if (!next.signal.aborted) {
        if (append) {
          moreLock.current = false;
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    }
  }, [familyId, pageSize]);

  useEffect(() => {
    setMemberState(undefined);
    if (!familyId) {
      setLoading(false);
      return;
    }
    void loadPage(1);
    return () => controller.current?.abort();
  }, [attempt, familyId, loadPage]);

  const members =
    memberState?.familyId === familyId ? memberState : undefined;
  const rows = members?.rows ?? [];
  const pagination = members?.pagination ?? null;
  const memberLoading = Boolean(familyId && (loading || !members));

  const loadMore = useCallback(() => {
    if (
      memberLoading ||
      loadingMore ||
      !pagination ||
      pagination.page >= pagination.totalPages
    ) {
      return;
    }
    void loadPage(pagination.page + 1, true);
  }, [loadPage, loadingMore, memberLoading, pagination]);

  function reload() {
    setMemberState(undefined);
    setAttempt(value => value + 1);
  }

  return {
    members,
    rows,
    pagination,
    pageSize,
    setPageSize,
    memberLoading,
    loadingMore,
    failedMore,
    loadPage,
    loadMore,
    reload,
  };
}
