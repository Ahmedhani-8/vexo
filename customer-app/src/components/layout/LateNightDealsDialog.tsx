import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { getLateNightDeals } from '../../lib/api';
import type { LateNightDeal } from '../../lib/types';
import { usePreferences } from '../../context/preferences';
import { useRestaurantSession } from '../../context/restaurant-session';
import { useCart } from '../../context/cart';
import { formatMoney } from '../../lib/format';
import { Button } from '../ui/Button';

export function LateNightDealsDialog({ trigger }: { trigger: (open: () => void) => ReactNode }): JSX.Element | null {
  const { restaurant } = useRestaurantSession();
  const { addItem } = useCart();
  const { t } = usePreferences();
  const [open, setOpen] = useState(false);
  const [deals, setDeals] = useState<LateNightDeal[]>([]);
  const [loading, setLoading] = useState(false);
  const [addedDealIds, setAddedDealIds] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    if (!open || !restaurant || loading) return;
    setLoading(true);
    setDeals([]);
    setAddedDealIds(new Set());
    void getLateNightDeals(restaurant.slug)
      .then(setDeals)
      .finally(() => setLoading(false));
  }, [open, restaurant]);

  if (!restaurant) return null;

  const addDeal = (deal: LateNightDeal) => {
    if (addedDealIds.has(deal.id)) return;
    addItem({
      lateNightDealId: deal.id,
      kind: 'product',
      name: deal.product_name,
      slug: `late-night-${deal.id}`,
      categoryId: 0,
      price: Number(deal.discounted_price),
      imageUrl: deal.image_url,
      maxQuantity: deal.remaining_quantity,
    });
    setAddedDealIds((current) => new Set(current).add(deal.id));
  };

  return <>
    {trigger(() => setOpen(true))}
    {open ? <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/55 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label={t('lateNightDeals')}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[1.75rem] bg-[#180e13] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div><h2 className="text-xl font-bold text-white">{t('lateNightDeals')}</h2></div>
          <button type="button" aria-label={t('close')} onClick={() => setOpen(false)} className="rounded-full p-2 text-white/60 hover:bg-white/10"><X size={20} /></button>
        </div>
        {loading ? <p className="mt-6 rounded-xl bg-white/10 p-4 text-sm text-white/75">{t('loading')}</p> : null}
        {!loading && deals.length === 0 ? <p className="mt-6 rounded-xl bg-white/10 p-4 text-sm text-white/75">{t('lateNightEmpty')}</p> : null}
        {deals.length > 0 ? <div className="mt-5 grid grid-cols-2 gap-4">{deals.map((item) => <div key={item.id} className="rounded-2xl border p-3 text-center" style={{ borderColor: `${restaurant.primary_color ?? '#FF9408'}80`, backgroundColor: `${restaurant.primary_color ?? '#FF9408'}18` }}>
          <div className="relative mx-auto h-[82px] w-[82px]">
            <div className="h-full w-full overflow-hidden rounded-full border-2 bg-black/20 p-1" style={{ borderColor: restaurant.primary_color ?? '#FF9408' }}>
              {item.image_url ? <img className="h-full w-full rounded-full object-cover" src={item.image_url} alt={item.product_name} /> : <div className="h-full w-full rounded-full bg-white/10" />}
            </div>
            <span className="absolute -end-3 bottom-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: restaurant.primary_color ?? '#FF9408' }}>-{item.discount_percentage}%</span>
          </div>
          <div className="mt-3 flex items-center justify-center gap-2"><span className="text-xs text-white/45 line-through">{formatMoney(item.original_price, restaurant.default_locale)}</span><strong className="text-sm text-white">{formatMoney(item.discounted_price, restaurant.default_locale)}</strong></div>
          <p className="mt-1 truncate text-sm font-bold text-white">{item.product_name}</p>
          <p className="mt-1 text-[10px] text-white/50">{item.remaining_quantity} {t('available')}</p>
          <div className="mt-3">{addedDealIds.has(item.id) ? <p className="text-xs font-semibold text-emerald-300">{t('lateNightAdded')}</p> : <Button fullWidth className="rounded-xl" onClick={() => addDeal(item)}>{t('lateNightAdd')}</Button>}</div>
        </div>)}</div> : null}
        <button type="button" className="mt-4 w-full text-sm font-semibold text-white/60 hover:text-white" onClick={() => setOpen(false)}>{t('close')}</button>
      </div>
    </div> : null}
  </>;
}
