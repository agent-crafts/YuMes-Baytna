import type { PaginationMetadata } from '../../pagination';

export type RequestStatus = 'open' | 'purchased';
export type FamilyRequest = {
  id: string;
  itemId: string;
  categoryId: string;
  categoryName: string;
  categoryPath: string;
  title: string;
  quantity: number;
  unit: string;
  createdAt: number;
  status: RequestStatus;
  purchasedAt: number | null;
  requestedById: string;
  requestedByName: string;
  purchasedById: string | null;
  purchasedByName: string | null;
};
export type RequestAction = 'purchase' | 'edit' | 'delete';
export type RequestListResponse = {
  requests: FamilyRequest[];
  pagination?: PaginationMetadata;
};
export type RequestPageResponse = {
  requests: FamilyRequest[];
  pagination: PaginationMetadata;
};

export type RequestInput = { itemId: string; title: string; quantity: number; unit: string };
export type RequestBatchInput = { requests: RequestInput[] };
