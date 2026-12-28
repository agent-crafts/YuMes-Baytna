export const CATEGORY_ICON_KEYS = [
  'general',
  'groceries',
  'spices',
  'meat-poultry',
  'cleaning',
  'bakery',
  'fish',
  'produce',
  'packaging',
] as const;

export type CategoryIconKey = (typeof CATEGORY_ICON_KEYS)[number];

export function isCategoryIconKey(value: unknown): value is CategoryIconKey {
  return CATEGORY_ICON_KEYS.some((key) => key === value);
}

export type RequestCategory = {
  id: string;
  familyId: string;
  name: string;
  iconKey: CategoryIconKey;
};

export type RequestCategoryInput = {
  name: string;
};

export type RequestCategoryCatalogEntry = RequestCategory & {
  isActive: boolean;
  selected: boolean;
};

export type RequestCategorySelectionInput = {
  categoryIds: string[];
};

export type GlobalRequestCategory = {
  id: string;
  name: string;
  iconKey: CategoryIconKey;
  isActive: boolean;
};

export type GlobalRequestCategoryInput = {
  name: string;
  iconKey: CategoryIconKey;
};
