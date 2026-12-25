import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { useAnalytics } from "@/hooks/use-queries";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { formatCurrency } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Target,
} from "lucide-react";

export function AnalyticsPage() {
  const { data: analytics, isLoading, isError, error, refetch } = useAnalytics();
  const { t } = useDirection();

  return (
    <AppLayout title="Analytics">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t('analytics_title')}</h2>
          <p className="text-sm text-muted-foreground">{t('analytics_subtitle')}</p>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ?? t('error_load_analytics')}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t('retry')}</Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
            : analytics && (
                <>
                  <StatCard
                    label={t('stat_total_revenue')}
                    value={formatCurrency(analytics.total_revenue)}
                    icon={<DollarSign className="h-6 w-6 text-emerald-600" />}
                    color="text-emerald-600 bg-emerald-50"
                  />
                  <StatCard
                    label={t('stat_total_orders')}
                    value={analytics.total_orders.toLocaleString()}
                    icon={<ShoppingCart className="h-6 w-6 text-blue-600" />}
                    color="text-blue-600 bg-blue-50"
                  />
                  <StatCard
                    label={t('stat_avg_order_value')}
                    value={formatCurrency(analytics.average_order_value)}
                    icon={<TrendingUp className="h-6 w-6 text-violet-600" />}
                    color="text-violet-600 bg-violet-50"
                  />
                  <StatCard
                    label={t('stat_conversion_rate')}
                    value={`${analytics.conversion_rate.toFixed(1)}%`}
                    icon={<Target className="h-6 w-6 text-amber-600" />}
                    color="text-amber-600 bg-amber-50"
                  />
                </>
              )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t('chart_revenue_over_time')}</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (analytics?.revenue_over_time ?? []).length === 0 ? (
                <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
                  {t('chart_no_revenue_data')}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analytics?.revenue_over_time ?? []}>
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
              ) : (analytics?.restaurant_growth ?? []).length === 0 ? (
                <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
                  {t('chart_no_growth_data')}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics?.restaurant_growth ?? []}>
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

        <Card>
          <CardHeader>
            <CardTitle>{t('section_top_restaurants')}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('table_head_restaurant')}</TableHead>
                    <TableHead>{t('table_head_revenue')}</TableHead>
                    <TableHead>{t('table_head_orders')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(analytics?.top_restaurants ?? []).map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell>{formatCurrency(r.revenue)}</TableCell>
                      <TableCell>{r.orders.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                  {(!analytics?.top_restaurants || analytics.top_restaurants.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">
                        {t('empty_no_data')}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
