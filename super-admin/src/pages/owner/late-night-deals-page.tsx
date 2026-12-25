import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lateNightApi, ownerProductApi } from "@/api";
import { useAuthStore } from "@/store/auth";
import { useDirection } from "@/providers/display-provider";
import type { LateNightAnalyticsOrder, LateNightDeal, LateNightPayload, OwnerProduct, RestaurantSetting } from "@/types";

export function OwnerLateNightDealsPage() {
  const { t } = useDirection();
  const slug = useAuthStore((s) => s.restaurant?.slug) ?? "";
  const [settings, setSettings] = useState<RestaurantSetting | null>(null);
  const [deals, setDeals] = useState<LateNightDeal[]>([]);
  const [products, setProducts] = useState<OwnerProduct[]>([]);
  const [sales, setSales] = useState<LateNightAnalyticsOrder[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesExporting, setSalesExporting] = useState(false);
  const [form, setForm] = useState<LateNightPayload>({ product_id: 0, discount_percentage: 50, available_quantity: 1, is_active: true, expires_at: null });
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    if (!slug) return;
    try {
      const data = await lateNightApi.list(slug);
      setSettings(data.settings);
      setDeals(data.deals);
      setProducts((await ownerProductApi.list(slug, { per_page: 100 })).data);
      setSalesLoading(true);
      setSales((await lateNightApi.orders(slug)).orders);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load late-night data.");
    } finally {
      setSalesLoading(false);
    }
  };

  useEffect(() => { void load(); }, [slug]);

  const save = async () => {
    try {
      setError("");
      if (editing) await lateNightApi.update(slug, editing, form);
      else await lateNightApi.create(slug, form);
      setEditing(null);
      setForm({ product_id: 0, discount_percentage: 50, available_quantity: 1, is_active: true, expires_at: null });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save deal.");
    }
  };

  const updateSettings = async (patch: Record<string, unknown>) => {
    const next = await lateNightApi.settings(slug, {
      late_night_enabled: settings?.late_night_enabled ?? false,
      late_night_manual_active: settings?.late_night_manual_active ?? false,
      ...patch,
    });
    setSettings(next);
  };

  const exportSales = async () => {
    setSalesExporting(true);
    try {
      await lateNightApi.exportOrders(slug);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to export sales.");
    } finally {
      setSalesExporting(false);
    }
  };

  const isRunning = Boolean(settings?.late_night_enabled && settings?.late_night_manual_active);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Late Night Deals / جوع آخر الليل</h1>
          <p className="text-muted-foreground">Turn the section on whenever you need it. No schedule is required.</p>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Card>
          <CardHeader><CardTitle>Manual activation / التفعيل اليدوي</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4">
            <Button variant={isRunning ? "destructive" : "default"} onClick={() => void updateSettings({ late_night_enabled: !isRunning, late_night_manual_active: !isRunning })}>{isRunning ? "Turn off / إيقاف" : "Turn on / تشغيل"}</Button>
            <span className="text-sm text-muted-foreground">{isRunning ? "Visible on the menu / ظاهر في المنيو" : "Hidden from the menu / مخفي من المنيو"}</span>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{editing ? "Edit Deal / تعديل" : "Add Deal / إضافة"}</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-4">
            <label className="space-y-2"><span className="text-sm font-semibold">Product / اختيار المنتج</span><select className="w-full rounded-md border bg-background px-3 py-2" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: Number(e.target.value) })}><option value={0}>Select product / اختر منتجًا</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="space-y-2"><span className="text-sm font-semibold">Discount / الخصم (%)</span><Input type="number" min={1} max={90} value={form.discount_percentage} onChange={(e) => setForm({ ...form, discount_percentage: Number(e.target.value) })} /></label>
            <label className="space-y-2"><span className="text-sm font-semibold">Quantity / الكمية</span><Input type="number" min={1} value={form.available_quantity} onChange={(e) => setForm({ ...form, available_quantity: Number(e.target.value) })} /></label>
            <div className="flex items-end"><Button className="w-full" onClick={() => void save()}>Save / حفظ</Button></div>
          </CardContent>
        </Card>
        <div className="grid gap-4 md:grid-cols-2">
          {deals.map((deal) => <Card key={deal.id}><CardContent className="space-y-2 p-5"><div className="flex justify-between"><h3 className="font-bold">{deal.product_name}</h3><span>{deal.status}</span></div><p>{deal.original_price} → {deal.discounted_price} (-{deal.discount_percentage}%)</p><p className="text-sm text-muted-foreground">{deal.remaining_quantity} remaining / متبقي</p><div className="flex gap-2"><Button variant="outline" onClick={() => { setEditing(deal.id); setForm({ product_id: deal.product_id, discount_percentage: deal.discount_percentage, available_quantity: deal.available_quantity, is_active: deal.is_active, expires_at: deal.expires_at }); }}>Edit</Button><Button variant="destructive" onClick={async () => { await lateNightApi.remove(slug, deal.id); await load(); }}>Delete</Button></div></CardContent></Card>)}
        </div>
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div><CardTitle>{t("late_night_sales")}</CardTitle><p className="mt-2 text-sm text-muted-foreground">{t("late_night_sales_subtitle")}</p></div>
            <Button variant="outline" onClick={() => void exportSales()} disabled={salesExporting}>{t("late_night_export_sales")}</Button>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 space-y-3 overflow-y-auto pe-2">
              {salesLoading ? <p className="text-sm text-muted-foreground">Loading...</p> : sales.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">{t("late_night_sales_empty")}</p> : sales.map((order) => <div key={order.id} className="rounded-xl border bg-background/60 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{t("late_night_order")}: {order.order_number}</p><p className="mt-1 text-sm">{t("late_night_customer")}: {order.customer_name || "—"}</p><p className="text-sm text-muted-foreground">{t("late_night_phone")}: {order.customer_phone}</p></div><span className="rounded-full bg-primary/10 px-2 py-1 text-xs">{order.order_status}</span></div><div className="mt-3 space-y-2">{order.items.map((item, index) => <div key={`${order.id}-${index}`} className="grid gap-1 border-t pt-2 text-sm sm:grid-cols-4"><span className="font-semibold">{item.product_name} × {item.quantity}</span><span className="text-muted-foreground">Original: {item.original_price}</span><span className="text-primary">Discount: {item.discounted_price}</span><span className="text-muted-foreground">{item.discount_percentage}% off</span></div>)}</div></div>)}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
