import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Clock3, CheckCircle2, ChefHat, PartyPopper, ClipboardCheck } from 'lucide-react';
import { ApiError, getOrder } from '../lib/api';
import type { Order } from '../lib/types';
import { useRestaurantSession } from '../context/restaurant-session';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { formatMoney } from '../lib/format';

const POLL_INTERVAL_MS = 5000;

export function OrderStatusPage(): JSX.Element {
  const { slug, orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const { restaurant } = useRestaurantSession();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const currentSlug = slug ?? restaurant?.slug ?? null;
  const tableToken = searchParams.get('table');

  useEffect(() => {
    let mounted = true;
    let timer: number | undefined;

    const load = async () => {
      if (! currentSlug || ! orderNumber) {
        if (mounted) {
          setError('Order not found.');
          setLoading(false);
        }
        return;
      }

      try {
        const response = await getOrder(currentSlug, orderNumber);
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
  }, [currentSlug, orderNumber, refreshKey]);

  if (loading) {
    return <div className="page-shell flex min-h-[70vh] items-center justify-center"><Spinner /></div>;
  }

  if (error || ! order) {
    return <div className="page-shell py-10"><ErrorState description={error ?? 'Unable to load order status.'} onRetry={() => window.location.reload()} /></div>;
  }

  const currency = restaurant?.currency ?? 'USD';
  const locale = restaurant?.default_locale ?? 'en';
  const isCancelled = order.order_status === 'cancelled';
  const steps = [
    { key: 'pending', label: 'Order Received', icon: Clock3 },
    { key: 'confirmed', label: 'Confirmed', icon: ClipboardCheck },
    { key: 'preparing', label: 'Preparing', icon: ChefHat },
    { key: 'ready', label: 'Ready', icon: PartyPopper },
    { key: 'completed', label: 'Completed', icon: CheckCircle2 },
  ];

  const currentIndex = isCancelled ? -1 : steps.findIndex((step) => step.key === order.order_status);

  return (
    <div className="page-shell space-y-6">
      <Card className="p-6">
        <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Live status</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink-950">Order #{order.order_number}</h1>
        <p className="mt-2 text-sm text-ink-600">We poll the backend for status changes until realtime is added later.</p>

        {isCancelled ? (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700">
            This order has been cancelled.
          </div>
        ) : order.estimated_preparation_time && order.order_status !== 'completed' ? (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-800">
            <Clock3 size={14} />
            Estimated prep time: {order.estimated_preparation_time} min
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
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Order items</p>
          <div className="mt-4 space-y-3">
            {order.items?.map((item) => (
              <div key={`${item.product_id}-${item.product_name_snapshot}`} className="flex items-center justify-between gap-3 rounded-2xl bg-ink-50 px-4 py-3">
                <div>
                  <p className="font-semibold text-ink-950">{item.product_name_snapshot}</p>
                  <p className="text-sm text-ink-600">Qty {item.quantity}</p>
                </div>
                <span className="font-semibold text-ink-950">{formatMoney(item.line_total, currency, locale)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="h-fit p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Summary</p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-ink-600">Payment</span><span className="font-semibold">{order.payment_status}</span></div>
            <div className="flex justify-between"><span className="text-ink-600">Order status</span><span className="font-semibold">{order.order_status}</span></div>
            <div className="flex justify-between border-t border-ink-100 pt-3 text-base"><span>Total</span><span className="font-bold">{formatMoney(order.total, currency, locale)}</span></div>
          </div>
          <div className="mt-5 flex flex-col gap-3">
            <Button variant="secondary" fullWidth onClick={() => setRefreshKey((k) => k + 1)}>
              Refresh now
            </Button>
            <Link to={`/r/${currentSlug}${tableToken ? `?table=${tableToken}` : ''}`}>
              <Button fullWidth>Back to menu</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
