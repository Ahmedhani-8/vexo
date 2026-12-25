import { ShoppingBag, Truck } from 'lucide-react';
import type { OrderType } from '../../lib/types';
import { useRestaurantSession } from '../../context/restaurant-session';
import { usePreferences } from '../../context/preferences';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { buildChoiceOrderingSession } from '../../lib/restaurant-session-routing';

export function OrderEntryGate({
  pickupEnabled: pickupOverride,
  deliveryEnabled: deliveryOverride,
}: {
  pickupEnabled?: boolean;
  deliveryEnabled?: boolean;
}): JSX.Element {
  const { restaurant, setSession } = useRestaurantSession();
  const { t } = usePreferences();
  const pickupEnabled = pickupOverride ?? (restaurant?.settings?.enable_takeaway !== false);
  const deliveryEnabled = deliveryOverride ?? (restaurant?.settings?.enable_delivery === true);

  const choose = (orderType: OrderType) => {
    setSession(buildChoiceOrderingSession(orderType === 'delivery' ? 'delivery' : 'takeaway'));
  };

  const cards = [
    pickupEnabled ? {
      key: 'pickup',
      icon: <ShoppingBag size={26} />,
      title: t('orderTypePickup'),
      description: t('pickupDesc'),
      onClick: () => choose('takeaway' as OrderType),
      className: 'bg-brand text-white',
      buttonVariant: 'primary' as const,
    } : null,
    deliveryEnabled ? {
      key: 'delivery',
      icon: <Truck size={26} />,
      title: t('orderTypeDelivery'),
      description: t('deliveryDesc'),
      onClick: () => choose('delivery' as OrderType),
      className: 'bg-brand text-white',
      buttonVariant: 'primary' as const,
    } : null,
  ].filter(Boolean) as Array<{
    key: string;
    icon: JSX.Element;
    title: string;
    description: string;
    onClick: () => void;
    className: string;
    buttonVariant: 'primary' | 'secondary';
  }>;

  return (
    <div className="page-shell space-y-6 py-8">
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
        {restaurant?.logo_url ? (
          <img src={restaurant.logo_url} alt={restaurant.name} className="h-16 w-16 rounded-2xl object-cover shadow-md" />
        ) : restaurant?.name ? (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand text-2xl font-bold text-white shadow-md">
            {restaurant.name.charAt(0)}
          </div>
        ) : null}
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-500">{restaurant?.name ?? t('restaurant')}</p>
          <h1 className="mt-1 text-3xl font-semibold text-ink-950">{t('chooseOrderType')}</h1>
          <p className="mt-2 text-sm text-ink-600">{t('orderEntrySubtitle')}</p>
        </div>
      </div>

      {cards.length > 0 ? (
        <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
          {cards.map((card) => (
            <Card key={card.key} className="p-6 text-center">
              <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${card.className}`}>
                {card.icon}
              </div>
              <h2 className="mt-4 text-xl font-semibold text-ink-950">{card.title}</h2>
              <p className="mt-2 text-sm leading-6 text-ink-600">{card.description}</p>
              <Button fullWidth className="mt-5" variant={card.buttonVariant} onClick={card.onClick}>
                {t('continue')}
              </Button>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="mx-auto max-w-3xl p-8 text-center">
          <h2 className="text-xl font-semibold text-ink-950">{t('onlineOrderingUnavailable')}</h2>
          <p className="mt-2 text-sm leading-6 text-ink-600">{t('onlineOrderingUnavailable')}</p>
        </Card>
      )}
    </div>
  );
}
