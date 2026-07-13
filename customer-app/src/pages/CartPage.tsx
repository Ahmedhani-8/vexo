import { Link, useParams } from 'react-router-dom';
import { Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/cart';
import { useRestaurantSession } from '../context/restaurant-session';
import { formatMoney } from '../lib/format';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { QuantityStepper } from '../components/layout/QuantityStepper';
import { EmptyState } from '../components/ui/EmptyState';
import { SectionHeading } from '../components/layout/SectionHeading';

export function CartPage(): JSX.Element {
  const { slug } = useParams();
  const { restaurant, table, tableToken } = useRestaurantSession();
  const { items, subtotal, updateQuantity, updateItemNotes, removeItem } = useCart();
  const currentSlug = slug ?? restaurant?.slug;
  const currency = restaurant?.currency ?? 'USD';
  const locale = restaurant?.default_locale ?? 'en';

  if (! currentSlug) {
    return <div className="page-shell py-10"><EmptyState title="No restaurant selected" description="Scan a QR code to start a restaurant session." /></div>;
  }

  if (items.length === 0) {
    return (
      <div className="page-shell py-10">
        <EmptyState
          title="Your cart is empty"
          description="Browse the menu and add your favorite items."
          actionLabel="Back to menu"
          onAction={() => window.history.back()}
          icon={<ShoppingBag />}
        />
      </div>
    );
  }

  return (
    <div className="page-shell space-y-6">
      <SectionHeading
        eyebrow="Cart"
        title="Review your selection"
        description={table ? `Table ${table.table_number} • ${restaurant?.name}` : restaurant?.name ?? 'Restaurant'}
        action={<Link to={`/r/${currentSlug}/checkout${tableToken ? `?table=${tableToken}` : ''}`}><Button>Continue to checkout</Button></Link>}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.productId} className="p-4">
              <div className="flex gap-4">
                {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-24 w-24 rounded-2xl object-cover" /> : <div className="h-24 w-24 rounded-2xl bg-ink-100" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-ink-950">{item.name}</h3>
                      <p className="text-sm text-ink-600">{formatMoney(item.price, currency, locale)}</p>
                    </div>
                    <button type="button" onClick={() => removeItem(item.productId)} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-600">
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <QuantityStepper value={item.quantity} onChange={(nextValue) => updateQuantity(item.productId, nextValue)} />
                    <p className="text-lg font-bold text-ink-950">{formatMoney(item.price * item.quantity, currency, locale)}</p>
                  </div>
                  <input
                    type="text"
                    value={item.notes ?? ''}
                    onChange={(e) => updateItemNotes(item.productId, e.target.value)}
                    placeholder="Add notes (e.g., no onions)"
                    className="mt-3 w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="h-fit p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-500">Order summary</p>
          <div className="mt-4 space-y-3 text-sm text-ink-700">
            <div className="flex items-center justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-ink-950">{formatMoney(subtotal, currency, locale)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Taxes</span>
              <span className="font-semibold text-ink-950">Calculated at checkout</span>
            </div>
          </div>
          <Link to={`/r/${currentSlug}/checkout${tableToken ? `?table=${tableToken}` : ''}`}>
            <Button fullWidth className="mt-5">Continue</Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
