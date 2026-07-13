import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, SlidersHorizontal, LoaderCircle } from 'lucide-react';
import { ApiError, getProducts, getProduct, getRestaurantMenu } from '../lib/api';
import type { Category, Product } from '../lib/types';
import { formatMoney } from '../lib/format';
import { useRestaurantSession } from '../context/restaurant-session';
import { useCart } from '../context/cart';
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

export function MenuPage(): JSX.Element {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { restaurant, table, tableToken, setSession } = useRestaurantSession();
  const { addItem } = useCart();
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);

  const tokenFromQuery = searchParams.get('table');
  const productIdFromQuery = searchParams.get('product');
  const currentSlug = slug ?? restaurant?.slug ?? null;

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
        const menu = await getRestaurantMenu(slug);
        setCategories(menu.categories);
        setProducts(menu.products);
        if (! restaurant || restaurant.slug !== slug) {
          setSession({
            restaurant: menu.restaurant,
            table: table ?? { id: 0, restaurant_id: menu.restaurant.id, table_number: 0, name: null, capacity: null, status: 'available', qr_token: tokenFromQuery ?? tableToken ?? '', is_active: true },
            tableToken: tokenFromQuery ?? tableToken ?? '',
          });
        }
      } catch (error) {
        setPageError(error instanceof ApiError ? error.message : 'Unable to load menu.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [setSession, slug, tableToken, tokenFromQuery]);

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

  const openProduct = (productId: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('product', String(productId));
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

  const empty = products.length === 0;

  return (
    <div className="page-shell space-y-6">
      <section className="glass-panel rounded-[2rem] px-5 py-6 sm:px-6">
        <SectionHeading
          eyebrow="Browse menu"
          title={restaurant?.name ?? 'Restaurant menu'}
          description={table ? `Table ${table.table_number} is active and ready for orders.` : 'Scan a QR code to attach a table session.'}
          action={currentSlug ? (
            <Link to={`/r/${currentSlug}/cart${tableToken ? `?table=${tableToken}` : ''}`}>
              <Button className="gap-2">
                <ShoppingBag size={16} />
                Cart
              </Button>
            </Link>
          ) : null}
        />

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 rtl:left-auto rtl:right-4" size={18} />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search dishes, drinks, or ingredients"
              className="pl-11 rtl:pr-11 rtl:pl-4"
            />
          </div>
          <div className="flex items-center justify-end gap-2 text-sm text-ink-500">
            {refreshing ? <LoaderCircle className="animate-spin" size={16} /> : <SlidersHorizontal size={16} />}
            Live filtered from API
          </div>
        </div>
      </section>

      {filterError ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{filterError}</div> : null}

      <section className="space-y-4">
        <CategoryChips categories={categories} activeCategoryId={selectedCategoryId} onChange={setSelectedCategoryId} />

        {empty ? (
          <EmptyState
            title="No products found"
            description="Try another search or category."
            actionLabel="Clear filters"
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
      </section>

      <CartSummary />

      {productIdFromQuery && currentSlug ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/45 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-2xl rounded-[2rem] bg-white p-5 shadow-2xl shadow-slate-950/30">
            <Link to={`/r/${currentSlug}${tableToken ? `?table=${tableToken}` : ''}`} className="mb-4 inline-flex text-sm font-semibold text-ink-500">
              Close product
            </Link>
            <ProductDetailsInline slug={currentSlug} productId={Number(productIdFromQuery)} onAdd={(p) => addItem({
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

function ProductDetailsInline({ slug, productId, onAdd }: { slug: string; productId: number; onAdd: (item: Product) => void }): JSX.Element {
  const { restaurant } = useRestaurantSession();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const details = await getProduct(slug, productId);
        setProduct(details);
      } catch (loadError) {
        setError(loadError instanceof ApiError ? loadError.message : 'Unable to load this item.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [productId, slug]);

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
        {image ? <img src={image.url ?? `/storage/${image.path}`} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-72 items-center justify-center text-ink-400">No image available</div>}
      </div>
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-700">Product details</p>
        <h3 className="text-3xl font-semibold text-ink-950">{product.name}</h3>
        <p className="text-sm leading-6 text-ink-600">{product.description || 'Prepared fresh for your table.'}</p>
        <p className="text-2xl font-bold text-ink-950">{formatMoney(price, restaurant?.currency ?? 'USD', restaurant?.default_locale ?? 'en')}</p>
        <Button fullWidth onClick={() => onAdd(product)}>Add to cart</Button>
      </div>
    </div>
  );
}
