import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, SlidersHorizontal, LoaderCircle } from 'lucide-react';
import { ApiError, getOffers, getLateNightDeals, getProducts, getProduct, getRestaurantMenu, getPublicDeliverySettings, resolveQrContext } from '../lib/api';
import type { Category, Product, RestaurantOffer, LateNightDeal } from '../lib/types';
import { formatMoney } from '../lib/format';
import { useRestaurantSession } from '../context/restaurant-session';
import { useCart } from '../context/cart';
import { usePreferences } from '../context/preferences';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';
import { SectionHeading } from '../components/layout/SectionHeading';
import { CategoryChips } from '../components/layout/CategoryChips';
import { ProductCard } from '../components/layout/ProductCard';
import { CartSummary } from '../components/layout/CartSummary';
import { OrderEntryGate } from '../components/layout/OrderEntryGate';
import { SurpriseMascot } from '../components/layout/SurpriseMascot';
import { initializeMenuRouteSession } from '../lib/menu-route';
import { useRef } from 'react';

type RouteMode = 'pending' | 'qr' | 'public';

export function MenuPage(): JSX.Element {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { restaurant, table, tableToken, orderType, entryChosen, setSession } = useRestaurantSession();
  const { addItem } = useCart();
  const { t } = usePreferences();
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [offers, setOffers] = useState<RestaurantOffer[]>([]);
  const [lateNightDeals, setLateNightDeals] = useState<LateNightDeal[]>([]);
  const [lateNightSettings, setLateNightSettings] = useState<{ enable_takeaway: boolean; enable_delivery: boolean } | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [routeMode, setRouteMode] = useState<RouteMode>('pending');
  const initializedRouteRef = useRef<string | null>(null);

  const tokenFromQuery = searchParams.get('table');
  const lateNightMode = searchParams.get('late_night') === '1';
  const cartQuery = lateNightMode ? 'late_night=1' : tableToken ? `table=${tableToken}` : '';
  const cartSuffix = cartQuery ? `?${cartQuery}` : '';
  const productSlugFromQuery = searchParams.get('product');
  const currentSlug = slug ?? restaurant?.slug ?? null;
  const routeKey = `${slug ?? 'unknown'}:${tokenFromQuery ?? 'public'}:${lateNightMode ? 'late-night' : 'restaurant'}`;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const load = async () => {
      if (! slug) {
        setPageError('Restaurant link is invalid.');
        setLoading(false);
        return;
      }

      try {
        if (initializedRouteRef.current === routeKey) {
          setLoading(false);
          return;
        }

        const menu = await getRestaurantMenu(slug);
        const [activeOffers, activeLateNightDeals, publicDeliverySettings] = await Promise.all([
          getOffers(slug),
          getLateNightDeals(slug),
          lateNightMode ? getPublicDeliverySettings() : Promise.resolve(null),
        ]);
        setCategories(menu.categories);
        setProducts(menu.products);
        setOffers(activeOffers);
        setLateNightDeals(activeLateNightDeals);
        setLateNightSettings(publicDeliverySettings);
        if (tokenFromQuery) {
          const ctx = await resolveQrContext(tokenFromQuery);
          const routeState = initializeMenuRouteSession({
            restaurant: ctx.restaurant,
            tableTokenFromQuery: tokenFromQuery,
            qrTable: ctx.table,
            persistedSession: null,
          });
          setSession(routeState.session);
          setRouteMode(routeState.mode);
          initializedRouteRef.current = routeKey;
          return;
        }

        const routeState = initializeMenuRouteSession({
          restaurant: menu.restaurant,
          tableTokenFromQuery: null,
          qrTable: null,
          persistedSession: null,
        });
        setSession(routeState.session);
        setRouteMode(routeState.mode);
        initializedRouteRef.current = routeKey;
      } catch (error) {
        setPageError(error instanceof ApiError ? error.message : 'Unable to load menu.');
        setRouteMode('pending');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [lateNightMode, routeKey, setSession, slug, tokenFromQuery]);

  useEffect(() => {
    const loadProducts = async () => {
      if (! slug) {
        return;
      }

      try {
        setRefreshing(true);
        setFilterError(null);
        const items = await getProducts(slug, {
          search: debouncedSearch,
          category_id: selectedCategoryId ?? undefined,
        });
        setProducts(items);
      } catch (error) {
        setFilterError(error instanceof ApiError ? error.message : 'Unable to filter products.');
      } finally {
        setRefreshing(false);
      }
    };

    if (loading) {
      return;
    }

    void loadProducts();
  }, [debouncedSearch, loading, selectedCategoryId, slug]);

  const openProduct = (productSlug: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('product', productSlug);
    setSearchParams(nextParams, { replace: false });
  };

  if (loading) {
    return (
      <div className="page-shell flex min-h-[70vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (pageError) {
    return <div className="page-shell py-10"><ErrorState description={pageError} onRetry={() => window.location.reload()} /></div>;
  }

  if (routeMode === 'pending') {
    return (
      <div className="page-shell flex min-h-[70vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const onlineOrderingEnabled = restaurant?.settings?.enable_takeaway !== false || restaurant?.settings?.enable_delivery === true;
  const showEntryGate = routeMode === 'public' && ! entryChosen;

  if (showEntryGate) {
    return (
      <OrderEntryGate
        pickupEnabled={lateNightMode ? lateNightSettings?.enable_takeaway : undefined}
        deliveryEnabled={lateNightMode ? lateNightSettings?.enable_delivery : undefined}
      />
    );
  }

  if (! table && ! tableToken && ! entryChosen && ! onlineOrderingEnabled) {
    return (
      <div className="page-shell py-10">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <h2 className="text-2xl font-semibold text-ink-950">{t('onlineOrderingUnavailable')}</h2>
          <p className="mt-2 text-sm leading-6 text-ink-600">{t('onlineOrderingUnavailable')}</p>
        </Card>
      </div>
    );
  }

  const empty = products.length === 0;

  return (
    <div className="page-shell space-y-6">
      <section className="glass-panel rounded-[2rem] px-5 py-6 sm:px-6">
        <div className="flex items-center gap-4">
          {restaurant?.logo_url ? (
            <img src={restaurant.logo_url} alt={restaurant.name} className="h-14 w-14 rounded-2xl object-cover shadow-md" />
          ) : restaurant?.name ? (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white text-xl font-bold shadow-md">
              {restaurant.name.charAt(0)}
            </div>
          ) : null}
          <div className="flex-1">
            <SectionHeading
              eyebrow={t('browseMenu')}
              title={restaurant?.name ?? 'Restaurant menu'}
              description={
                orderType === 'takeaway'
                  ? t('pickupActive')
                  : orderType === 'delivery'
                    ? t('deliveryActive')
                  : table
                    ? `${t('table')} ${table.table_number} is active and ready for orders.`
                    : t('dineInScanPrompt')
              }
            />
          </div>
          {entryChosen && ! tableToken ? (
            <button
              type="button"
              onClick={() => setSession({ entryChosen: false })}
              className="hidden text-xs font-semibold text-ink-500 underline underline-offset-4 transition hover:text-ink-800 sm:inline-flex"
            >
              {t('changeOrderType')}
            </button>
          ) : null}
          {currentSlug ? (
            <Link to={`/r/${currentSlug}/cart${cartSuffix}`}>
              <Button className="gap-2">
                <ShoppingBag size={16} />
                {t('cart')}
              </Button>
            </Link>
          ) : null}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" size={18} />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('searchPlaceholder')}
              className="pl-11"
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-ink-500">
            {refreshing ? <LoaderCircle className="animate-spin" size={16} /> : <SlidersHorizontal size={16} />}
            {t('liveFiltered')}
          </div>
        </div>
      </section>

      {filterError ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{filterError}</div> : null}

      {lateNightMode ? (
        <section className="space-y-4">
          <SectionHeading eyebrow="PRESTIGE" title="جوع آخر الليل" description="طلبات جوع آخر الليل منفصلة عن طلبات المطعم." />
          {lateNightDeals.length === 0 ? (
            <EmptyState title="لا توجد وجبات مفعّلة حاليًا" description="حاول مرة أخرى لاحقًا." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {lateNightDeals.map((deal) => (
                <Card key={deal.id} className="overflow-hidden p-4">
                  {deal.image_url ? <img src={deal.image_url} alt={deal.product_name} className="h-48 w-full rounded-2xl object-cover" /> : <div className="h-48 rounded-2xl bg-ink-100" />}
                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div><h2 className="font-semibold text-ink-950">{deal.product_name}</h2><p className="text-sm text-ink-600">{deal.discount_percentage}% خصم</p></div>
                    <p className="font-bold text-ink-950">{formatMoney(deal.discounted_price, restaurant?.default_locale ?? 'en')}</p>
                  </div>
                  <p className="mt-2 text-sm text-ink-600">{deal.remaining_quantity} متبقي</p>
                  <Button
                    fullWidth
                    className="mt-4"
                    disabled={deal.remaining_quantity < 1}
                    onClick={() => addItem({
                      lateNightDealId: deal.id,
                      kind: 'product',
                      name: deal.product_name,
                      slug: `late-night-${deal.id}`,
                      categoryId: 0,
                      price: Number(deal.discounted_price),
                      imageUrl: deal.image_url,
                      maxQuantity: deal.remaining_quantity,
                      restaurantSlug: currentSlug ?? undefined,
                      restaurantName: restaurant?.name,
                    })}
                  >
                    {deal.remaining_quantity > 0 ? t('addToCart') : 'نفدت الكمية'}
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : <section className="space-y-4">
        <CategoryChips categories={categories} activeCategoryId={selectedCategoryId} onChange={setSelectedCategoryId} />

        {empty ? (
          <EmptyState
            title={t('noProductsFound')}
            description={t('noProductsHelp')}
            actionLabel={t('clearFilters')}
            onAction={() => {
              setSearch('');
              setSelectedCategoryId(null);
            }}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onQuickAdd={(p) => addItem({
                productId: p.id,
                name: p.name,
                slug: p.slug,
                categoryId: p.category_id,
                price: typeof p.price === 'string' ? Number.parseFloat(p.price) : p.price,
                imageUrl: p.images?.find((img) => img.is_primary)?.url ?? null,
              })} tableToken={tableToken} />
            ))}
          </div>
        )}
      </section>}

      <CartSummary />

      {restaurant?.settings?.enable_surprise_me ? <SurpriseMascot /> : null}

      {productSlugFromQuery && currentSlug ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink-950/45 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-2xl rounded-[2rem] bg-ink-50 p-5 shadow-2xl shadow-black/30">
            <Link to={`/r/${currentSlug}${tableToken ? `?table=${tableToken}` : ''}`} className="mb-4 inline-flex text-sm font-semibold text-ink-500">
              {t('closeProduct')}
            </Link>
            <ProductDetailsInline slug={currentSlug} productSlug={productSlugFromQuery} onAdd={(p) => addItem({
              productId: p.id,
              name: p.name,
              slug: p.slug,
              categoryId: p.category_id,
              price: typeof p.price === 'string' ? Number.parseFloat(p.price) : p.price,
              imageUrl: p.images?.find((img) => img.is_primary)?.url ?? null,
            })} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ProductDetailsInline({ slug, productSlug, onAdd }: { slug: string; productSlug: string; onAdd: (item: Product) => void }): JSX.Element {
  const { restaurant } = useRestaurantSession();
  const { t } = usePreferences();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const details = await getProduct(slug, productSlug);
        setProduct(details);
      } catch (loadError) {
        setError(loadError instanceof ApiError ? loadError.message : 'Unable to load this item.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [productSlug, slug]);

  if (loading) {
    return <div className="py-10 text-center"><Spinner /></div>;
  }

  if (error || ! product) {
    return <ErrorState description={error ?? 'Unable to load product.'} />;
  }

  const price = typeof product.price === 'string' ? Number.parseFloat(product.price) : product.price;
  const image = product.images?.find((item) => item.is_primary) ?? product.images?.[0] ?? null;

  return (
    <div className="grid gap-5 md:grid-cols-[0.95fr_1.05fr]">
      <div className="overflow-hidden rounded-[1.75rem] bg-ink-100">
        {image ? <img src={image.url ?? `/storage/${image.path}`} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-72 items-center justify-center text-ink-400">{t('noImageAvailable')}</div>}
      </div>
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-700">{t('productDetails')}</p>
        <h3 className="text-3xl font-semibold text-ink-950">{product.name}</h3>
        <p className="text-sm leading-6 text-ink-600">{product.description || t('preparedFresh')}</p>
        <p className="text-2xl font-bold text-ink-950">{formatMoney(price, restaurant?.default_locale ?? 'en')}</p>
        <Button fullWidth onClick={() => onAdd(product)}>{t('addToCart')}</Button>
      </div>
    </div>
  );
}
