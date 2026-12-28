import type {
  GlobalRequestCategory,
  GlobalRequestCategoryInput,
} from '../../../../shared/contracts/request-categories';

async function call<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api/admin/request-categories' + path, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<T>;
}

export const adminCategoryApi = {
  categories: (signal: AbortSignal) =>
    call<{ categories: GlobalRequestCategory[] }>('', { signal }),
  create: (input: GlobalRequestCategoryInput) =>
    call<{ created: true }>('', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: GlobalRequestCategoryInput) =>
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
