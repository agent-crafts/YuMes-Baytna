import type {
  RequestListResponse,
  RequestBatchInput,
  RequestInput,
  RequestPageResponse,
  RequestStatus,
} from '../../../../shared/contracts/requests';
export class RequestApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  constructor(status: number, code: string | null = null) {
    super('Request failed: ' + status);
    this.status = status;
    this.code = code;
  }
}
async function send<T>(
  familyId: string,
  suffix = '',
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    '/api/families/' + encodeURIComponent(familyId) + '/requests' + suffix,
    {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
      ...(method === 'GET' || method === 'DELETE'
        ? {}
        : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) }),
    },
  );
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const code =
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : null;
    throw new RequestApiError(response.status, code);
  }
  return response.json() as Promise<T>;
}
const id = (value: string) => '/' + encodeURIComponent(value);
export const requestApi = {
  list: (
    family: string,
    status: RequestStatus = 'open',
    signal?: AbortSignal,
    categoryId?: string,
  ) =>
    send<RequestListResponse>(
      family,
      '?status=' + status + (categoryId ? '&categoryId=' + encodeURIComponent(categoryId) : ''),
      'GET',
      undefined,
      signal,
    ),
  listPage: (
    family: string,
    status: RequestStatus,
    page: number,
    pageSize: number,
    search: string,
    signal: AbortSignal,
    categoryId?: string,
  ) => {
    const query = new URLSearchParams({
      status,
      page: String(page),
      pageSize: String(pageSize),
    });
    if (search) query.set('search', search);
    if (categoryId) query.set('categoryId', categoryId);
    return send<RequestPageResponse>(family, '?' + query.toString(), 'GET', undefined, signal);
  },
  create: (family: string, input: RequestInput) => send(family, '', 'POST', input),
  createMany: (family: string, input: RequestBatchInput) => send(family, '/batch', 'POST', input),
  edit: (family: string, request: string, input: RequestInput) =>
    send(family, id(request), 'PATCH', input),
  delete: (family: string, request: string) => send(family, id(request), 'DELETE'),
  purchase: (family: string, request: string) => send(family, id(request) + '/purchased', 'POST'),
};
