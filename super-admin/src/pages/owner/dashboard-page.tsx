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
import { useDirection } from "@/providers/display-provider";
import { formatCurrency } from "@/lib/utils";
import { useState } from "react";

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

export function OwnerDashboardPage() {
  const navigate = useNavigate();
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";
  const { t } = useDirection();
  const { data: dashboard, isLoading, isError, error, refetch } = useRestaurantDashboard(slug);
  const [rolloverFormat, setRolloverFormat] = useState<"xlsx" | "pdf" | null>(null);
  const [rolloverError, setRolloverError] = useState<string | null>(null);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const handleDailyRollover = async (format = rolloverFormat) => {
    if (!format) return;
    try {
      setRolloverError(null);
      const reportUrl = `/api/v1/restaurants/${encodeURIComponent(slug)}/daily-rollover?format=${format}`;
      window.open(reportUrl, "_blank", "noopener,noreferrer");
      setRolloverFormat(null);
      await refetch();
    } catch (requestError) {
      setRolloverError(requestError instanceof Error ? requestError.message : "Unable to export today's report.");
    }
  };

  return (
    <AppLayout title={t('owner_dashboard_title')}>
      <div className="space-y-6">
        {isLoading ? (
          <HeaderSkeleton />
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                {restaurant?.name ?? t('owner_dashboard_title')}
              </h2>
              <p className="text-sm text-muted-foreground">{today}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => navigate("/owner/products")}>
                <Plus className="h-4 w-4" />
                {t('button_add_product')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate("/owner/tables")}>
                <TableProperties className="h-4 w-4" />
                {t('button_create_table')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate("/owner/orders")}>
                <ShoppingCart className="h-4 w-4" />
                {t('button_view_orders')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setRolloverFormat("xlsx")}>
                ترحيل اليوم
              </Button>
            </div>
          </div>
        )}
        {rolloverFormat && (
          <Card className="border-primary/40">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <span className="text-sm font-medium">اختر صيغة تقرير اليوم:</span>
              <Button size="sm" onClick={() => void handleDailyRollover("xlsx")}>Excel</Button>
              <Button size="sm" variant="outline" onClick={() => void handleDailyRollover("pdf")}>PDF</Button>
              <Button size="sm" variant="ghost" onClick={() => setRolloverFormat(null)}>إلغاء</Button>
            </CardContent>
          </Card>
        )}
        {rolloverError && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4 text-sm text-destructive">{rolloverError}</CardContent>
          </Card>
        )}

        {isError && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="flex items-center gap-3 p-4">
              <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-destructive">{t('error_load_dashboard')}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {error?.message ?? t('error_check_connection')}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                {t('retry')}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
            : dashboard && (
                <>
                  <StatCard label={t('stat_total_revenue')} value={formatCurrency(dashboard.stats.revenue)} icon={<DollarSign className="h-6 w-6 text-emerald-600" />} color="text-emerald-600 bg-emerald-50" />
                  <StatCard label={t('stat_total_orders')} value={dashboard.stats.total_orders.toLocaleString()} icon={<ShoppingCart className="h-6 w-6 text-blue-600" />} color="text-blue-600 bg-blue-50" subtitle={t('stat_pending_subtitle').replace("{count}", String(dashboard.stats.pending_orders))} />
                  <StatCard label={t('stat_total_products')} value={dashboard.stats.products_count.toLocaleString()} icon={<Package className="h-6 w-6 text-purple-600" />} color="text-purple-600 bg-purple-50" subtitle={t('stat_products_subtitle').replace("{count}", String(dashboard.stats.products_count))} />
                  <StatCard label={t('stat_total_tables')} value={dashboard.stats.tables_count.toLocaleString()} icon={<TableProperties className="h-6 w-6 text-amber-600" />} color="text-amber-600 bg-amber-50" />
                </>
              )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
            : dashboard && (
                <>
                  <StatCard label={t('tab_pending')} value={dashboard.stats.pending_orders} icon={<Clock className="h-5 w-5 text-yellow-600" />} color="text-yellow-600 bg-yellow-50" />
                  <StatCard label={t('tab_confirmed')} value={dashboard.stats.confirmed_orders} icon={<CheckCircle className="h-5 w-5 text-indigo-600" />} color="text-indigo-600 bg-indigo-50" />
                  <StatCard label={t('tab_preparing')} value={dashboard.stats.preparing_orders} icon={<TrendingUp className="h-5 w-5 text-blue-600" />} color="text-blue-600 bg-blue-50" />
                  <StatCard label={t('tab_ready')} value={dashboard.stats.ready_orders} icon={<CheckCircle className="h-5 w-5 text-green-600" />} color="text-green-600 bg-green-50" />
                  <StatCard label={t('tab_completed')} value={dashboard.stats.completed_orders} icon={<CheckCircle className="h-5 w-5 text-emerald-600" />} color="text-emerald-600 bg-emerald-50" />
                </>
              )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <RevenueChart data={dashboard?.revenue_by_day ?? []} isLoading={isLoading} isError={isError} onRetry={() => refetch()} />
          <OrdersChart byDay={dashboard?.orders_by_day ?? []} byStatus={dashboard?.orders_by_status ?? { pending: 0, confirmed: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0 }} isLoading={isLoading} isError={isError} onRetry={() => refetch()} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <RecentOrders orders={dashboard?.recent_orders ?? []} isLoading={isLoading} isError={isError} onRetry={() => refetch()} />
          <PopularProducts products={dashboard?.popular_products ?? []} isLoading={isLoading} isError={isError} onRetry={() => refetch()} />
        </div>
      </div>
    </AppLayout>
  );
}
