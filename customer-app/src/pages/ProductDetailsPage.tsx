import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getProduct, ApiError } from '../lib/api';
import type { Product } from '../lib/types';
import { useRestaurantSession } from '../context/restaurant-session';
import { useCart } from '../context/cart';
import { usePreferences } from '../context/preferences';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { formatMoney } from '../lib/format';

export function ProductDetailsPage(): JSX.Element {
  const { slug, productSlug } = useParams();
  const { restaurant, tableToken } = useRestaurantSession();
  const { addItem } = useCart();
  const { t } = usePreferences();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (! slug || ! productSlug) {
        setError(t('productNotFound'));
        setLoading(false);
        return;
      }

      try {
        const details = await getProduct(slug, productSlug);
        setProduct(details);
      } catch (loadError) {
        setError(loadError instanceof ApiError ? loadError.message : 'Unable to load product details.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [productSlug, slug]);

  if (loading) {
    return <div className="page-shell flex min-h-[70vh] items-center justify-center"><Spinner /></div>;
  }

  if (error || ! product) {
    return <div className="page-shell py-10"><ErrorState description={error ?? 'Unable to load product.'} onRetry={() => window.location.reload()} /></div>;
  }

  const image = product.images?.find((item) => item.is_primary) ?? product.images?.[0] ?? null;
  const price = typeof product.price === 'string' ? Number.parseFloat(product.price) : product.price;
  const nextPath = `/r/${slug}${tableToken ? `?table=${tableToken}` : ''}`;

  return (
    <div className="page-shell">
      <Card className="overflow-hidden">
        <div className="grid gap-0 md:grid-cols-[1fr_1fr]">
          <div className="min-h-[280px] bg-ink-100">
            {image ? <img src={image.url ?? `/storage/${image.path}`} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-ink-400">{t('noImageAvailable')}</div>}
          </div>
          <div className="p-6 md:p-8">
            <Link to={nextPath} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-500">
              <ArrowLeft size={16} />
              {t('backToMenu')}
            </Link>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-brand-700">{restaurant?.name ?? t('restaurant')}</p>
            <h1 className="mt-2 text-3xl font-semibold text-ink-950">{product.name}</h1>
            <p className="mt-3 text-sm leading-6 text-ink-600">{product.description || t('preparedFresh')}</p>
            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-2xl font-bold text-ink-950">{formatMoney(price, restaurant?.default_locale ?? 'en')}</p>
              <div className="text-sm text-ink-500">{product.prep_time_minutes ?? 0} {t('minPrep')}</div>
            </div>
            <Button fullWidth className="mt-6" onClick={() => addItem({
              productId: product.id,
              name: product.name,
              slug: product.slug,
              categoryId: product.category_id,
              price,
              imageUrl: image?.url ?? null,
              quantity: 1,
            })}>
              {t('addToCart')}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
