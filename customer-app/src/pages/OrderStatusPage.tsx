import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Clock3, CheckCircle2, ChefHat, PartyPopper, ClipboardCheck, Bike, Truck } from 'lucide-react';
import { ApiError, getHomeProjectOrder, getOrder } from '../lib/api';
import type { Order } from '../lib/types';
import { useRestaurantSession } from '../context/restaurant-session';
import { usePreferences, type CopyKey } from '../context/preferences';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { formatMoney } from '../lib/format';
import { orderStatusLabel, paymentStatusLabel, orderTypeLabel } from '../lib/status-labels';
import { progressStep, deliveryProgressOrder, isRejectedStep } from '../lib/order-progress';

const POLL_INTERVAL_MS = 5000;

export function OrderStatusPage(): JSX.Element {
  const { slug, orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const { restaurant } = useRestaurantSession();
  const { t } = usePreferences();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const currentSlug = slug ?? searchParams.get('restaurant') ?? restaurant?.slug ?? null;
  const homeProjectRoute = window.location.pathname.startsWith('/home-project');
  const lateNightRoute = window.location.pathname.startsWith('/late-night');
  const requestedOrderNumber = orderNumber;
  const tableToken = searchParams.get('table');

  useEffect(() => {
    let mounted = true;
    let timer: number | undefined;

    const load = async () => {
      if ((!homeProjectRoute && !currentSlug) || !requestedOrderNumber) {
        if (mounted) {
          setError('Order not found.');
          setLoading(false);
        }
        return;
      }

      try {
        const response = homeProjectRoute
          ? await getHomeProjectOrder(requestedOrderNumber)
          : await getOrder(currentSlug ?? '', requestedOrderNumber);
        if (mounted) {
          setOrder(response);
          setError(null);
          setLoading(false);
        }
      } catch (loadError) {
        if (mounted) {
          setError(loadError instanceof ApiError ? loadError.message : 'Unable to load order status.');
          setLoading(false);
        }
      }
    };

    void load();
    timer = window.setInterval(() => {
      void load();
    }, POLL_INTERVAL_MS);

    return () => {
      mounted = false;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [currentSlug, requestedOrderNumber, homeProjectRoute, refreshKey]);

  if (loading) {
    return <div className="page-shell flex min-h-[70vh] items-center justify-center"><Spinner /></div>;
  }

  if (error || ! order) {
    return <div className="page-shell py-10"><ErrorState description={error ?? 'Unable to load order status.'} onRetry={() => window.location.reload()} /></div>;
  }

  const locale = restaurant?.default_locale ?? 'en';
  const isDelivery = order.order_type === 'delivery';

  return (
    <div className="page-shell space-y-6">
      <Card className="p-6">
        <p className="text-xs uppercase tracking-[0.24em] text-ink-500">{t('liveStatus')}</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink-950">{t('order')} #{order.order_number}</h1>
        <p className="mt-2 text-sm text-ink-600">We poll the backend for status changes until realtime is added later.</p>

        {! isDelivery && <KitchenTracker order={order} t={t} />}
        {isDelivery && <DeliveryTracker order={order} t={t} />}
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">{t('orderItems')}</p>
          <div className="mt-4 space-y-3">
            {order.items?.map((item) => (
              <div key={`${item.product_id}-${item.product_name_snapshot}`} className="flex items-center justify-between gap-3 rounded-2xl bg-ink-50 px-4 py-3">
                <div>
                  <p className="font-semibold text-ink-950">{item.product_name_snapshot}</p>
                  <p className="text-sm text-ink-600">{t('qty')} {item.quantity}</p>
                </div>
                <span className="font-semibold text-ink-950">{formatMoney(item.line_total, locale)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="h-fit p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">{t('summary')}</p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-ink-600">{t('orderStatusLabel')}</span><span className="font-semibold">{orderStatusLabel(t, order.order_status)}</span></div>
            <div className="flex justify-between"><span className="text-ink-600">{t('payment')}</span><span className="font-semibold">{paymentStatusLabel(t, order.payment_status)}</span></div>
            {order.order_type && (
              <div className="flex justify-between"><span className="text-ink-600">{t('orderTypeLabel')}</span><span className="font-semibold">{orderTypeLabel(t, order.order_type)}</span></div>
            )}
            <div className="flex justify-between border-t border-ink-100 pt-3 text-base"><span>{t('total')}</span><span className="font-bold">{formatMoney(order.total, locale)}</span></div>
          </div>
          <div className="mt-5 flex flex-col gap-3">
            <Button variant="secondary" fullWidth onClick={() => setRefreshKey((k) => k + 1)}>
              {t('refreshNow')}
            </Button>
            <Link to={homeProjectRoute ? '/home-project' : lateNightRoute ? '/late-night' : `/r/${currentSlug}${tableToken ? `?table=${tableToken}` : ''}`}>
              <Button fullWidth>{t('backToMenu')}</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

function KitchenTracker({ order, t }: { order: Order; t: (key: CopyKey) => string }): JSX.Element {
  const isCancelled = order.order_status === 'cancelled';
  const steps = [
    { key: 'pending', label: t('orderReceivedStep'), icon: Clock3 },
    { key: 'confirmed', label: t('confirmed'), icon: ClipboardCheck },
    { key: 'preparing', label: t('preparing'), icon: ChefHat },
    { key: 'ready', label: t('ready'), icon: PartyPopper },
    { key: 'completed', label: t('completed'), icon: CheckCircle2 },
  ];

  const currentIndex = isCancelled ? -1 : steps.findIndex((step) => step.key === order.order_status);

  return (
    <>
      {isCancelled ? (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700">
          {t('cancelledNotice')}
        </div>
      ) : order.estimated_preparation_time && order.order_status !== 'completed' ? (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-800">
          <Clock3 size={14} />
          {t('estimatedPrepTime')}: {order.estimated_preparation_time} {t('min')}
        </div>
      ) : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-5">
        {steps.map((step, index) => {
          const active = index <= currentIndex;
          const Icon = step.icon;
          return (
            <div key={step.key} className={`rounded-2xl p-4 ${active ? 'bg-brand-50 text-brand-800' : 'bg-ink-50 text-ink-500'}`}>
              <Icon size={18} />
              <p className="mt-2 text-sm font-semibold">{step.label}</p>
            </div>
          );
        })}
      </div>
    </>
  );
}

const DELIVERY_STEP_ICONS: Record<string, typeof Clock3> = {
  received: Clock3,
  on_the_way: Truck,
  delivered: CheckCircle2,
};

function DeliveryTracker({ order, t }: { order: Order; t: (key: CopyKey) => string }): JSX.Element {
  const step = progressStep(order);
  const rejected = isRejectedStep(step);
  const currentIndex = rejected ? -1 : deliveryProgressOrder.indexOf(step);

  return (
    <>
      {rejected ? (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700">
          {t('deliveryPublicRejected')}
        </div>
      ) : order.estimated_preparation_time && step === 'received' ? (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-800">
          <Clock3 size={14} />
          {t('estimatedPrepTime')}: {order.estimated_preparation_time} {t('min')}
        </div>
      ) : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {deliveryProgressOrder.map((stepKey, index) => {
          const active = ! rejected && index <= currentIndex;
          const Icon = DELIVERY_STEP_ICONS[stepKey];
          const label = stepKey === 'received'
            ? t('deliveryPublicReceived')
            : stepKey === 'on_the_way'
              ? t('deliveryPublicOnTheWay')
              : t('deliveryPublicDelivered');
          return (
            <div key={stepKey} className={`rounded-2xl p-4 ${active ? 'bg-brand-50 text-brand-800' : 'bg-ink-50 text-ink-500'}`}>
              <Icon size={18} />
              <p className="mt-2 text-sm font-semibold">{label}</p>
            </div>
          );
        })}
      </div>

      {order.driver?.user && (
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-ink-100 pt-4 text-sm">
          <div className="flex items-center gap-2">
            <Bike size={16} className="text-brand-600" />
            <span className="font-semibold text-ink-950">{t('deliveryDriver')}:</span>
            <span className="text-ink-700">{order.driver.user.name}</span>
          </div>
        </div>
      )}
    </>
  );
}
