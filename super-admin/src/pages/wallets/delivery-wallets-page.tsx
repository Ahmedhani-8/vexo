import { useEffect, useState } from "react";
import { RefreshCw, WalletCards } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { deliveryWalletApi } from "@/api";

type Wallet = Awaited<ReturnType<typeof deliveryWalletApi.list>>[number];

export function DeliveryWalletsPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [error, setError] = useState("");
  const [resettingId, setResettingId] = useState<number | null>(null);

  const load = async () => {
    try {
      setWallets(await deliveryWalletApi.list());
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر تحميل محافظ الديليفري.");
    }
  };

  useEffect(() => { void load(); }, []);

  const reset = async (wallet: Wallet) => {
    if (!window.confirm(`هل تريد تصفير محفظة ${wallet.name}؟`)) return;
    try {
      setResettingId(wallet.id);
      await deliveryWalletApi.reset(wallet.id);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر تصفير المحفظة.");
    } finally {
      setResettingId(null);
    }
  };

  return (
    <AppLayout title="محافظ الديليفري">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">محافظ الديليفري</h1>
            <p className="text-sm text-muted-foreground">صافي المنتجات ورسوم التوصيل لكل مطعم ومشروع منزلي.</p>
          </div>
          <Button variant="outline" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> تحديث</Button>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {wallets.map((wallet) => (
            <Card key={wallet.id}>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle>{wallet.name}</CardTitle>
                <WalletCards className="h-5 w-5 text-emerald-600" />
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">{wallet.type === "home_project" ? "مطعم بيتي" : "مطعم"}</p>
                <div className="grid gap-2 text-sm">
                  <div className="flex justify-between"><span>أسعار المنتجات</span><strong>{wallet.products_total.toFixed(2)} ₪</strong></div>
                  <div className="flex justify-between"><span>سعر التوصيل</span><strong>{wallet.delivery_total.toFixed(2)} ₪</strong></div>
                  <div className="flex justify-between border-t pt-2 text-base"><span>الإجمالي</span><strong>{wallet.total.toFixed(2)} ₪</strong></div>
                </div>
                <Button variant="destructive" className="w-full" disabled={resettingId === wallet.id} onClick={() => void reset(wallet)}>
                  {resettingId === wallet.id ? "جارٍ التصفير..." : "تصفير الحساب"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
        {wallets.length === 0 ? <p className="text-center text-sm text-muted-foreground">لا توجد محافظ حاليًا.</p> : null}
      </div>
    </AppLayout>
  );
}
