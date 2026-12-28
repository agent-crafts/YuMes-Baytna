import type { RequestCategory } from '../../../../shared/contracts/request-categories';
import type { RequestCategoryCatalogEntry } from '../../../../shared/contracts/request-categories';
import type { RequestCategorySelectionInput } from '../../../../shared/contracts/request-categories';
import type {
  RequestItem,
  RequestItemPageResponse,
} from '../../../../shared/contracts/request-items';

async function call<T>(family: string, path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api/families/' + encodeURIComponent(family) + '/' + path, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<T>;
}
export const catalogApi = {
  categories: (family: string, signal: AbortSignal) =>
    call<{ categories: RequestCategory[] }>(family, 'request-categories', { signal }),
  selectionCatalog: (family: string, signal: AbortSignal) =>
    call<{ categories: RequestCategoryCatalogEntry[] }>(family, 'request-categories/catalog', {
      signal,
    }),
  saveSelection: (family: string, body: RequestCategorySelectionInput) =>
    call<{ selected: boolean }>(family, 'request-categories', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  selectCategory: (family: string, id: string) =>
    call(family, 'request-categories/' + encodeURIComponent(id), { method: 'PUT' }),
  items: (family: string, category: string, signal: AbortSignal) =>
    call<{ items: RequestItem[] }>(
      family,
      'request-items?categoryId=' + encodeURIComponent(category),
      { signal },
    ),
  itemsPage: (
    family: string,
    category: string,
    page: number,
    pageSize: number,
    search: string,
    signal: AbortSignal,
  ) => {
    const query = new URLSearchParams({
      categoryId: category,
      page: String(page),
      pageSize: String(pageSize),
    });
    if (search) query.set('search', search);
    return call<RequestItemPageResponse>(family, 'request-items?' + query.toString(), { signal });
  },
  createFromRequest: (
    family: string,
    body: { categoryId: string; title: string; defaultUnit: string },
  ) =>
    call<{ id: string }>(family, 'request-items/from-request', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  save: (family: string, resource: string, id: string | undefined, body: unknown) =>
    call(family, resource + (id ? '/' + encodeURIComponent(id) : ''), {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(body),
    }),
  remove: (family: string, resource: string, id: string) =>
    call(family, resource + '/' + encodeURIComponent(id), { method: 'DELETE' }),
};
