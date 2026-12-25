import { useEffect, useRef, useState } from 'react';
import type { AppRole } from '../../../../shared/app-role';
import type { AppUser } from '../users.types';
import { patchUser } from '../api/users.api';

export function useUserEditor(currentUserId: string, refresh: () => void) {
  const [target, setTarget] = useState<AppUser | null>(null);
  const [draftRole, setDraftRole] = useState<AppRole>('user');
  const [draftActive, setDraftActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (target && !node.open) node.showModal();
    if (!target && node.open) node.close();
  }, [target]);

  function openEditor(user: AppUser) {
    setDraftRole(user.appRole);
    setDraftActive(user.isActive);
    setActionFailed(false);
    setTarget(user);
  }

  async function saveUser() {
    if (!target || busy || target.id === currentUserId) return;
    setBusy(true);
    setActionFailed(false);
    let saved = target;
    let changed = false;
    try {
      if (draftRole !== saved.appRole) {
        await patchUser(saved.id, '/role', { role: draftRole });
        saved = { ...saved, appRole: draftRole };
        changed = true;
        setTarget(saved);
      }
      if (draftActive !== saved.isActive) {
        await patchUser(saved.id, '/active', { isActive: draftActive });
        saved = { ...saved, isActive: draftActive };
        changed = true;
        setTarget(saved);
      }
      setTarget(null);
    } catch { setActionFailed(true); }
    finally {
      if (changed) refresh();
      setBusy(false);
    }
  }

  return { target, setTarget, draftRole, setDraftRole, draftActive, setDraftActive, busy, actionFailed, dialog, openEditor, saveUser };
}
