import { useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  DollarSign,
  Clock,
  CheckCircle,
  Package,
  TableProperties,
  Plus,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/store/auth";
import { useRestaurantDashboard } from "@/hooks/use-queries";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { OrdersChart } from "@/components/dashboard/orders-chart";
import { RecentOrders } from "@/components/dashboard/recent-orders";
import { PopularProducts } from "@/components/dashboard/popular-products";
import { formatCurrency } from "@/lib/utils";

function HeaderSkeleton() {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-28" />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";

  const {
    data: dashboard,
    isLoading,
    isError,
    error,
    refetch,
  } = useRestaurantDashboard(slug);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        {isLoading ? (
          <HeaderSkeleton />
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                {restaurant?.name ?? "Dashboard"}
              </h2>
              <p className="text-sm text-muted-foreground">{today}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => navigate("/products")}>
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate("/tables")}>
                <TableProperties className="h-4 w-4" />
                Create Table
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate("/orders")}>
                <ShoppingCart className="h-4 w-4" />
                View Orders
              </Button>
            </div>
          </div>
        )}

        {isError && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="flex items-center gap-3 p-4">
              <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-destructive">Failed to load dashboard data</p>
                <p className="text-xs text-muted-foreground truncate">
                  {error?.message ?? "Please check your connection and try again."}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
            : dashboard && (
                <>
                  <StatCard
                    label="Total Revenue"
                    value={formatCurrency(dashboard.stats.revenue)}
                    icon={<DollarSign className="h-6 w-6 text-emerald-600" />}
                    color="text-emerald-600 bg-emerald-50"
                  />
                  <StatCard
                    label="Total Orders"
                    value={dashboard.stats.total_orders.toLocaleString()}
                    icon={<ShoppingCart className="h-6 w-6 text-blue-600" />}
                    color="text-blue-600 bg-blue-50"
                    subtitle={`${dashboard.stats.pending_orders} pending`}
                  />
                  <StatCard
                    label="Products"
                    value={dashboard.stats.products_count.toLocaleString()}
                    icon={<Package className="h-6 w-6 text-purple-600" />}
                    color="text-purple-600 bg-purple-50"
                    subtitle={`${dashboard.stats.categories_count} categories`}
                  />
                  <StatCard
                    label="Tables"
                    value={dashboard.stats.tables_count.toLocaleString()}
                    icon={<TableProperties className="h-6 w-6 text-amber-600" />}
                    color="text-amber-600 bg-amber-50"
                  />
                </>
              )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
            : dashboard && (
                <>
                  <StatCard
                    label="Pending"
                    value={dashboard.stats.pending_orders}
                    icon={<Clock className="h-5 w-5 text-yellow-600" />}
                    color="text-yellow-600 bg-yellow-50"
                  />
                  <StatCard
                    label="Confirmed"
                    value={dashboard.stats.confirmed_orders}
                    icon={<CheckCircle className="h-5 w-5 text-indigo-600" />}
                    color="text-indigo-600 bg-indigo-50"
                  />
                  <StatCard
                    label="Preparing"
                    value={dashboard.stats.preparing_orders}
                    icon={<TrendingUp className="h-5 w-5 text-blue-600" />}
                    color="text-blue-600 bg-blue-50"
                  />
                  <StatCard
                    label="Ready"
                    value={dashboard.stats.ready_orders}
                    icon={<CheckCircle className="h-5 w-5 text-green-600" />}
                    color="text-green-600 bg-green-50"
                  />
                  <StatCard
                    label="Completed"
                    value={dashboard.stats.completed_orders}
                    icon={<CheckCircle className="h-5 w-5 text-emerald-600" />}
                    color="text-emerald-600 bg-emerald-50"
                  />
                </>
              )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <RevenueChart
            data={dashboard?.revenue_by_day ?? []}
            isLoading={isLoading}
            isError={isError}
            onRetry={() => refetch()}
          />
          <OrdersChart
            byDay={dashboard?.orders_by_day ?? []}
            byStatus={dashboard?.orders_by_status ?? { pending: 0, confirmed: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0 }}
            isLoading={isLoading}
            isError={isError}
            onRetry={() => refetch()}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <RecentOrders
            orders={dashboard?.recent_orders ?? []}
            isLoading={isLoading}
            isError={isError}
            onRetry={() => refetch()}
          />
          <PopularProducts
            products={dashboard?.popular_products ?? []}
            isLoading={isLoading}
            isError={isError}
            onRetry={() => refetch()}
          />
        </div>
      </div>
    </AppLayout>
  );
}
