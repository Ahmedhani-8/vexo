import { Package } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SectionHeader, EmptyState, TableSkeleton } from "@/components/dashboard/shared";
import type { PopularProduct } from "@/types";
import { formatCurrency } from "@/lib/utils";

interface PopularProductsProps {
  products: PopularProduct[];
  isLoading: boolean;
  isError: boolean;
  onRetry?: () => void;
}

export function PopularProducts({ products, isLoading, isError, onRetry }: PopularProductsProps) {
  const maxRevenue = Math.max(...products.map((p) => p.revenue), 1);

  return (
    <Card>
      <CardHeader>
        <SectionHeader title="Popular Products" description="Top sellers by quantity" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableSkeleton rows={5} cols={3} />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-muted-foreground">Failed to load product data.</p>
            {onRetry && (
              <button onClick={onRetry} className="mt-2 text-sm text-primary hover:underline cursor-pointer">
                Retry
              </button>
            )}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="No product sales yet"
            description="Popular products will appear here once orders are paid."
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
                    <p className="text-sm font-semibold shrink-0">{formatCurrency(product.revenue)}</p>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${(product.revenue / maxRevenue) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {product.quantity_sold} sold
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
