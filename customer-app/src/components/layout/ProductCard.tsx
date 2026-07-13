import { Link } from 'react-router-dom';
import { Clock3, Flame, ImageOff, Plus } from 'lucide-react';
import type { Product } from '../../lib/types';
import { formatMoney } from '../../lib/format';
import { useRestaurantSession } from '../../context/restaurant-session';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

interface ProductCardProps {
  product: Product;
  onQuickAdd?: (product: Product) => void;
  tableToken?: string | null;
}

export function ProductCard({ product, onQuickAdd, tableToken }: ProductCardProps): JSX.Element {
  const { restaurant } = useRestaurantSession();
  const currency = restaurant?.currency ?? 'USD';
  const locale = restaurant?.default_locale ?? 'en';
  const image = product.images?.find((item) => item.is_primary) ?? product.images?.[0] ?? null;

  return (
    <Card className="group overflow-hidden">
      <Link to={`/r/${restaurant?.slug ?? ''}/products/${product.id}${tableToken ? `?table=${tableToken}` : ''}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-ink-100 to-brand-50">
          {image ? (
            <img src={image.url ?? `/storage/${image.path}`} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <div className="flex h-full items-center justify-center text-ink-400">
              <ImageOff size={30} />
            </div>
          )}
          {product.is_featured ? <Badge tone="brand" className="absolute left-3 top-3"><Flame size={12} className="mr-1 rtl:ml-1 rtl:mr-0" />Featured</Badge> : null}
        </div>
      </Link>

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-ink-950">{product.name}</h3>
            <p className="mt-1 line-clamp-2 text-sm leading-6 text-ink-600">{product.description || 'Freshly prepared with restaurant quality ingredients.'}</p>
          </div>
          <p className="text-sm font-bold text-ink-950">{formatMoney(product.price, currency, locale)}</p>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1">
            <Clock3 size={13} />
            {product.prep_time_minutes ?? 0} min
          </span>
          <Button type="button" variant="secondary" className="gap-2 px-3 py-2 text-xs" onClick={() => onQuickAdd?.(product)}>
            <Plus size={14} />
            Add
          </Button>
        </div>
      </div>
    </Card>
  );
}
