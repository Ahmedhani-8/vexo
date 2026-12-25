import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/cart';
import { useRestaurantSession } from '../../context/restaurant-session';
import { usePreferences } from '../../context/preferences';
import { formatMoney } from '../../lib/format';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

export function CartSummary(): JSX.Element | null {
  const { items, subtotal } = useCart();
  const { restaurant, tableToken } = useRestaurantSession();
  const { t } = usePreferences();

  if (! restaurant || items.length === 0) {
    return null;
  }

  return (
    <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-ink-500">{t('cart')}</p>
        <h3 className="text-lg font-semibold text-ink-950">{items.length} item{items.length === 1 ? '' : 's'} ready</h3>
        <p className="text-sm text-ink-600">{t('subtotal')} {formatMoney(subtotal, restaurant.default_locale)}</p>
      </div>
      <Link to={`/r/${restaurant.slug}/payment${tableToken ? `?table=${tableToken}` : ''}`}>
        <Button className="gap-2">
          <ShoppingCart size={16} />
          {t('checkout')}
        </Button>
      </Link>
    </Card>
  );
}
