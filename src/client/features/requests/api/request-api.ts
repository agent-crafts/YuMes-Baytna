import type { RequestListResponse, RequestInput } from "../../../../shared/contracts/requests";
export class RequestApiError extends Error {
  readonly status: number;
  constructor(status: number) { super("Request failed: " + status); this.status = status; }
}
async function send<T>(familyId: string, suffix = "", method = "GET", body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/families/" + encodeURIComponent(familyId) + "/requests" + suffix, {
    method, credentials: "same-origin", cache: "no-store", signal,
    ...(method === "GET" || method === "DELETE" ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) }),
  });
  if (!response.ok) throw new RequestApiError(response.status);
  return response.json() as Promise<T>;
}
const id = (value: string) => "/" + encodeURIComponent(value);
export const requestApi = {
  list: (family: string, signal?: AbortSignal) => send<RequestListResponse>(family, "", "GET", undefined, signal),
  create: (family: string, input: RequestInput) => send(family, "", "POST", input),
  edit: (family: string, request: string, input: RequestInput) => send(family, id(request), "PATCH", input),
  delete: (family: string, request: string) => send(family, id(request), "DELETE"),
  claim: (family: string, request: string) => send(family, id(request) + "/claim", "POST"),
  release: (family: string, request: string) => send(family, id(request) + "/release", "POST"),
  purchase: (family: string, request: string) => send(family, id(request) + "/purchased", "POST"),
};
