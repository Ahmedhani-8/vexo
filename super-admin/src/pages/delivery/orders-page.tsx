import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, FileDown, RefreshCw, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { deliveryApi } from "@/api";
import type { OwnerOrder } from "@/types";
import { playNewOrderSound, unlockNewOrderSound } from "@/hooks/use-order-notifications";
import { PaymentReceiptImage } from "@/components/payment-receipt-image";

export function DeliveryOrdersPage() {
  const [orders, setOrders] = useState<OwnerOrder[]>([]);
  const [error, setError] = useState("");
  const [newOrders, setNewOrders] = useState<OwnerOrder[]>([]);
  const seededRef = useRef(false);
  const knownIdsRef = useRef<Set<number>>(new Set());
  const knownStatusesRef = useRef<Map<number, string>>(new Map());
  const navigate = useNavigate();

  const load = async () => {
    try {
      const nextOrders = (await deliveryApi.list({ per_page: 100 })).data;
      if (seededRef.current) {
        const newOrders = nextOrders.filter((order) => (
          !knownIdsRef.current.has(order.id)
          || (knownStatusesRef.current.get(order.id) === "pending" && order.order_status === "confirmed")
        ));
        if (newOrders.length > 0) {
          setNewOrders((current) => [
            ...newOrders.filter((order) => !current.some((existing) => existing.id === order.id)),
            ...current,
          ].slice(0, 5));
          playNewOrderSound();
        }
      }
      knownIdsRef.current = new Set(nextOrders.map((order) => order.id));
      knownStatusesRef.current = new Map(nextOrders.map((order) => [order.id, order.order_status]));
      seededRef.current = true;
      setOrders(nextOrders);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load delivery orders.");
    }
  };

  useEffect(() => {
    window.dispatchEvent(new Event("vexo:delivery-orders-opened"));
    const unlockAudio = () => unlockNewOrderSound();
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    void load();
    const timer = window.setInterval(() => { void load(); }, 3000);
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.clearInterval(timer);
    };
  }, []);

  const deleteArchivedOrders = async () => {
    if (!window.confirm("هل أنت متأكد من حذف سجل طلبات اليوم بعد الترحيل؟")) return;
    try {
      const result = await deliveryApi.deleteArchivedOrders();
      setNewOrders([]);
      setError(`تم حذف ${result.deleted_orders} طلبًا من السجل.`);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "يجب ترحيل اليوم قبل حذف السجل.");
    }
  };

  const update = async (orderNumber: string, status: "confirmed" | "rejected") => {
    await deliveryApi.status(orderNumber, status);
    await load();
  };

  return (
    <AppLayout title="Late Night Delivery / ديليفري جوع آخر الليل">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Late Night Delivery / ديليفري جوع آخر الليل</h1>
          <p className="text-sm text-muted-foreground">طلبات جوع آخر الليل فقط / Late Night orders only</p>
        </div>
        {newOrders.length > 0 ? (
          <div role="alert" aria-live="assertive" className="fixed end-4 top-20 z-50 flex w-[min(calc(100vw-2rem),28rem)] items-center gap-3 rounded-xl border-2 border-orange-400/70 bg-background p-4 text-orange-700 shadow-2xl dark:text-orange-300">
            {newOrders[0].payments?.find((payment) => payment.receipt_url)?.receipt_url ? (
              <a
                href={newOrders[0].payments.find((payment) => payment.receipt_url)?.receipt_url ?? ""}
                target="_blank"
                rel="noreferrer"
                className="shrink-0"
              >
                <img
                  src={newOrders[0].payments.find((payment) => payment.receipt_url)?.receipt_url ?? ""}
                  alt="إشعار الدفع"
                  className="h-12 w-12 rounded-lg object-cover"
                />
              </a>
            ) : newOrders[0].items?.[0]?.image_url ? (
              <img
                src={newOrders[0].items[0].image_url ?? ""}
                alt=""
                className="h-12 w-12 shrink-0 rounded-lg object-cover"
              />
            ) : <Bell className="h-5 w-5 shrink-0" />}
            <div className="flex-1">
              <strong className="text-base">طلب جديد وصل</strong>
              <p className="mt-1 text-base font-black tracking-wide">رقم مميز: {newOrders[0].order_number}</p>
              <p className="text-sm">{newOrders[0].customer_name} · {newOrders[0].customer_phone}</p>
              <p className="text-sm">{newOrders[0].delivery_address}</p>
              {newOrders[0].delivery_landmark ? <p className="text-sm">المعلم: {newOrders[0].delivery_landmark}</p> : null}
              {newOrders[0].delivery_notes ? <p className="text-sm">ملاحظات التوصيل: {newOrders[0].delivery_notes}</p> : null}
              <p className="text-sm">المنطقة: {newOrders[0].delivery_zone?.name ?? "—"}</p>
              <p className="text-sm">
                {newOrders[0].items?.map((item) => `${item.product_name_snapshot ?? item.offer_name_snapshot ?? "منتج"} × ${item.quantity}`).join("، ")}
              </p>
              <p className="text-sm">طريقة الدفع: {newOrders[0].payment_method ?? "—"} · حالة الدفع: {newOrders[0].payment_status}</p>
              <p className="text-sm">صافي المنتجات: {newOrders[0].subtotal} ₪ · التوصيل: {newOrders[0].delivery_fee ?? "0.00"} ₪</p>
              <p className="text-sm font-bold">الإجمالي: {newOrders[0].total} ₪</p>
              {newOrders[0].payments?.find((payment) => payment.receipt_url)?.receipt_url ? (
                <a
                  href={newOrders[0].payments.find((payment) => payment.receipt_url)?.receipt_url ?? ""}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold underline"
                >
                  فتح إشعار الدفع
                </a>
              ) : null}
            </div>
            <Button size="sm" variant="outline" onClick={() => setNewOrders([])}>تمت المراجعة</Button>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void deliveryApi.rollover()}>
            <FileDown className="h-4 w-4" /> ترحيل اليوم
          </Button>
          <Button variant="destructive" onClick={() => void deleteArchivedOrders()}>
            <Trash2 className="h-4 w-4" /> حذف السجل
          </Button>
          <Button variant="outline" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" /> تحديث
          </Button>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <Card key={order.order_number} className={`cursor-pointer transition hover:border-primary/60 ${newOrders.some((newOrder) => newOrder.order_number === order.order_number) ? "border-2 border-orange-500 shadow-[0_0_24px_rgba(249,115,22,0.3)]" : ""}`} onClick={() => navigate(`/delivery/orders/${encodeURIComponent(order.order_number)}`)}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex flex-wrap items-center gap-2 font-bold">
                    <span className="font-mono">#{order.order_number}</span>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">الرقم المميز</span>
                    {newOrders.some((newOrder) => newOrder.order_number === order.order_number) ? <span className="rounded-full bg-orange-500 px-2 py-0.5 text-xs text-white">جديد</span> : null}
                  </h2>
                  <span className="text-sm text-primary">{order.restaurant?.name ?? order.restaurant_id}</span>
                </div>
                <p>{order.restaurants?.map((restaurant) => restaurant.name).join("، ") ?? order.restaurant?.name} · {order.customer_name} · {order.customer_phone}</p>
                <p className="text-sm text-muted-foreground">{order.delivery_address}</p>
                <p className="text-sm text-muted-foreground">{order.delivery_zone?.name ?? "—"}</p>
                <p className="font-bold">{order.total}</p>
                <p className="text-sm font-semibold text-primary">سعر التوصيل: {order.delivery_fee ?? "0.00"}</p>
                {order.payments?.find((payment) => payment.receipt_url)?.receipt_url ? (
                  <PaymentReceiptImage
                    url={order.payments.find((payment) => payment.receipt_url)?.receipt_url ?? ""}
                    alt="إشعار الدفع"
                    className="h-16 w-16 rounded-lg border object-cover"
                  />
                ) : null}
                {order.order_status === "pending" ? (
                  <div className="flex gap-2" onClick={(event) => event.stopPropagation()}>
                    <Button onClick={() => void update(order.order_number, "confirmed")}>Accept / موافقة</Button>
                    <Button variant="destructive" onClick={() => void update(order.order_number, "rejected")}>Reject / رفض</Button>
                  </div>
                ) : <p className="text-sm font-semibold">{order.order_status}</p>}
              </CardContent>
            </Card>
          ))}
          {orders.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد طلبات حالياً.</p> : null}
        </div>
      </div>
    </AppLayout>
  );
}
