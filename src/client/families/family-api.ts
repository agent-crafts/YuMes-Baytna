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

export type FamilyRequest = {
  id: string;
  title: string;
  status: "open" | "claimed" | "purchased";
  requestedById: string;
  requestedByName: string;
  claimedByName: string | null;
};
export const familyApi = {
  requests: (familyId: string) =>
    request<{ requests: FamilyRequest[] }>(familyPath(familyId) + "/requests"),
  createRequest: (familyId: string, title: string) =>
    request(familyPath(familyId) + "/requests", {
      method: "POST",
      body: JSON.stringify({ title }),
    }),
  updateRequest: (familyId: string, id: string, title: string) =>
    request(familyPath(familyId) + "/requests/" + encodeURIComponent(id), {
      method: "PATCH", body: JSON.stringify({ title }),
    }),
  deleteRequest: (familyId: string, id: string) =>
    request(familyPath(familyId) + "/requests/" + encodeURIComponent(id), { method: "DELETE" }),
  claimRequest: (familyId: string, requestId: string) =>
    request(
      familyPath(familyId) + "/requests/" + encodeURIComponent(requestId) + "/claim",
      { method: "POST", body: JSON.stringify({}) },
    ),
  purchaseRequest: (familyId: string, requestId: string) =>
    request(
      familyPath(familyId) + "/requests/" + encodeURIComponent(requestId) + "/purchased",
      { method: "POST", body: JSON.stringify({}) },
    ),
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
