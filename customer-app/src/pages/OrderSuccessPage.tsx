import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ShoppingBag, Clock3 } from 'lucide-react';
import { ApiError, getHomeProjectOrder, getOrder } from '../lib/api';
import type { Order } from '../lib/types';
import { useRestaurantSession } from '../context/restaurant-session';
import { usePreferences } from '../context/preferences';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { formatMoney } from '../lib/format';
import { orderStatusLabel } from '../lib/status-labels';

export function OrderSuccessPage(): JSX.Element {
  const { slug, orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const { restaurant } = useRestaurantSession();
  const { t } = usePreferences();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentSlug = slug ?? searchParams.get('restaurant') ?? restaurant?.slug ?? null;
  const homeProjectRoute = window.location.pathname.startsWith('/home-project');
  const lateNightRoute = window.location.pathname.startsWith('/late-night');
  const requestedOrderNumber = orderNumber;
  const tableToken = searchParams.get('table');

  useEffect(() => {
    const load = async () => {
      if ((!homeProjectRoute && !currentSlug) || !requestedOrderNumber) {
        setError('Order not found.');
        setLoading(false);
        return;
      }

      try {
        const response = homeProjectRoute
          ? await getHomeProjectOrder(requestedOrderNumber)
          : await getOrder(currentSlug ?? '', requestedOrderNumber);
        setOrder(response);
      } catch (loadError) {
        setError(loadError instanceof ApiError ? loadError.message : 'Unable to load order.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [currentSlug, requestedOrderNumber, homeProjectRoute]);

  if (loading) {
    return <div className="page-shell flex min-h-[70vh] items-center justify-center"><Spinner /></div>;
  }

  if (error || ! order) {
    return <div className="page-shell py-10"><ErrorState description={error ?? 'Unable to load order success screen.'} /></div>;
  }

  const locale = restaurant?.default_locale ?? 'en';

  return (
    <div className="page-shell flex min-h-[70vh] items-center justify-center">
      <Card className="w-full max-w-2xl p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          <CheckCircle2 size={32} />
        </div>
        <h1 className="mt-5 text-3xl font-semibold text-ink-950">{t('paymentSuccessful')}</h1>
        <p className="mt-2 text-sm text-ink-600">{t('orderReceived')}</p>

        <div className="mt-6 rounded-[1.75rem] bg-ink-50 p-5 text-left">
          <div className="flex items-center justify-between text-sm">
            <span className="text-ink-500">{t('orderNumber')}</span>
            <span className="font-semibold text-ink-950">{order.order_number}</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-ink-500">{t('status')}</span>
            <span className="font-semibold text-ink-950">{orderStatusLabel(t, order.order_status)}</span>
          </div>
          {order.estimated_preparation_time ? (
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-ink-500">{t('estimatedPrepTime')}</span>
              <span className="font-semibold text-ink-950 inline-flex items-center gap-1"><Clock3 size={13} /> {order.estimated_preparation_time} {t('min')}</span>
            </div>
          ) : null}
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-ink-500">{t('total')}</span>
            <span className="font-semibold text-ink-950">{formatMoney(order.total, locale)}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to={homeProjectRoute || lateNightRoute
            ? `${homeProjectRoute ? '/home-project' : '/late-night'}/orders/${order.order_number}/status?restaurant=${encodeURIComponent(currentSlug ?? '')}`
            : `/r/${currentSlug}/orders/${order.order_number}/status${tableToken ? `?table=${tableToken}` : ''}`}>
            <Button variant="secondary">{t('trackOrder')}</Button>
          </Link>
          <Link to={homeProjectRoute ? '/home-project' : lateNightRoute ? '/late-night' : `/r/${currentSlug}${tableToken ? `?table=${tableToken}` : ''}`}>
            <Button className="gap-2">
              <ShoppingBag size={16} />
              {t('backToMenu')}
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
