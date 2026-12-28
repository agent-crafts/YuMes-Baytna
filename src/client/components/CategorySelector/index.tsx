import { Check, LayoutGrid } from 'lucide-react';
import type { CategoryIconKey } from '../../../shared/contracts/request-categories';
import { CategoryIcon } from '../CategoryIcons';
import './category-selector.css';

export type CategoryOption = {
  id: string;
  name: string;
  iconKey: CategoryIconKey;
};

export function CategorySelector({
  categories,
  selectedId,
  ariaLabel,
  allLabel,
  disabled = false,
  onSelect,
}: {
  categories: readonly CategoryOption[];
  selectedId: string;
  ariaLabel: string;
  allLabel?: string;
  disabled?: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="category-selector" role="group" aria-label={ariaLabel}>
      {allLabel !== undefined && (
        <button
          type="button"
          className="category-selector-card"
          aria-pressed={!selectedId}
          disabled={disabled}
          onClick={() => onSelect('')}
        >
          <span className="category-selector-icon" aria-hidden="true">
            <LayoutGrid size={16} />
          </span>
          <span className="category-selector-name">
            <bdi>{allLabel}</bdi>
          </span>
          {!selectedId && (
            <Check className="category-selector-check" size={17} aria-hidden="true" />
          )}
        </button>
      )}
      {categories.map((category) => {
        const selected = selectedId === category.id;

        return (
          <button
            key={category.id}
            type="button"
            className="category-selector-card"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onSelect(category.id)}
          >
            <span className="category-selector-icon" aria-hidden="true">
              <CategoryIcon iconKey={category.iconKey} />
            </span>
            <span className="category-selector-name">
              <bdi>{category.name}</bdi>
            </span>
            {selected && <Check className="category-selector-check" size={17} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
