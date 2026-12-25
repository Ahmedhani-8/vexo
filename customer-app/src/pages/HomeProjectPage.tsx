import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartHandshake, ShoppingBag } from 'lucide-react';
import { getHomeProjectFeed } from '../lib/api';
import type { HomeProjectProduct } from '../lib/types';
import { useCart } from '../context/cart';
import { formatMoney } from '../lib/format';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';

export function HomeProjectPage(): JSX.Element {
  const { addItem, itemCount } = useCart();
  const [products, setProducts] = useState<HomeProjectProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getHomeProjectFeed()
      .then(setProducts)
      .catch(() => setError('تعذر تحميل منتجات المشاريع المنزلية.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-shell space-y-6 py-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-brand-500/30 bg-brand p-6 text-white shadow-[0_20px_60px_rgba(149,18,44,0.2)] sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-[0.3em] text-white/75">PRESTIGE</p>
            <h1 className="mt-2 text-3xl font-bold">من البيت</h1>
            <p className="mt-2 text-sm text-white/80">منتجات منزلية مميزة، محضّرة بحب وتصل لعندك.</p>
          </div>
          <HeartHandshake size={42} className="text-white/85" />
        </div>
      </section>
      {loading ? <div className="flex justify-center py-16"><Spinner /></div> : null}
      {error ? <ErrorState description={error} onRetry={() => window.location.reload()} /> : null}
      {!loading && !error && products.length === 0 ? <p className="py-12 text-center text-ink-600">لا توجد منتجات منزلية متاحة حاليًا.</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <Card key={product.id} className="group overflow-hidden p-3 transition hover:-translate-y-1 hover:shadow-xl">
            {product.image_url ? <img src={product.image_url} alt={product.name} className="h-48 w-full rounded-2xl object-cover" /> : <div className="h-48 rounded-2xl bg-brand-50" />}
            <p className="mt-4 text-xs font-semibold text-brand-600">{product.restaurant?.name ?? 'مشروع منزلي'}</p>
            <h2 className="mt-1 text-lg font-bold text-ink-950">{product.name}</h2>
            {product.description ? <p className="mt-1 line-clamp-2 text-sm text-ink-600">{product.description}</p> : null}
            <div className="mt-4 flex items-center justify-between gap-3">
              <strong className="text-lg text-brand-600">{formatMoney(product.price, 'ar')}</strong>
              <Button onClick={() => addItem({
                productId: product.id,
                kind: 'product',
                name: product.name,
                slug: product.slug,
                categoryId: 0,
                price: Number(product.price),
                imageUrl: product.image_url,
                restaurantSlug: product.restaurant?.slug,
                restaurantName: product.restaurant?.name,
              })}>أضف للسلة</Button>
            </div>
          </Card>
        ))}
      </div>
      {itemCount > 0 ? <div className="sticky bottom-4 flex justify-center"><Link to="/home-project/cart"><Button className="gap-2 px-6"><ShoppingBag size={17} /> السلة ({itemCount})</Button></Link></div> : null}
    </div>
  );
}
