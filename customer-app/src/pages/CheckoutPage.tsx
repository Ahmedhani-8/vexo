import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { LoaderCircle, Phone, User } from 'lucide-react';
import { ApiError, createOrder, previewCheckout } from '../lib/api';
import type { CartPreviewPayload } from '../lib/types';
import { useCart } from '../context/cart';
import { useRestaurantSession } from '../context/restaurant-session';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { SectionHeading } from '../components/layout/SectionHeading';
import { formatMoney } from '../lib/format';

export function CheckoutPage(): JSX.Element {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { restaurant, table, tableToken } = useRestaurantSession();
  const { items, clearCart } = useCart();
  const [phone, setPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<CartPreviewPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const currentSlug = slug ?? restaurant?.slug;
  const activeToken = searchParams.get('table') ?? tableToken;
  const currency = preview?.summary.currency ?? restaurant?.currency ?? 'USD';
  const locale = restaurant?.default_locale ?? 'en';

  if (! currentSlug) {
    return <div className="page-shell py-10"><ErrorState description="No restaurant session is active." /></div>;
  }

  if (items.length === 0) {
    return <div className="page-shell py-10"><ErrorState description="Your cart is empty. Add products before checkout." /></div>;
  }

  const payload = {
    phone,
    customer_name: customerName,
    table_token: activeToken ?? '',
    notes,
    items: items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
      notes: item.notes,
    })),
  };

  const handlePreview = async () => {
    try {
      setLoading(true);
      setError(null);
      if (! activeToken) {
        throw new Error('Missing table token. Please rescan the QR code.');
      }
      const data = await previewCheckout(currentSlug, payload);
      setPreview(data);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : (requestError as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrder = async () => {
    if (creating) {
      return;
    }
    if (! customerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    try {
      setCreating(true);
      setError(null);
      const order = await createOrder(currentSlug, payload);
      clearCart();
      navigate(`/r/${currentSlug}/orders/${order.order_number}/payment${activeToken ? `?table=${activeToken}` : ''}`);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Unable to create order.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="page-shell space-y-6">
      <SectionHeading
        eyebrow="Checkout"
        title="Confirm your table order"
        description={table ? `Table ${table.table_number} • ${restaurant?.name}` : restaurant?.name ?? 'Restaurant'}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-semibold text-ink-800">Your name *</span>
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 rtl:left-auto rtl:right-4" size={18} />
                <Input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Enter your name" className="pl-11 rtl:pr-11 rtl:pl-4" />
              </div>
            </label>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-ink-800">Phone number</span>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 rtl:left-auto rtl:right-4" size={18} />
                <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="05xxxxxxxx" className="pl-11 rtl:pr-11 rtl:pl-4" />
              </div>
            </label>
            <label className="space-y-2 sm:col-span-2">
              <span className="text-sm font-semibold text-ink-800">Order notes</span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={4}
                placeholder="Add any special instructions for the kitchen"
                className="w-full rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
            </label>
          </div>

          {error ? <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

          <div className="mt-5 flex flex-wrap gap-3">
            <Button type="button" variant="secondary" onClick={handlePreview} disabled={loading || ! phone || ! activeToken} className="gap-2">
              {loading ? <LoaderCircle size={16} className="animate-spin" /> : null}
              Preview checkout
            </Button>
            <Button type="button" onClick={handleCreateOrder} disabled={! preview || creating || ! phone || ! customerName.trim()} className="gap-2">
              {creating ? <LoaderCircle size={16} className="animate-spin" /> : null}
              Create order
            </Button>
          </div>
        </Card>

        <Card className="h-fit p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Summary</p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-ink-600">Items</span><span className="font-semibold">{items.length}</span></div>
            <div className="flex justify-between"><span className="text-ink-600">Subtotal</span><span className="font-semibold">{formatMoney(preview?.summary.subtotal ?? 0, currency, locale)}</span></div>
            <div className="flex justify-between"><span className="text-ink-600">Taxes</span><span className="font-semibold">{formatMoney(preview?.summary.tax ?? 0, currency, locale)}</span></div>
            <div className="flex justify-between"><span className="text-ink-600">Service charge</span><span className="font-semibold">{formatMoney(preview?.summary.service_charge ?? 0, currency, locale)}</span></div>
            <div className="flex justify-between border-t border-ink-100 pt-3 text-base"><span className="text-ink-900">Total</span><span className="font-bold">{formatMoney(preview?.summary.total ?? 0, currency, locale)}</span></div>
          </div>
        </Card>
      </div>

      {loading ? <div className="flex justify-center py-2"><Spinner /></div> : null}

      {preview ? (
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Checkout preview</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {preview.items.map((item) => (
              <div key={item.product_id} className="rounded-2xl bg-ink-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-ink-950">{item.product_name}</h4>
                    <p className="text-sm text-ink-600">Qty {item.quantity}</p>
                  </div>
                  <span className="text-sm font-semibold text-ink-950">{formatMoney(item.line_total, currency, locale)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
