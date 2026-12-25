import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { deliveryApi } from "@/api";
import type { OwnerOrder, OwnerOrderItem } from "@/types";
import { PaymentReceiptImage } from "@/components/payment-receipt-image";

export function DeliveryOrderDetailsPage() {
  const { orderNumber = "" } = useParams();
  const [order, setOrder] = useState<OwnerOrder | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderNumber) return;
    void deliveryApi.get(orderNumber).then(setOrder).catch((reason) => {
      setError(reason instanceof Error ? reason.message : "تعذر تحميل الطلب.");
    });
  }, [orderNumber]);

  return (
    <AppLayout title={`تفاصيل الطلب / ${orderNumber}`}>
      <div className="space-y-6">
        <Link to="/delivery/orders"><Button variant="outline"><ArrowLeft className="h-4 w-4" /> العودة للطلبات</Button></Link>
        {error ? <Card className="border-destructive/50"><CardContent className="p-5 text-destructive">{error}</CardContent></Card> : null}
        {order ? (
          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold">طلب #{order.order_number}</h1>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold">{order.order_status}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <p><strong>المطاعم:</strong> {(order.restaurants?.map((restaurant) => restaurant.name).join("، ")) ?? order.restaurant?.name ?? order.restaurant_id}</p>
                <p><strong>العميل:</strong> {order.customer_name} · {order.customer_phone}</p>
                <p><strong>المنطقة:</strong> {order.delivery_zone?.name ?? "—"}</p>
                <p><strong>العنوان:</strong> {order.delivery_address ?? "—"}</p>
                {order.delivery_landmark ? <p><strong>المعلم:</strong> {order.delivery_landmark}</p> : null}
              </div>
              <div className="border-t pt-4">
                <h2 className="font-bold">المنتجات</h2>
                <div className="mt-3 space-y-4">
                  {Object.entries((order.items ?? []).reduce<Record<string, OwnerOrderItem[]> >((groups, item: OwnerOrderItem) => {
                    const restaurantName = item.restaurant?.name ?? order.restaurant?.name ?? "المطعم";
                    groups[restaurantName] = [...(groups[restaurantName] ?? []), item];
                    return groups;
                  }, {})).map(([restaurantName, items]) => (
                    <div key={restaurantName}>
                      <p className="mb-1 font-semibold text-primary">{restaurantName}</p>
                      <div className="space-y-2">
                        {(items ?? []).map((item) => <div key={item.id} className="flex justify-between"><span>{item.product_name_snapshot} × {item.quantity}</span><span>{item.line_total}</span></div>)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t pt-4 space-y-2">
                <p><strong>صافي المنتجات:</strong> {order.subtotal} ₪</p>
                <p><strong>سعر التوصيل:</strong> {order.delivery_fee ?? "0.00"} ₪</p>
              </div>
              {order.payments?.find((payment) => payment.receipt_url)?.receipt_url ? (
                <div className="border-t pt-4">
                  <h2 className="font-bold">إشعار الدفع</h2>
                  <div className="mt-3 w-fit">
                    <PaymentReceiptImage
                      url={order.payments.find((payment) => payment.receipt_url)?.receipt_url ?? ""}
                      alt="إشعار الدفع"
                      className="max-h-64 w-auto rounded-xl border object-contain"
                    />
                  </div>
                </div>
              ) : null}
              <p className="border-t pt-4 text-xl font-bold">الإجمالي: {order.total}</p>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </AppLayout>
  );
}
