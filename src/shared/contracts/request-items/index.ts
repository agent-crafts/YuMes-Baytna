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

export type RequestItemOverrideInput = {
  title: string;
};

export type RequestItemCatalogEntry = {
  id: string;
  categoryId: string;
  title: string;
  defaultUnit: string;
  isActive: boolean;
  selected: boolean;
};

export type RequestItemSelectionInput = {
  categoryId: string;
  itemIds: string[];
};

export type GlobalRequestItem = {
  id: string;
  categoryId: string;
  categoryName: string;
  title: string;
  defaultUnit: string;
  isActive: boolean;
};

export type RequestItemPageResponse = {
  items: RequestItem[];
  pagination: PaginationMetadata;
};
