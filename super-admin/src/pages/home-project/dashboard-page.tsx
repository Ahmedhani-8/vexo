import { useEffect, useState } from "react";
import { BellRing, Package, CheckCircle, WalletCards } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/api/client";

type DashboardPayload = {
  project: { name: string };
  stats: {
    total_products: number;
    available_products: number;
    total_orders: number;
    new_orders: number;
    in_progress_orders: number;
    completed_orders: number;
    wallet_balance: number;
    today_revenue: number;
  };
  recent_orders?: Array<{
    order_number: string;
    customer_name: string;
    order_status: string;
    delivery_status: string;
    placed_at: string;
    items?: Array<{
      product_name_snapshot?: string | null;
      offer_name_snapshot?: string | null;
      unit_price_snapshot: string | number;
      quantity: number;
    }>;
  }>;
};

export function HomeProjectDashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      void api.get<{ data: DashboardPayload }>("/home-project/dashboard/stats")
        .then(({ data }) => {
          if (active) setDashboard(data.data);
        })
        .catch(() => {
          if (active) setError("تعذر تحميل بيانات المشروع المنزلي.");
        });
    };

    load();
    const timer = window.setInterval(load, 10000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const stats = dashboard?.stats;
  const cards = [
    { label: "إجمالي المنتجات", value: stats?.total_products, icon: Package },
    { label: "المنتجات المتاحة", value: stats?.available_products, icon: CheckCircle },
  ];

  return (
    <AppLayout title="لوحة المشروع المنزلي">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">{dashboard?.project.name ?? "المشروع المنزلي"}</h1>
          <p className="text-sm text-muted-foreground">إدارة المنتجات والطلبات الخاصة بمشروعك فقط.</p>
        </div>
        {error && <Card className="border-destructive/50"><CardContent className="p-4 text-sm text-destructive">{error}</CardContent></Card>}
        <Card className="overflow-hidden border-emerald-200 bg-gradient-to-l from-emerald-600 to-teal-500 text-white shadow-lg">
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">رصيد محفظتك من المبيعات</p>
              <p className="mt-1 text-4xl font-bold">{Number(stats?.wallet_balance ?? 0).toFixed(2)} <span className="text-xl">₪</span></p>
              <p className="mt-2 text-sm text-white/75">إجمالي صافي مبيعات الطلبات المقبولة من الديليفري</p>
            </div>
            <WalletCards className="h-16 w-16 text-white/80" />
          </CardContent>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ label, value, icon: Icon }) => (
            <Card key={label}>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{label}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent><div className="text-2xl font-bold">{value ?? "—"}</div></CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BellRing className="h-5 w-5 text-primary" />
              آخر الطلبات المقبولة من الديليفري
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard?.recent_orders?.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {dashboard.recent_orders.map((order) => (
                  <div key={order.order_number} className="rounded-2xl border bg-muted/30 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold">تم قبول طلب جديد</p>
                        <p className="mt-1 text-sm text-muted-foreground">طلب #{order.order_number}</p>
                      </div>
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">الديليفري وافق</span>
                    </div>
                    <div className="mt-3 space-y-2 text-sm">
                      <p>{order.customer_name}</p>
                      {order.items?.map((item, index) => (
                        <div key={`${order.order_number}-${index}`} className="flex items-center justify-between gap-3">
                          <span>{item.product_name_snapshot ?? item.offer_name_snapshot ?? "وجبة"}</span>
                          <span className="font-bold">
                            الكمية: {item.quantity} · {Number(item.unit_price_snapshot).toFixed(2)} ₪
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">لا توجد طلبات مقبولة من الديليفري حتى الآن.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
