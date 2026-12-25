import {
  Store,
  DollarSign,
  ShoppingCart,
  Users,
  AlertCircle,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useSuperDashboard } from "@/hooks/use-queries";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { formatCurrency, formatDate, statusColor } from "@/lib/utils";
import { orderStatusLabel } from "@/lib/order-status";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { useNavigate, Link } from "react-router-dom";
import { useDirection } from "@/providers/display-provider";

export function DashboardPage() {
  const navigate = useNavigate();
  const { data: dashboard, isLoading, isError, error, refetch } = useSuperDashboard();
  const { t, timezone } = useDirection();

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('dashboard_title')}</h2>
            <p className="text-sm text-muted-foreground">{today}</p>
          </div>
        </div>

        {isError && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="flex items-center gap-3 p-4">
              <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-destructive">{t('error_load_dashboard')}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {(error as Error)?.message ?? t('error_check_connection')}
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
                  <StatCard
                    label={t('stat_total_restaurants')}
                    value={dashboard.total_restaurants.toLocaleString()}
                    icon={<Store className="h-6 w-6 text-violet-600" />}
                    color="text-violet-600 bg-violet-50"
                  />
                  <StatCard
                    label={t('stat_monthly_revenue')}
                    value={formatCurrency(dashboard.monthly_revenue)}
                    icon={<DollarSign className="h-6 w-6 text-emerald-600" />}
                    color="text-emerald-600 bg-emerald-50"
                  />
                  <StatCard
                    label={t('stat_total_orders')}
                    value={dashboard.total_orders.toLocaleString()}
                    icon={<ShoppingCart className="h-6 w-6 text-blue-600" />}
                    color="text-blue-600 bg-blue-50"
                  />
                  <StatCard
                    label={t('stat_total_users')}
                    value={dashboard.total_users.toLocaleString()}
                    icon={<Users className="h-6 w-6 text-amber-600" />}
                    color="text-amber-600 bg-amber-50"
                  />
                </>
              )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
            : dashboard && (
                <>
                  <StatCard
                    label={t('stat_active')}
                    value={dashboard.active_restaurants}
                    icon={<Store className="h-5 w-5 text-emerald-600" />}
                    color="text-emerald-600 bg-emerald-50"
                  />
                  <StatCard
                    label={t('stat_trial')}
                    value={dashboard.trial_restaurants}
                    icon={<RefreshCw className="h-5 w-5 text-purple-600" />}
                    color="text-purple-600 bg-purple-50"
                  />
                  <StatCard
                    label={t('stat_expired')}
                    value={dashboard.expired_restaurants}
                    icon={<AlertCircle className="h-5 w-5 text-red-600" />}
                    color="text-red-600 bg-red-50"
                  />
                  <StatCard
                    label={t('stat_mrr')}
                    value={formatCurrency(dashboard.mrr)}
                    icon={<CreditCard className="h-5 w-5 text-indigo-600" />}
                    color="text-indigo-600 bg-indigo-50"
                  />
                </>
              )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t('chart_revenue_overview')}</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (dashboard?.revenue_by_day ?? []).length === 0 ? (
                <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
                  {t('chart_no_revenue_data')}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={dashboard?.revenue_by_day ?? []}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      className="text-xs"
                      tickFormatter={(v: string) => {
                        const d = new Date(v);
                        return `${d.getMonth() + 1}/${d.getDate()}`;
                      }}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      className="text-xs"
                      tickFormatter={(v: number) => `₪${v}`}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(value) => [`₪${Number(value).toLocaleString("en", { minimumFractionDigits: 2 })}`, "Revenue"]}
                      labelFormatter={(label) => new Date(String(label)).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#6d28d9" fill="#6d28d9" fillOpacity={0.1} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('chart_restaurant_growth')}</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (dashboard?.restaurant_growth ?? []).length === 0 ? (
                <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
                  {t('chart_no_growth_data')}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dashboard?.restaurant_growth ?? []}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      className="text-xs"
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      className="text-xs"
                      allowDecimals={false}
                      domain={[0, "auto"]}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(value) => [Number(value).toLocaleString(), "Restaurants"]}
                      labelFormatter={(label) => {
                        const [y, m] = String(label).split("-");
                        const d = new Date(Number(y), Number(m) - 1);
                        return d.toLocaleDateString("en", { month: "short", year: "numeric" });
                      }}
                    />
                    <Line type="monotone" dataKey="restaurants" stroke="#6d28d9" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t('section_recent_restaurants')}</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate("/admin/restaurants")}>
                {t('view')}
              </Button>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : (
                <div className="space-y-3">
                  {(dashboard?.recent_restaurants ?? []).map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div className="min-w-0">
                        <Link to={`/admin/restaurants/${r.id}`} className="text-sm font-medium truncate hover:underline block">
                          {r.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">{formatDate(r.created_at, "en", timezone)}</p>
                      </div>
                      <Badge className={statusColor(r.status || (r.is_active ? "active" : "disabled"))}>
                        {r.status || (r.is_active ? "active" : "disabled")}
                      </Badge>
                    </div>
                  ))}
                  {(!dashboard?.recent_restaurants || dashboard.recent_restaurants.length === 0) && (
                    <p className="text-sm text-muted-foreground text-center py-4">{t('empty_no_recent_restaurants')}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t('section_recent_orders')}</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : (
                <div className="space-y-3">
                  {(dashboard?.recent_orders ?? []).slice(0, 10).map((o) => (
                    <div key={o.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{o.order_number} - {o.restaurant_name}</p>
                        <p className="text-xs text-muted-foreground">{o.customer_name ?? "Walk-in"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{formatCurrency(o.total)}</p>
                        <Badge className={statusColor(o.order_status)} variant="outline">
                          {orderStatusLabel(t, o.order_status)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {(!dashboard?.recent_orders || dashboard.recent_orders.length === 0) && (
                    <p className="text-sm text-muted-foreground text-center py-4">{t('empty_no_recent_orders')}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
