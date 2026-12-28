import type { CategoryIconKey } from '../../shared/contracts/request-categories';

export const CATEGORY_ICON_OPTIONS: Array<{
  key: CategoryIconKey;
  en: string;
  ar: string;
}> = [
  { key: 'general', en: 'General', ar: 'عام' },
  { key: 'groceries', en: 'Groceries', ar: 'بقالة' },
  { key: 'spices', en: 'Spices & herbs', ar: 'عطارة وأعشاب' },
  { key: 'meat-poultry', en: 'Meat & poultry', ar: 'لحوم ودواجن' },
  { key: 'cleaning', en: 'Cleaning', ar: 'منظفات' },
  { key: 'bakery', en: 'Bakery', ar: 'مخبوزات' },
  { key: 'fish', en: 'Fish', ar: 'أسماك' },
  { key: 'produce', en: 'Fruit & vegetables', ar: 'خضار وفاكهة' },
  { key: 'packaging', en: 'Bags & packaging', ar: 'أكياس وتغليف' },
];
