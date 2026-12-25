import { useEffect, useState } from "react";
import { ClipboardList, Clock, CheckCircle, Package, RefreshCw, FileDown, Wallet } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/dashboard/stat-card";
import { deliveryApi } from "@/api";

export function DeliveryDashboardPage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof deliveryApi.dashboard>> | null>(null);
  const [error, setError] = useState("");
  const load = async () => { try { setData(await deliveryApi.dashboard()); setError(""); } catch (reason) { setError(reason instanceof Error ? reason.message : "تعذر تحميل الإحصائيات."); } };
  useEffect(() => { void load(); }, []);
  return <AppLayout title="لوحة تحكم الديليفري / Delivery Dashboard"><div className="space-y-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">لوحة تحكم الديليفري</h1><p className="text-sm text-muted-foreground">إحصائيات جميع طلبات التوصيل</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> تحديث</Button><Button onClick={() => window.open("/api/v1/delivery/daily-rollover", "_blank")}><FileDown className="h-4 w-4" /> ترحيل اليوم</Button></div></div>{error ? <p className="text-sm text-destructive">{error}</p> : null}<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data && <><StatCard label="كل الطلبات" value={data.stats.total_orders} icon={<ClipboardList />} color="text-blue-600 bg-blue-50" /><StatCard label="طلبات اليوم" value={data.stats.today_orders} icon={<ClipboardList />} color="text-primary bg-orange-50" /><StatCard label="بانتظار الموافقة" value={data.stats.pending_orders} icon={<Clock />} color="text-yellow-600 bg-yellow-50" /><StatCard label="طلبات مقبولة" value={data.stats.accepted_orders} icon={<CheckCircle />} color="text-indigo-600 bg-indigo-50" /><StatCard label="طلبات مكتملة" value={data.stats.completed_orders} icon={<CheckCircle />} color="text-emerald-600 bg-emerald-50" /><StatCard label="منتجات متاحة" value={data.stats.available_products} icon={<Package />} color="text-purple-600 bg-purple-50" /><StatCard label="محفظتي" value={`${Number(data.stats.wallet_balance ?? 0).toFixed(2)} ₪`} icon={<Wallet />} color="text-emerald-600 bg-emerald-50" /></>}</div><Card><CardContent className="p-5"><h2 className="font-bold">ترحيل اليوم</h2><p className="mt-1 text-sm text-muted-foreground">تصدير طلبات التوصيل لليوم الحالي بصيغة CSV.</p></CardContent></Card></div></AppLayout>;
}
