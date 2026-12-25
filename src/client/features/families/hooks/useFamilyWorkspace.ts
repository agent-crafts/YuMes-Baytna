import { useCallback, useEffect, useRef, useState } from "react";
import { familyApi, type Family } from "../api/family-api";
import { familySelectionKey, resolveFamilySelection } from "../domain/family-selection";

function readSelection(userId: string) {
  try {
    return localStorage.getItem(familySelectionKey(userId));
  } catch {
    return null;
  }
}

function saveSelection(userId: string, familyId: string | null) {
  try {
    if (familyId) localStorage.setItem(familySelectionKey(userId), familyId);
    else localStorage.removeItem(familySelectionKey(userId));
  } catch {}
}

type Snapshot = {
  userId: string;
  families: Family[];
  selectedId: string | null;
  loading: boolean;
  failed: boolean;
};

export function useFamilyWorkspace(userId: string | undefined) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [revision, setRevision] = useState(0);
  const preferred = useRef<{ userId: string; id: string | null } | undefined>(
    undefined,
  );

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    setSnapshot({
      userId,
      families: [],
      selectedId: null,
      loading: true,
      failed: false,
    });
    familyApi
      .list(controller.signal)
      .then(({ families }) => {
        if (controller.signal.aborted) return;
        const selectedId = resolveFamilySelection(
          families,
          preferred.current?.userId === userId
            ? preferred.current.id
            : readSelection(userId),
        );
        preferred.current = { userId, id: selectedId };
        saveSelection(userId, selectedId);
        setSnapshot({
          userId,
          families,
          selectedId,
          loading: false,
          failed: false,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSnapshot({
            userId,
            families: [],
            selectedId: null,
            loading: false,
            failed: true,
          });
        }
      });
    return () => controller.abort();
  }, [userId, revision]);

  const current = snapshot?.userId === userId ? snapshot : undefined;
  const selected =
    current?.families.find((family) => family.id === current.selectedId) ??
    null;

  function select(familyId: string) {
    if (!userId || !current?.families.some((family) => family.id === familyId))
      return;
    preferred.current = { userId, id: familyId };
    saveSelection(userId, familyId);
    setSnapshot((previous) =>
      previous?.userId === userId
        ? { ...previous, selectedId: familyId }
        : previous,
    );
  }

  const refresh = useCallback(
    (preferredId?: string) => {
      if (!userId) return;
      if (preferredId) {
        preferred.current = { userId, id: preferredId };
        saveSelection(userId, preferredId);
      }
      setSnapshot({
        userId,
        families: [],
        selectedId: null,
        loading: true,
        failed: false,
      });
      setRevision((value) => value + 1);
    },
    [userId],
  );

  return {
    families: current?.families ?? [],
    selected,
    loading: !current || current.loading,
    failed: current?.failed ?? false,
    select,
    refresh,
  };
}

export type FamilyWorkspace = ReturnType<typeof useFamilyWorkspace>;
