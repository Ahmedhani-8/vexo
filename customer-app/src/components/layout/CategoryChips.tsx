import { clsx } from 'clsx';
import type { Category } from '../../lib/types';

interface CategoryChipsProps {
  categories: Category[];
  activeCategoryId: number | null;
  onChange: (categoryId: number | null) => void;
}

export function CategoryChips({ categories, activeCategoryId, onChange }: CategoryChipsProps): JSX.Element {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      <button
        type="button"
        onClick={() => onChange(null)}
        className={clsx(
          'whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition',
          activeCategoryId === null ? 'bg-ink-950 text-ink-50' : 'bg-ink-50 text-ink-700 ring-1 ring-inset ring-ink-200 hover:bg-ink-100',
        )}
      >
        All
      </button>
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onChange(category.id)}
          className={clsx(
            'whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition',
            activeCategoryId === category.id ? 'bg-brand-600 text-white' : 'bg-ink-50 text-ink-700 ring-1 ring-inset ring-ink-200 hover:bg-ink-100',
          )}
        >
          {category.name}
        </button>
      ))}
    </div>
  );
}
