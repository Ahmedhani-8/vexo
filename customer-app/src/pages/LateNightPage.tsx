import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MoonStar, ShoppingBag } from 'lucide-react';
import { getPublicLateNightDeals } from '../lib/api';
import type { PublicLateNightDeal } from '../lib/types';
import { formatMoney } from '../lib/format';
import { useCart } from '../context/cart';
import { usePreferences } from '../context/preferences';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';

export function LateNightPage(): JSX.Element {
  const { addItem, itemCount } = useCart();
  const { locale, t } = usePreferences();
  const [deals, setDeals] = useState<PublicLateNightDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getPublicLateNightDeals()
      .then(setDeals)
      .catch(() => setError('تعذر تحميل وجبات جوع آخر الليل.'))
      .finally(() => setLoading(false));
  }, []);

  const addDeal = (deal: PublicLateNightDeal) => {
    if (!deal.product_name || deal.discounted_price === null) return;
    addItem({
      lateNightDealId: deal.id,
      kind: 'product',
      name: deal.product_name,
      slug: `late-night-${deal.id}`,
      categoryId: 0,
      price: Number(deal.discounted_price),
      imageUrl: deal.image_url,
      maxQuantity: deal.remaining_quantity,
      restaurantSlug: deal.restaurant_slug,
      restaurantName: deal.restaurant_name,
    });
  };

  return (
    <div className="page-shell space-y-6 py-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-brand-500/30 bg-brand p-6 text-white shadow-[0_20px_60px_rgba(149,18,44,0.2)] sm:p-8">
        <div className="absolute -end-10 -top-16 h-48 w-48 rounded-full bg-white/15 blur-3xl" />
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-[0.3em] text-white/75">PRESTIGE</p>
            <h1 className="mt-2 text-3xl font-bold">جوع آخر الليل</h1>
            <p className="mt-2 text-sm text-white/70">{t('lateNightChooseMeals')}</p>
          </div>
          <MoonStar className="relative text-white/85" size={40} />
        </div>
      </section>

      {loading ? <div className="flex justify-center py-16"><Spinner /></div> : null}
      {error ? <ErrorState description={error} onRetry={() => window.location.reload()} /> : null}
      {!loading && !error && deals.length === 0 ? <p className="py-12 text-center text-ink-600">لا توجد وجبات متاحة حاليًا.</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {deals.map((deal) => (
          <Card key={deal.id} className="group overflow-hidden p-3 transition hover:-translate-y-1 hover:border-brand-500/60 hover:shadow-xl">
            {deal.image_url ? <img src={deal.image_url} alt={deal.product_name ?? ''} className="h-48 w-full rounded-2xl object-cover transition duration-300 group-hover:scale-[1.02]" /> : <div className="h-48 rounded-2xl bg-ink-100" />}
            <p className="mt-4 text-xs font-semibold text-brand-600">{deal.restaurant_name}</p>
            <h2 className="mt-1 text-lg font-bold text-ink-950">{deal.product_name}</h2>
            {deal.product_description ? <p className="mt-1 line-clamp-2 text-sm text-ink-600">{deal.product_description}</p> : null}
            <div className="mt-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-ink-500 line-through">{formatMoney(deal.original_price ?? 0, locale)}</span>
                  <span className="rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white">
                    -{deal.discount_percentage}% {t('lateNightDiscount')}
                  </span>
                </div>
                <strong className="mt-1 block text-lg text-brand-600">{formatMoney(deal.discounted_price ?? 0, locale)}</strong>
              </div>
              <Button onClick={() => addDeal(deal)}>أضف للسلة</Button>
            </div>
          </Card>
        ))}
      </div>
      {itemCount > 0 ? (
        <div className="sticky bottom-4 flex justify-center">
          <Link to="/late-night/cart"><Button className="gap-2 px-6"><ShoppingBag size={17} /> السلة ({itemCount})</Button></Link>
        </div>
      ) : null}
    </div>
  );
}
