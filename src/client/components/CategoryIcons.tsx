import {
  Beef,
  Carrot,
  Croissant,
  Fish,
  Leaf,
  ShoppingBag,
  ShoppingBasket,
  SprayCan,
  type LucideIcon,
} from 'lucide-react';
import {
  CATEGORY_ICON_KEYS,
  type CategoryIconKey,
  isCategoryIconKey,
} from '../../shared/contracts/request-categories';

const icons: Record<CategoryIconKey, LucideIcon> = {
  general: ShoppingBasket,
  groceries: ShoppingBasket,
  spices: Leaf,
  'meat-poultry': Beef,
  cleaning: SprayCan,
  bakery: Croissant,
  fish: Fish,
  produce: Carrot,
  packaging: ShoppingBag,
};

export function CategoryIcon({ iconKey }: { iconKey: string }) {
  const key = isCategoryIconKey(iconKey) ? iconKey : CATEGORY_ICON_KEYS[0];
  const Icon = icons[key];

  return (
    <Icon
      className="category-selection-icon"
      data-category-icon={key}
      size={24}
      strokeWidth={1.5}
      aria-hidden="true"
    />
  );
}
