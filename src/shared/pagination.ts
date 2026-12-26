export const PAGE_SIZES = [10, 20, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export type Pagination = { page: number; pageSize: PageSize };
export type PaginationMetadata = {
  page: number;
  pageSize: PageSize;
  totalItems: number;
  totalPages: number;
};

export function parsePagination(page?: string, pageSize?: string): Pagination | null {
  if (page !== undefined && !/^[1-9][0-9]{0,5}$/.test(page)) return null;
  if (pageSize !== undefined && !PAGE_SIZES.some(size => String(size) === pageSize)) return null;
  return { page: page === undefined ? 1 : Number(page), pageSize: (pageSize === undefined ? 10 : Number(pageSize)) as PageSize };
}

export function resolvePagination(request: Pagination, totalItems: number) {
  const totalPages = Math.ceil(totalItems / request.pageSize);
  const page = Math.min(request.page, Math.max(1, totalPages));
  return { page, pageSize: request.pageSize, totalItems, totalPages, offset: (page - 1) * request.pageSize };
}
