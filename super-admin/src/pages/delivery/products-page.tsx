import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { deliveryApi } from "@/api";

export function DeliveryProductsPage() {
  const [products, setProducts] = useState<Awaited<ReturnType<typeof deliveryApi.products>>>([]);
  useEffect(() => { void deliveryApi.products().then(setProducts); }, []);
  return <AppLayout title="منتجات جوع آخر الليل"><div className="space-y-6"><div><h1 className="text-2xl font-bold">منتجات جوع آخر الليل</h1><p className="text-sm text-muted-foreground">الكميات التي حددها أصحاب المطاعم</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{products.map((product) => <Card key={`${product.id}-${product.restaurant_name}`}><CardContent className="space-y-3 p-4"><div className="aspect-video overflow-hidden rounded-xl bg-muted">{product.image_url ? <img src={product.image_url} alt={product.product_name ?? ""} className="h-full w-full object-cover" /> : null}</div><div className="flex items-start justify-between gap-2"><div><h2 className="font-bold">{product.product_name}</h2><p className="text-xs text-primary">{product.restaurant_name}</p></div><span className="font-bold">{product.discounted_price}</span></div><p className="text-sm text-muted-foreground">{product.description}</p><div className="flex justify-between text-sm"><span>خصم {product.discount_percentage}%</span><span className="font-semibold">المتبقي: {product.remaining_quantity} من {product.available_quantity}</span></div></CardContent></Card>)}{products.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد منتجات مفعّلة حاليًا.</p> : null}</div></div></AppLayout>;
}
