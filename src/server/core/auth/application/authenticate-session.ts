import { isAppRole, type AppRole } from '../../../../shared/app-role.ts';

type SessionIdentity = { id: string; name: string; email: string };
type AccountState = { appRole: unknown; isActive: boolean };
export type AuthenticatedUser = SessionIdentity & { appRole: AppRole; isActive: boolean };
export type AuthenticationResult =
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; error: 'unauthorized' | 'account_inactive' };

export async function authenticateSession(
  identity: SessionIdentity | null | undefined,
  findAccount: (id: string) => Promise<AccountState | undefined>,
): Promise<AuthenticationResult> {
  if (!identity) return { ok: false, error: 'unauthorized' };
  const account = await findAccount(identity.id);
  if (!account || !isAppRole(account.appRole)) return { ok: false, error: 'unauthorized' };
  if (!account.isActive) return { ok: false, error: 'account_inactive' };
  return {
    ok: true,
    user: { id: identity.id, name: identity.name, email: identity.email, appRole: account.appRole, isActive: account.isActive },
  };
}
