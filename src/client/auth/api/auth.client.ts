export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

export type AuthSessionResponse = {
  session: {
    id: string;
    createdAt: string;
    expiresAt: string;
  } | null;
  user: AuthenticatedUser | null;
};

export type ActiveSession = {
  id: string;
  createdAt: string;
  userAgent: string | null;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
  });
  if (!response.ok) throw new Error(`Authentication request failed (${response.status})`);
  return response.json() as Promise<T>;
}

async function requestNoContent(path: string): Promise<void> {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
  });
  if (!response.ok) throw new Error(`Authentication request failed (${response.status})`);
}

export const auth = {
  session: () => request<AuthSessionResponse>('/api/auth/session'),
  listSessions: () =>
    request<{ sessions: ActiveSession[]; currentSessionId: string }>('/api/auth/sessions'),
  revokeOtherSessions: () => requestNoContent('/api/auth/sessions/revoke-others'),
  signOut: () => requestNoContent('/api/auth/sign-out'),
  beginGoogleSignIn(returnTo: string) {
    const query = new URLSearchParams({ returnTo });
    window.location.assign(`/api/auth/google?${query.toString()}`);
  },
};

export function returnUrl(withError: boolean) {
  const url = new URL(window.location.href);
  url.searchParams.delete('authError');
  if (withError) url.searchParams.set('authError', '1');
  return url.pathname + url.search + url.hash;
}
