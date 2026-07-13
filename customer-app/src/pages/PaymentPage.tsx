import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { LoaderCircle, CreditCard } from 'lucide-react';
import { ApiError, confirmPayment, getOrder, initializePayment } from '../lib/api';
import type { Order, Payment } from '../lib/types';
import { useRestaurantSession } from '../context/restaurant-session';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { formatMoney } from '../lib/format';

export function PaymentPage(): JSX.Element {
  const { slug, orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { restaurant } = useRestaurantSession();
  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentSlug = slug ?? restaurant?.slug ?? null;
  const tableToken = searchParams.get('table');

  useEffect(() => {
    const load = async () => {
      if (! currentSlug || ! orderNumber) {
        setError('Order not found.');
        setLoading(false);
        return;
      }

      try {
        const orderResponse = await getOrder(currentSlug, orderNumber);
        setOrder(orderResponse);
        const initialized = await initializePayment(currentSlug, orderNumber, 'mock', { metadata: tableToken ? { table_token: tableToken } : undefined });
        setPayment(initialized);
      } catch (loadError) {
        setError(loadError instanceof ApiError ? loadError.message : 'Unable to load payment screen.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [currentSlug, orderNumber, tableToken]);

  const handleConfirm = async () => {
    if (! currentSlug || ! orderNumber) {
      return;
    }

    try {
      setProcessing(true);
      const confirmed = await confirmPayment(currentSlug, orderNumber, 'mock', { reference: payment?.provider_reference ?? undefined });
      setPayment(confirmed);
      navigate(`/r/${currentSlug}/orders/${orderNumber}/success${tableToken ? `?table=${tableToken}` : ''}`);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Unable to confirm payment.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="page-shell flex min-h-[70vh] items-center justify-center"><Spinner /></div>;
  }

  if (error || ! order || ! payment) {
    return <div className="page-shell py-10"><ErrorState description={error ?? 'Unable to start payment.'} onRetry={() => window.location.reload()} /></div>;
  }

  const currency = restaurant?.currency ?? 'USD';
  const locale = restaurant?.default_locale ?? 'en';

  return (
    <div className="page-shell grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card className="p-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-brand-700">
          <CreditCard size={12} /> Mock payment
        </div>
        <h1 className="mt-5 text-3xl font-semibold text-ink-950">Complete payment</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-600">
          This is the production-safe mock payment layer. Jawwal Pay can be added later through the same provider interface without changing the order flow.
        </p>

        <div className="mt-6 rounded-[1.75rem] bg-ink-950 px-6 py-5 text-white">
          <p className="text-xs uppercase tracking-[0.24em] text-white/60">Order</p>
          <p className="mt-2 text-xl font-semibold">#{order.order_number}</p>
          <p className="mt-1 text-sm text-white/70">Total {formatMoney(order.total, currency, locale)}</p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-ink-50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-ink-500">Payment status</p>
            <p className="mt-1 text-lg font-semibold text-ink-950">{payment.status}</p>
          </div>
          <div className="rounded-2xl bg-ink-50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-ink-500">Provider</p>
            <p className="mt-1 text-lg font-semibold text-ink-950">{payment.provider}</p>
          </div>
        </div>

        <Button fullWidth className="mt-6 gap-2" onClick={handleConfirm} disabled={processing || payment.status === 'paid'}>
          {processing ? <LoaderCircle size={16} className="animate-spin" /> : null}
          {payment.status === 'paid' ? 'Payment completed' : 'Pay now'}
        </Button>
      </Card>

      <Card className="h-fit p-5">
        <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Order details</p>
        <div className="mt-4 space-y-3 text-sm text-ink-700">
          {order.items?.map((item) => (
            <div key={`${item.product_id}-${item.product_name_snapshot}`} className="flex justify-between gap-3">
              <span>{item.product_name_snapshot} × {item.quantity}</span>
              <span className="font-semibold text-ink-950">{formatMoney(item.line_total, currency, locale)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-ink-100 pt-3 text-base">
            <span>Total</span>
            <span className="font-bold">{formatMoney(order.total, currency, locale)}</span>
          </div>
        </div>
        <Link to={`/r/${currentSlug}/orders/${orderNumber}/status${tableToken ? `?table=${tableToken}` : ''}`}>
          <Button variant="secondary" fullWidth className="mt-5">View order status</Button>
        </Link>
      </Card>
    </div>
  );
}
