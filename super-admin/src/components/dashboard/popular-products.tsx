import { Package } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SectionHeader, EmptyState, TableSkeleton } from "@/components/dashboard/shared";
import type { PopularProduct } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";

interface PopularProductsProps {
  products: PopularProduct[];
  isLoading: boolean;
  isError: boolean;
  onRetry?: () => void;
}

export function PopularProducts({ products, isLoading, isError, onRetry }: PopularProductsProps) {
  const { t } = useDirection();
  const maxQuantity = Math.max(...products.map((p) => p.quantity_sold), 1);

  return (
    <Card>
      <CardHeader>
        <SectionHeader title={t('section_popular_products')} description={t('section_top_sellers')} />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableSkeleton rows={5} cols={3} />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-muted-foreground">{t('products_load_failed')}</p>
            {onRetry && (
              <button onClick={onRetry} className="mt-2 text-sm text-primary hover:underline cursor-pointer">
                {t('retry')}
              </button>
            )}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title={t('empty_no_product_sales')}
            description={t('empty_products_desc')}
          />
        ) : (
          <div className="space-y-4">
            {products.map((product, i) => (
              <div key={product.name} className="flex items-center gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold text-muted-foreground">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium truncate">{product.name}</p>
                    <p className="text-sm font-semibold shrink-0">{formatCurrency(product.price)}</p>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${(product.quantity_sold / maxQuantity) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {product.quantity_sold} {t('sold_label')}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}