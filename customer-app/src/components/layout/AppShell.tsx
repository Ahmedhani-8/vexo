import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, ArrowRightLeft, Globe2, MapPin, MoonStar, SunMedium, Languages, BellRing, LogIn } from 'lucide-react';
import { ReactNode } from 'react';
import { useCart } from '../../context/cart';
import { useRestaurantSession } from '../../context/restaurant-session';
import { usePreferences } from '../../context/preferences';
import { usePlatformBranding } from '../../hooks/use-platform-branding';
import { VexoMark } from '../ui/VexoLogo';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { restaurantMenuUrl } from '../../lib/cart-navigation';
import { callWaiter, getWaiterCall } from '../../lib/api';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps): JSX.Element {
  const { restaurant, table, tableToken, orderType, setSession } = useRestaurantSession();
  const { itemCount, clearCart, cartPulse, lastAddedItem } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, locale, setLocale, toggleTheme, t } = usePreferences();
  const [waiterCallPending, setWaiterCallPending] = useState(false);
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [waiterCallId, setWaiterCallId] = useState<number | null>(null);
  const [cartAnimation, setCartAnimation] = useState(false);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const branding = usePlatformBranding();
  const lateNightRoute = location.pathname.startsWith('/late-night');
  const homeProjectRoute = location.pathname.startsWith('/home-project');
  const dashboardLoginUrl = `${(import.meta.env.VITE_DASHBOARD_URL || (import.meta.env.DEV ? 'http://localhost:5175' : '')).replace(/\/$/, '')}/login`;
  const clearedEntryRef = useRef<string | null>(null);

  useEffect(() => {
    if (cartPulse === 0) return;
    setCartAnimation(true);
    setAddedNotice(lastAddedItem);
    const timer = window.setTimeout(() => setCartAnimation(false), 650);
    const noticeTimer = window.setTimeout(() => setAddedNotice(null), 1800);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(noticeTimer);
    };
  }, [cartPulse, lastAddedItem]);

  useEffect(() => {
    if (!restaurant || lateNightRoute || homeProjectRoute || !/^\/r\/[^/]+$/.test(location.pathname)) {
      return;
    }

    const entryKey = `${restaurant.slug}:${tableToken ?? 'public'}:${location.pathname}${location.search}`;
    if (clearedEntryRef.current === entryKey) {
      return;
    }

    clearedEntryRef.current = entryKey;
    clearCart();
  }, [clearCart, homeProjectRoute, lateNightRoute, location.pathname, location.search, restaurant, tableToken]);

  const resetToMenu = () => {
    if (lateNightRoute) {
      navigate('/late-night');
      return;
    }
    if (!restaurant) return;
    setSession({ entryChosen: true, orderType: orderType ?? (table ? 'dine_in' : null) });
    navigate(restaurantMenuUrl(restaurant.slug, tableToken));
  };

  const handleCallWaiter = async () => {
    if (!restaurant || !tableToken || waiterCallPending || waiterCalled) return;
    setWaiterCallPending(true);
    try {
      const call = await callWaiter(restaurant.slug, tableToken);
      setWaiterCallId(call.id);
      setWaiterCalled(true);
    } catch {
      window.alert(t('waiterCallFailed'));
    } finally {
      setWaiterCallPending(false);
    }
  };

  useEffect(() => {
    if (!restaurant || !tableToken || !waiterCallId) return;
    const timer = window.setInterval(() => {
      void getWaiterCall(restaurant.slug, waiterCallId, tableToken)
        .then((call) => {
          if (call.status === 'served') {
            setWaiterCalled(false);
            setWaiterCallId(null);
          }
        })
        .catch(() => undefined);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [restaurant, tableToken, waiterCallId]);

  const showChrome = location.pathname !== '/' && ! location.pathname.startsWith('/q/');

  if (! showChrome) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen">
      <header className="relative sticky top-0 z-20 glass-panel rounded-none border-x-0 border-t-0">
        <div className="page-shell flex items-center justify-between gap-3 py-4">
          <Link to={lateNightRoute ? '/late-night' : homeProjectRoute ? '/home-project' : restaurant ? `/r/${restaurant.slug}${tableToken ? `?table=${tableToken}` : ''}` : '/'} className="flex items-center gap-3">
            <VexoMark size="md" />
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.32em] text-ink-500">{branding.platform_name}</p>
              <h1 className="text-base font-semibold text-ink-950">{lateNightRoute ? 'جوع آخر الليل' : homeProjectRoute ? 'من البيت' : restaurant?.name ?? 'Customer Ordering'}</h1>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1 rounded-full border border-ink-200 bg-ink-50/80 p-1 sm:inline-flex">
              <button type="button" onClick={toggleTheme} className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold text-ink-950 transition hover:bg-ink-100" aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}>
                {theme === 'dark' ? <SunMedium size={14} /> : <MoonStar size={14} />}
                {theme === 'dark' ? t('lightMode') : t('darkMode')}
              </button>
              <button type="button" onClick={() => setLocale(locale === 'en' ? 'ar' : 'en')} className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold text-ink-950 transition hover:bg-ink-100" aria-label={t('language')}>
                <Languages size={14} />
                {locale === 'en' ? t('arabic') : t('english')}
              </button>
            </div>

            {restaurant ? <Badge tone="brand" className="hidden sm:inline-flex">ILS</Badge> : null}
            {table && !lateNightRoute && !homeProjectRoute ? (
              <Badge tone="neutral" className="hidden sm:inline-flex">
                <MapPin size={12} className="mr-1" />
                {t('table')} {table.table_number}
              </Badge>
            ) : null}
            <Link to={lateNightRoute ? '/late-night/cart' : homeProjectRoute ? '/home-project/cart' : restaurant ? `/r/${restaurant.slug}/cart${tableToken ? `?table=${tableToken}` : ''}` : '/'}>
              <Button variant="secondary" className={`relative gap-2 border-ink-200 bg-ink-50/80 text-ink-950 hover:bg-ink-100 ${cartAnimation ? 'vexo-cart-bounce' : ''}`}>
                <ShoppingBag size={16} />
                {t('cart')}
                {itemCount > 0 ? (
                  <span className="ml-1 inline-flex min-w-6 items-center justify-center rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">
                    {itemCount}
                  </span>
                ) : null}
              </Button>
            </Link>
            {addedNotice ? (
              <span className="vexo-cart-notice absolute end-3 top-full mt-2 max-w-48 rounded-xl bg-ink-950 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
                {addedNotice}
              </span>
            ) : null}
            {lateNightRoute || homeProjectRoute ? (
              <a href={dashboardLoginUrl}>
                <Button variant="secondary" className="hidden gap-2 border-ink-200 bg-ink-50/80 text-ink-950 hover:bg-ink-100 sm:inline-flex">
                  <LogIn size={16} />
                  تسجيل الدخول
                </Button>
              </a>
            ) : null}
            {tableToken && !lateNightRoute && !homeProjectRoute ? (
              <Button
                variant="secondary"
                className="gap-2 border-orange-300 text-white shadow-[0_4px_14px_rgba(249,115,22,0.3)] hover:brightness-110"
                style={{
                  borderColor: waiterCalled ? 'rgba(249, 115, 22, 0.45)' : '#fb923c',
                  background: waiterCalled
                    ? 'linear-gradient(135deg, rgba(249,115,22,0.35), rgba(245,158,11,0.25))'
                    : 'linear-gradient(135deg, #f97316, #ea580c)',
                }}
                onClick={() => void handleCallWaiter()}
                disabled={waiterCallPending || waiterCalled}
              >
                <BellRing size={16} />
                {waiterCalled ? t('waiterCalled') : t('callWaiter')}
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="pb-20">{children}</main>

      {restaurant && !lateNightRoute && !homeProjectRoute ? (
        <div className="pointer-events-none sticky bottom-0 left-0 right-0 z-20 px-2 pb-2 sm:px-6 sm:pb-4 lg:px-8">
          <div className="flex w-full justify-center">
            <Card className="pointer-events-auto flex w-full max-w-2xl items-center justify-between gap-2 px-3 py-2 shadow-lg sm:gap-3 sm:px-4 sm:py-3">
              <div className="flex items-center gap-3">
                <div className="hidden h-10 w-10 items-center justify-center rounded-2xl border border-ink-200 bg-ink-50/80 text-brand-500 sm:flex">
                  <Globe2 size={18} />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink-500 sm:text-xs sm:tracking-[0.24em]">{t('session')}</p>
                  <p className="max-w-[13rem] truncate text-xs font-semibold text-ink-950 sm:max-w-none sm:text-sm">
                    {restaurant.name}
                    {table ? ` • ${t('table')} ${table.table_number}` : ''}
                  </p>
                </div>
              </div>

              <button type="button" onClick={resetToMenu} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 transition hover:text-ink-950">
                <ArrowRightLeft size={16} />
                {t('reset')}
              </button>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
