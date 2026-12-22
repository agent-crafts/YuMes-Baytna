export type FamilyRole = "responsible" | "member";
export type Family = {
  id: string;
  name: string;
  role: FamilyRole;
  memberCount: number;
};
export type FamilyMember = { userId: string; name: string; role: FamilyRole };

export class FamilyApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch("/api/families" + path, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new FamilyApiError(response.status, body?.error ?? "request_failed");
  }
  return response.json() as Promise<T>;
}

const familyPath = (id: string) => "/" + encodeURIComponent(id);
const memberPath = (id: string, userId: string) =>
  familyPath(id) + "/members/" + encodeURIComponent(userId);

export const familyApi = {
  list: (signal?: AbortSignal) =>
    request<{ families: Family[] }>("", { signal }),
  members: (id: string, signal?: AbortSignal) =>
    request<{ members: FamilyMember[] }>(familyPath(id) + "/members", {
      signal,
    }),
  create: (name: string) =>
    request<{ family: Omit<Family, "memberCount"> }>("", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  rename: (id: string, name: string) =>
    request(familyPath(id), {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),
  delete: (id: string) =>
    request<{ deleted: boolean }>(familyPath(id), { method: "DELETE" }),
  addMember: (id: string, email: string, role: FamilyRole) =>
    request(familyPath(id) + "/members", {
      method: "POST",
      body: JSON.stringify({ email, role }),
    }),
  changeRole: (id: string, userId: string, role: FamilyRole) =>
    request(memberPath(id, userId), {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),
  removeMember: (id: string, userId: string) =>
    request(memberPath(id, userId), { method: "DELETE" }),
};
