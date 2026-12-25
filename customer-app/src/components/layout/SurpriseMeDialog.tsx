import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { getSurpriseRecommendation } from '../../lib/api';
import type { SurpriseRecommendation } from '../../lib/types';
import { usePreferences } from '../../context/preferences';
import { useRestaurantSession } from '../../context/restaurant-session';
import { useCart } from '../../context/cart';
import { formatMoney } from '../../lib/format';
import { Button } from '../ui/Button';

export function SurpriseMeDialog({ trigger }: { trigger: (open: () => void) => ReactNode }): JSX.Element | null {
  const { restaurant } = useRestaurantSession();
  const { addItem } = useCart();
  const { t, theme } = usePreferences();
  const isLight = theme === 'light';
  const [open, setOpen] = useState(false);
  const [offer, setOffer] = useState<SurpriseRecommendation['offer'] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!open || !restaurant || loading) return;

    setLoading(true);
    setError(false);
    setOffer(null);
    setAdded(false);
    void getSurpriseRecommendation(restaurant.slug)
      .then((recommendation) => setOffer(recommendation?.offer ?? null))
      .catch(() => {
        setOffer(null);
        setError(true);
      })
      .finally(() => setLoading(false));
  }, [open, restaurant]);

  if (!restaurant) return null;

  const addOffer = () => {
    if (!offer || added) return;

    addItem({
      offerId: offer.id,
      kind: 'offer',
      name: offer.name,
      slug: `offer-${offer.id}`,
      categoryId: 0,
      price: Number(offer.offer_price),
      contents: offer.items.map((item) => `${item.quantity} × ${item.product_name}`).join(' + '),
      imageUrl: offer.items[0]?.image_url ?? null,
    });
    setAdded(true);
  };

  return <>
    {trigger(() => setOpen(true))}
    {open ? <div className={`fixed inset-0 z-50 flex items-end justify-center p-3 backdrop-blur-md sm:items-center ${isLight ? 'bg-slate-900/35' : 'bg-slate-950/50'}`} role="dialog" aria-modal="true" aria-label={t('surpriseTitle')}>
      <div className={`max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[1.75rem] p-4 shadow-[0_28px_80px_rgba(0,0,0,0.42)] sm:p-5 ${isLight ? 'bg-white text-slate-900 ring-1 ring-slate-200' : 'bg-[#180e13] text-white'}`}>
        <div className="flex items-start justify-between gap-4">
          <div dir="rtl" className="text-right"><h2 className={`text-xl font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{`دع "${restaurant.name}" يفاجئك`}</h2><p className={`mt-1 text-sm ${isLight ? 'text-slate-500' : 'text-white/65'}`}>{'إليك عرضاً مختاراً من عروض فاجئني لهذا المطعم'}</p></div>
          <button type="button" aria-label={t('close')} onClick={() => setOpen(false)} className={`rounded-full p-2 ${isLight ? 'text-slate-500 hover:bg-slate-100' : 'text-white/60 hover:bg-white/10'}`}><X size={20} /></button>
        </div>
        {loading ? <p className={`mt-6 rounded-xl p-4 text-sm ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-white/10 text-white/75'}`}>{t('loading')}</p> : null}
        {error ? <p className={`mt-6 rounded-xl p-4 text-sm ${isLight ? 'bg-red-50 text-red-700' : 'bg-white/10 text-white/75'}`}>{t('surpriseError')}</p> : null}
        {!loading && !error && !offer ? <p className={`mt-6 rounded-xl p-4 text-sm ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-white/10 text-white/75'}`}>{t('surpriseEmpty')}</p> : null}
        {offer ? <div dir="rtl" className={`mt-5 overflow-hidden rounded-2xl border p-4 shadow-[0_14px_35px_rgba(0,0,0,0.22)] ${isLight ? 'text-slate-900' : 'text-white'}`} style={{ borderColor: `${restaurant.primary_color ?? '#FF9408'}80`, backgroundColor: isLight ? `${restaurant.primary_color ?? '#FF9408'}0D` : `${restaurant.primary_color ?? '#FF9408'}18` }}>
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            {offer.items.slice(0, 4).map((item) => (
              <div key={item.product_id} className="flex flex-col items-center text-center">
                <div className="relative">
                  <div className={`h-[76px] w-[76px] overflow-hidden rounded-full border-2 p-1 shadow-sm ${isLight ? 'bg-white' : 'bg-black/20'}`} style={{ borderColor: restaurant.primary_color ?? '#FF9408' }}>
                    {item.image_url ? <img className="h-full w-full rounded-full object-cover" src={item.image_url} alt={item.product_name} /> : <div className={`h-full w-full rounded-full ${isLight ? 'bg-slate-100' : 'bg-white/10'}`} />}
                  </div>
                  <span className="absolute -end-3 bottom-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: restaurant.primary_color ?? '#FF9408' }}>{formatMoney(item.unit_price, restaurant.default_locale)}</span>
                </div>
                <p className={`mt-2 max-w-[130px] truncate text-xs font-semibold ${isLight ? 'text-slate-800' : 'text-white'}`}>{item.product_name}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-white/15 pt-3 text-center">
            <p className={`text-xs font-medium ${isLight ? 'text-slate-500' : 'text-white/60'}`}>إجمالي العرض</p>
            <p className={`mt-0.5 text-2xl font-black tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>{formatMoney(offer.offer_price, restaurant.default_locale)}</p>
          </div>
          <div className="mt-3">
            {added ? <p className="text-center text-sm font-semibold text-emerald-700">{t('offerAdded')}</p> : <Button fullWidth className="rounded-xl shadow-[0_8px_18px_rgba(243,80,10,0.28)]" onClick={addOffer}>{t('addOfferToCart')}</Button>}
          </div>
        </div> : null}
        <button type="button" className={`mt-4 w-full text-sm font-semibold ${isLight ? 'text-slate-500 hover:text-slate-900' : 'text-white/60 hover:text-white'}`} onClick={() => setOpen(false)}>{t('close')}</button>
      </div>
    </div> : null}
  </>;
}
