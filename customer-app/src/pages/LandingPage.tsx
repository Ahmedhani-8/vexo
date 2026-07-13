import { Link } from 'react-router-dom';
import { QrCode, Sparkles } from 'lucide-react';
import { useRestaurantSession } from '../context/restaurant-session';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function LandingPage(): JSX.Element {
  const { restaurant, tableToken } = useRestaurantSession();

  return (
    <div className="page-shell flex min-h-screen items-center justify-center">
      <Card className="w-full max-w-2xl overflow-hidden">
        <div className="grid gap-0 md:grid-cols-[1.05fr_0.95fr]">
          <div className="bg-ink-950 px-6 py-10 text-white md:px-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-white/80">
              <Sparkles size={12} />
              QR Ordering
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight">Tablio</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/75">
              Scan the restaurant QR code to open the menu, choose items, and place an order from your table.
            </p>
          </div>
          <div className="flex flex-col justify-between gap-6 p-6 md:p-8">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-brand-100 text-brand-700">
                <QrCode size={28} />
              </div>
              <h2 className="mt-5 text-2xl font-semibold text-ink-950">Ready to order</h2>
              <p className="mt-2 text-sm leading-6 text-ink-600">
                Open a QR entry link or continue your last restaurant session if one exists.
              </p>
            </div>
            <div className="space-y-3">
              {restaurant ? (
                <Link to={`/r/${restaurant.slug}${tableToken ? `?table=${tableToken}` : ''}`}>
                  <Button fullWidth>Continue to {restaurant.name}</Button>
                </Link>
              ) : (
                <Button fullWidth disabled>
                  Scan a QR code to begin
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
