import type {
  GlobalRequestItem,
  RequestItemInput,
} from '../../../../shared/contracts/request-items';

async function call<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api/admin/request-items' + path, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<T>;
}

export const adminItemApi = {
  items: (signal: AbortSignal) => call<{ items: GlobalRequestItem[] }>('', { signal }),
  create: (input: RequestItemInput) =>
    call<{ created: true }>('', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: RequestItemInput) =>
    call<{ updated: true }>('/' + encodeURIComponent(id), {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  archive: (id: string) =>
    call<{ archived: true }>('/' + encodeURIComponent(id), { method: 'DELETE' }),
  restore: (id: string) =>
    call<{ restored: true }>('/' + encodeURIComponent(id) + '/restore', {
      method: 'POST',
    }),
};
