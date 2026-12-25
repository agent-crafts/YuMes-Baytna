import { useEffect, useState } from "react";
import { familyApi, type FamilyMember } from "../api/family-api";
export function useFamilyMembers(familyId: string | undefined) {
  const [memberState, setMemberState] = useState<{
    familyId: string;
    rows: FamilyMember[];
    failed: boolean;
  }>();
  const [attempt, setAttempt] = useState(0);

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
  function reload() { setMemberState(undefined); setAttempt(value => value + 1); }
  return { members, rows, memberLoading, reload };
}
