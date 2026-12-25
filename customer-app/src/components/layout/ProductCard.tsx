import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock3, Flame, ImageOff, Plus } from 'lucide-react';
import type { Product } from '../../lib/types';
import { formatMoney } from '../../lib/format';
import { useRestaurantSession } from '../../context/restaurant-session';
import { usePreferences } from '../../context/preferences';
import { Badge } from '../ui/Badge';

interface ProductCardProps {
  product: Product;
  onQuickAdd?: (product: Product) => void;
  tableToken?: string | null;
}

export function ProductCard({ product, onQuickAdd, tableToken }: ProductCardProps): JSX.Element {
  const [added, setAdded] = useState(false);
  const { restaurant } = useRestaurantSession();
  const { t } = usePreferences();
  const locale = restaurant?.default_locale ?? 'en';
  const image = product.images?.find((item) => item.is_primary) ?? product.images?.[0] ?? null;

  return (
    <div className="group overflow-hidden rounded-2xl border border-ink-200/40 bg-ink-100/60 backdrop-blur-xl transition-all duration-300 hover:border-ink-200/60 hover:shadow-lg hover:shadow-black/10">
      <Link to={`/r/${restaurant?.slug ?? ''}/products/${product.slug}${tableToken ? `?table=${tableToken}` : ''}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-ink-200 to-ink-300">
          {image ? (
            <img src={image.url ?? `/storage/${image.path}`} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#95122C]/20 via-[#FF9408]/10 to-[#F3500A]/10">
              <ImageOff size={28} className="text-ink-500" />
            </div>
          )}
          {image && <div className="absolute inset-0 bg-gradient-to-t from-ink-50/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />}
          {product.is_featured ? (
            <Badge tone="brand" className="absolute left-3 top-3 border-0 bg-gradient-to-r from-[#FF9408] to-[#95122C] text-white">
              <Flame size={12} className="mr-1" />
              {t('featured')}
            </Badge>
          ) : null}
        </div>
      </Link>

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-ink-950 truncate">{product.name}</h3>
            <p className="mt-1 line-clamp-2 text-sm leading-6 text-ink-600">{product.description || t('preparedFresh')}</p>
          </div>
          <p className="shrink-0 bg-gradient-to-r from-[#FF9408] via-[#F3500A] to-[#95122C] bg-clip-text text-transparent text-sm font-bold">
            {formatMoney(product.price, locale)}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1 text-xs text-ink-500">
            <Clock3 size={13} />
            {product.prep_time_minutes ?? 0} {t('minPrep')}
          </span>
          <button
            type="button"
            onClick={() => {
              onQuickAdd?.(product);
              setAdded(true);
              window.setTimeout(() => setAdded(false), 900);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#FF9408] via-[#F3500A] to-[#95122C] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#F3500A]/20 transition-all duration-200 hover:shadow-md hover:shadow-[#FF9408]/30 hover:brightness-110 active:scale-95 ${added ? 'vexo-add-success' : ''}`}
          >
            {added ? <Check size={14} /> : <Plus size={14} />}
            {added ? t('addedToCart') : t('addToCart')}
          </button>
        </div>
      </div>
    </div>
  );
}
