import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, ArrowRightLeft, Globe2, MapPin } from 'lucide-react';
import { ReactNode } from 'react';
import { useCart } from '../../context/cart';
import { useRestaurantSession } from '../../context/restaurant-session';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps): JSX.Element {
  const { restaurant, table, tableToken, clearSession } = useRestaurantSession();
  const { itemCount } = useCart();
  const location = useLocation();

  const showChrome = location.pathname !== '/' && ! location.pathname.startsWith('/q/');

  if (! showChrome) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/70 bg-white/75 backdrop-blur-xl">
        <div className="page-shell flex items-center justify-between gap-3 py-4">
          <Link to={restaurant ? `/r/${restaurant.slug}${tableToken ? `?table=${tableToken}` : ''}` : '/'} className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink-950 text-white shadow-lg shadow-ink-950/10">
              <span className="text-sm font-bold">T</span>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.24em] text-ink-500">Tablio</p>
              <h1 className="text-base font-semibold text-ink-950">{restaurant?.name ?? 'Customer Ordering'}</h1>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {restaurant ? <Badge tone="brand" className="hidden sm:inline-flex">{restaurant.currency}</Badge> : null}
            {table ? (
              <Badge tone="neutral" className="hidden sm:inline-flex">
                <MapPin size={12} className="mr-1 rtl:ml-1 rtl:mr-0" />
                Table {table.table_number}
              </Badge>
            ) : null}
            <Link to={restaurant ? `/r/${restaurant.slug}/cart${tableToken ? `?table=${tableToken}` : ''}` : '/'}>
              <Button variant="secondary" className="relative gap-2">
                <ShoppingBag size={16} />
                Cart
                {itemCount > 0 ? (
                  <span className="ml-1 inline-flex min-w-6 items-center justify-center rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white">
                    {itemCount}
                  </span>
                ) : null}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>{children}</main>

      {restaurant ? (
        <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-30 px-4 sm:px-6 lg:px-8">
          <div className="page-shell pointer-events-auto flex justify-center">
            <Card className="flex w-full max-w-2xl items-center justify-between gap-3 px-4 py-3 shadow-2xl shadow-ink-950/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                  <Globe2 size={18} />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-ink-500">Session</p>
                  <p className="text-sm font-semibold text-ink-900">
                    {restaurant.name}
                    {table ? ` • Table ${table.table_number}` : ''}
                  </p>
                </div>
              </div>

              <button type="button" onClick={clearSession} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-500 transition hover:text-ink-950">
                <ArrowRightLeft size={16} />
                Reset
              </button>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
