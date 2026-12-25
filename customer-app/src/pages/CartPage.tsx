import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Trash2, ShoppingBag } from 'lucide-react';
import { cartItemKey, useCart } from '../context/cart';
import { useRestaurantSession } from '../context/restaurant-session';
import { usePreferences } from '../context/preferences';
import { formatMoney } from '../lib/format';
import { emptyCartDestination } from '../lib/cart-navigation';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { QuantityStepper } from '../components/layout/QuantityStepper';
import { EmptyState } from '../components/ui/EmptyState';
import { SectionHeading } from '../components/layout/SectionHeading';

export function CartPage(): JSX.Element {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const lateNightCart = window.location.pathname.startsWith('/late-night');
  const homeProjectCart = window.location.pathname.startsWith('/home-project');
  const { restaurant, table, tableToken } = useRestaurantSession();
  const { t } = usePreferences();
  const { items, subtotal, updateQuantity, updateItemNotes, removeItem } = useCart();
  const currentSlug = slug ?? restaurant?.slug ?? items[0]?.restaurantSlug;
  const locale = restaurant?.default_locale ?? 'en';
  const checkoutQuery = searchParams.get('late_night') === '1'
    ? '?late_night=1'
    : tableToken
      ? `?table=${tableToken}`
      : '';

  if (! currentSlug && !lateNightCart && !homeProjectCart) {
    return <div className="page-shell py-10"><EmptyState title={t('noRestaurantSelected')} description={t('scanQrToStart')} /></div>;
  }

  if (items.length === 0) {
    return (
      <div className="page-shell py-10">
        <EmptyState
          title={t('emptyCartTitle')}
          description={t('emptyCartDesc')}
          actionLabel={t('backToMenu')}
          onAction={() => navigate(
            lateNightCart
              ? '/late-night'
              : homeProjectCart
                ? '/home-project'
                : emptyCartDestination(currentSlug, tableToken)
          )}
          icon={<ShoppingBag />}
        />
      </div>
    );
  }

  return (
    <div className="page-shell space-y-6">
      <SectionHeading
        eyebrow={t('cart')}
        title={t('reviewSelection')}
        description={lateNightCart || homeProjectCart ? 'طلبك يصل مباشرة إلى الديليفري' : table ? `${t('table')} ${table.table_number} • ${restaurant?.name}` : restaurant?.name ?? t('restaurant')}
        action={<Link to={lateNightCart ? '/late-night/payment' : homeProjectCart ? '/home-project/payment' : `/r/${currentSlug}/payment${checkoutQuery}`}><Button>{t('continueToCheckout')}</Button></Link>}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={cartItemKey(item)} className="p-4">
              <div className="flex gap-4">
                {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-24 w-24 rounded-2xl object-cover" /> : <div className="h-24 w-24 rounded-2xl bg-ink-100" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-ink-950">{item.name}</h3>
                      <p className="text-sm text-ink-600">{formatMoney(item.price, locale)}</p>
                      {item.contents ? <p className="mt-1 text-xs text-ink-500">{item.contents}</p> : null}
                    </div>
                    <button type="button" onClick={() => removeItem(cartItemKey(item))} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-600">
                      <Trash2 size={15} /> {t('remove')}
                    </button>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <QuantityStepper value={item.quantity} max={item.maxQuantity} onChange={(nextValue) => updateQuantity(cartItemKey(item), nextValue)} />
                    <p className="text-lg font-bold text-ink-950">{formatMoney(item.price * item.quantity, locale)}</p>
                  </div>
                  <input
                    type="text"
                    value={item.notes ?? ''}
                    onChange={(e) => updateItemNotes(cartItemKey(item), e.target.value)}
                    placeholder={t('addNotesPlaceholder')}
                    className="mt-3 w-full rounded-xl border border-ink-200 bg-ink-50 px-3 py-2 text-xs text-ink-950 outline-none transition placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="h-fit p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">{t('orderSummary')}</p>
          <div className="mt-4 space-y-3 text-sm text-ink-700">
            <div className="flex items-center justify-between">
              <span>{t('subtotal')}</span>
              <span className="font-semibold text-ink-950">{formatMoney(subtotal, locale)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>{t('taxes')}</span>
              <span className="font-semibold text-ink-950">{t('calculatedAtCheckout')}</span>
            </div>
          </div>
          <Link to={lateNightCart ? '/late-night/payment' : homeProjectCart ? '/home-project/payment' : `/r/${currentSlug}/payment${checkoutQuery}`}>
            <Button fullWidth className="mt-5">{t('continue')}</Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
