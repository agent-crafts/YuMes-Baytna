import type { PaginationMetadata } from "../../pagination";

export type RequestItem = {
  id: string;
  familyId: string;
  categoryId: string;
  title: string;
  defaultUnit: string;
};

export type RequestItemInput = {
  categoryId: string;
  title: string;
  defaultUnit: string;
};

export type RequestItemPageResponse = {
  items: RequestItem[];
  pagination: PaginationMetadata;
};
