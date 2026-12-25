import { useEffect, useState } from "react";
import { Download, MoonStar, RefreshCw } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { StatCard } from "@/components/dashboard/stat-card";
import { analyticsApi, restaurantApi } from "@/api";
import { formatCurrency } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import type { LateNightAnalyticsPayload, Restaurant } from "@/types";

export function LateNightAnalyticsPage() {
  const { t } = useDirection();
  const [data, setData] = useState<LateNightAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState<number | undefined>();

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setData(await analyticsApi.lateNight(restaurantId));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load late-night analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void restaurantApi.list({ per_page: 100 }).then((result) => setRestaurants(result.data)).catch(() => setError("Unable to load restaurants."));
  }, []);
  useEffect(() => { void load(); }, [restaurantId]);

  const exportReport = async () => {
    setExporting(true);
    try {
      await analyticsApi.exportLateNight(restaurantId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to export the report.");
    } finally {
      setExporting(false);
    }
  };

  const deleteOrders = async () => {
    if (!window.confirm(t("late_night_delete_confirm"))) return;
    setDeleting(true);
    try {
      const result = await analyticsApi.deleteLateNight();
      setError(`${result.deleted_orders} ${t("late_night_deleted")}`);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("late_night_rollover_required"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout title={t("late_night_analytics_title")}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold"><MoonStar className="h-6 w-6 text-primary" />{t("late_night_analytics_title")}</h1>
            <p className="text-sm text-muted-foreground">{t("late_night_analytics_subtitle")}</p>
          </div>
          <div className="flex gap-2">
            <label className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
              <span className="font-semibold">{t("late_night_restaurant_filter")}</span>
              <select className="bg-transparent outline-none" value={restaurantId ?? ""} onChange={(event) => setRestaurantId(event.target.value ? Number(event.target.value) : undefined)}>
                <option value="">{t("late_night_all_restaurants")}</option>
                {restaurants.map((restaurant) => <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>)}
              </select>
            </label>
            <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className="h-4 w-4" />{t("retry")}</Button>
            <Button onClick={() => void exportReport()} disabled={exporting}><Download className="h-4 w-4" />{t("late_night_export")}</Button>
            <Button variant="destructive" onClick={() => void deleteOrders()} disabled={deleting}><MoonStar className="h-4 w-4" />{t("late_night_delete")}</Button>
          </div>
        </div>

        {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}

        <div className="grid gap-4 sm:grid-cols-3">
          {loading ? Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-24 rounded-2xl" />) : (
            <>
              <StatCard label={t("label_orders")} value={String(data?.total_orders ?? 0)} icon={<MoonStar className="h-6 w-6 text-violet-600" />} color="text-violet-600 bg-violet-50" />
              <StatCard label={t("late_night_total")} value={formatCurrency(data?.total_revenue ?? 0)} icon={<span className="text-lg font-bold">₪</span>} color="text-emerald-600 bg-emerald-50" />
              <StatCard label={t("late_night_delivery_fee")} value={formatCurrency(data?.total_delivery_fees ?? 0)} icon={<span className="text-lg font-bold">₪</span>} color="text-orange-600 bg-orange-50" />
            </>
          )}
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          {loading ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-64 rounded-2xl" />) : null}
          {!loading && (data?.orders ?? []).map((order) => (
            <Card key={order.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{order.customer_name || "—"}</CardTitle>
                    <p className="text-sm text-muted-foreground">{order.customer_phone} · #{order.order_number}</p>
                    <p className="text-xs text-muted-foreground">{order.restaurant_name || "—"}</p>
                  </div>
                  <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold">{order.order_status}</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {order.items.map((item, index) => (
                  <div key={`${order.id}-${index}`} className="grid grid-cols-2 gap-2 rounded-xl border p-3 text-sm sm:grid-cols-4">
                    <span className="col-span-2 font-semibold">{item.product_name} × {item.quantity}</span>
                    <span className="text-muted-foreground">{t("late_night_original_price")}: <s>{formatCurrency(item.original_price)}</s></span>
                    <span className="text-primary">{item.discount_percentage}% {t("late_night_discount")}</span>
                    <span className="text-muted-foreground">{t("late_night_discounted_price")}: {formatCurrency(item.discounted_price)}</span>
                  </div>
                ))}
                <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-sm font-semibold">
                  <span>{t("late_night_delivery_fee")}: {formatCurrency(order.delivery_fee)}</span>
                  <span>{t("late_night_total")}: {formatCurrency(order.total)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        {!loading && (data?.orders ?? []).length === 0 ? <p className="py-12 text-center text-sm text-muted-foreground">{t("late_night_no_orders")}</p> : null}
      </div>
    </AppLayout>
  );
}
