import { useEffect, useMemo, useState } from "react";
import { Link2, Copy, QrCode, Download, Share2, ExternalLink, Loader2, CheckCircle2, BellRing, WalletCards } from "lucide-react";
import * as QRCode from "qrcode";
import config from "@/lib/config";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuthStore } from "@/store/auth";
import { useDirection } from "@/providers/display-provider";
import { useOwnerRestaurant, useRestaurantDashboard, useUpdateOwnerSettings } from "@/hooks/use-queries";
import { formatCurrency, getErrorMessage } from "@/lib/utils";
import { PaymentReceiptImage } from "@/components/payment-receipt-image";

function StatCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">{title}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}

function buildPublicUrl(slug: string): string {
  return new URL(`/r/${slug}`, config.customerAppUrl).toString();
}

export function OwnerOnlineOrderingPage() {
  const restaurant = useAuthStore((state) => state.restaurant);
  const slug = restaurant?.slug ?? "";
  const { t } = useDirection();
  const { data: dashboard, isLoading, isError, error, refetch } = useRestaurantDashboard(slug);
  const { data: restData } = useOwnerRestaurant(slug);
  const updateSettings = useUpdateOwnerSettings(slug);
  const publicUrl = useMemo(() => (slug ? buildPublicUrl(slug) : ""), [slug]);
  const [qrPng, setQrPng] = useState<string>("");
  const [qrSvg, setQrSvg] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);

  const settings = restData?.settings;
  const pickupEnabled = settings?.enable_takeaway ?? false;
  const deliveryEnabled = settings?.enable_delivery ?? false;
  const onlineOrderingEnabled = pickupEnabled || deliveryEnabled;

  useEffect(() => {
    let active = true;

    const generate = async () => {
      if (!publicUrl) {
        setQrPng("");
        setQrSvg("");
        return;
      }

      const [png, svg] = await Promise.all([
        QRCode.toDataURL(publicUrl, { width: 320, margin: 1 }),
        QRCode.toString(publicUrl, { type: "svg", width: 320, margin: 1 }),
      ]);

      if (active) {
        setQrPng(png);
        setQrSvg(svg);
      }
    };

    void generate();

    return () => {
      active = false;
    };
  }, [publicUrl]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2500);
  };

  const handleCopyLink = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = publicUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    showToast(t("link_copied_successfully"));
  };

  const handleShare = async () => {
    if (!publicUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: restaurant?.name ?? t("online_ordering_title"),
          text: restaurant?.name ?? t("online_ordering_title"),
          url: publicUrl,
        });
        return;
      } catch {
        // fall back to copy
      }
    }
    await handleCopyLink();
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    if (!qrPng) return;
    const link = document.createElement("a");
    link.href = qrPng;
    link.download = `${slug}-online-ordering.png`;
    link.click();
  };

  const handleDownloadSvg = () => {
    if (!qrSvg) return;
    downloadFile(qrSvg, `${slug}-online-ordering.svg`, "image/svg+xml");
  };

  const onToggle = async (key: "enable_takeaway" | "enable_delivery", value: boolean) => {
    try {
      await updateSettings.mutateAsync({ [key]: value });
      showToast(t("success_settings_saved"));
    } catch (toggleError) {
      showToast(getErrorMessage(toggleError, t("error_save_settings")));
    }
  };

  return (
    <AppLayout title={t("online_ordering_title")}>
      <div className="space-y-6">
        {toast ? (
          <Alert>
            <AlertDescription>{toast}</AlertDescription>
          </Alert>
        ) : null}

        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t("online_ordering_title")}</h2>
          <p className="text-sm text-muted-foreground">{t("online_ordering_subtitle")}</p>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertDescription>{getErrorMessage(error, t("error_load_dashboard"))}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5" />
                {t("public_ordering_link")}
              </CardTitle>
              <CardDescription>{publicUrl || "—"}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={handleCopyLink} disabled={!publicUrl}>
                  <Copy className="h-4 w-4" />
                  {t("copy_link")}
                </Button>
                <Button type="button" variant="outline" onClick={handleShare} disabled={!publicUrl}>
                  <Share2 className="h-4 w-4" />
                  {t("share")}
                </Button>
                <Button type="button" variant="outline" onClick={handleDownloadPng} disabled={!qrPng}>
                  <Download className="h-4 w-4" />
                  {t("download_png")}
                </Button>
                <Button type="button" variant="outline" onClick={handleDownloadSvg} disabled={!qrSvg}>
                  <QrCode className="h-4 w-4" />
                  {t("download_svg")}
                </Button>
                <Button type="button" variant="ghost" asChild>
                  <a href={publicUrl} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" />
                    Open
                  </a>
                </Button>
              </div>

              <div className="grid gap-4 md:grid-cols-[240px_1fr]">
                <div className="flex items-center justify-center rounded-2xl border bg-muted/30 p-4">
                  {qrPng ? (
                    <img src={qrPng} alt="Public ordering QR" className="h-52 w-52 rounded-xl bg-white p-3" />
                  ) : (
                    <div className="flex h-52 w-52 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
                      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <QrCode className="h-6 w-6" />}
                    </div>
                  )}
                </div>
                <div className="space-y-3 rounded-2xl border bg-muted/20 p-4">
                  <p className="text-sm font-semibold">{t("online_ordering_title")}</p>
                  <p className="text-sm text-muted-foreground">
                    {onlineOrderingEnabled ? t("online_ordering_subtitle") : t("online_ordering_closed")}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {pickupEnabled ? t("online_ordering_enable_pickup") : t("order_type_pickup")}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {deliveryEnabled ? t("online_ordering_enable_delivery") : t("order_type_delivery")}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("online_ordering_title")}</CardTitle>
              <CardDescription>{t("online_ordering_subtitle")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 rounded-2xl border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{t("online_ordering_enable_pickup")}</p>
                    <p className="text-sm text-muted-foreground">{t("online_ordering_enable_pickup_desc")}</p>
                  </div>
                  <Switch
                    checked={pickupEnabled}
                    disabled={updateSettings.isPending}
                    aria-label={t("online_ordering_enable_pickup")}
                    onCheckedChange={(checked) => { void onToggle("enable_takeaway", checked); }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{t("online_ordering_enable_delivery")}</p>
                    <p className="text-sm text-muted-foreground">{t("online_ordering_enable_delivery_desc")}</p>
                  </div>
                  <Switch
                    checked={deliveryEnabled}
                    disabled={updateSettings.isPending}
                    aria-label={t("online_ordering_enable_delivery")}
                    onCheckedChange={(checked) => { void onToggle("enable_delivery", checked); }}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{t("success_settings_saved")}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {isLoading || !dashboard ? (
            Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-24 rounded-2xl" />)
          ) : (
            <>
              <StatCard title={t("online_ordering_stats_today")} value={dashboard.online_ordering.today_orders.toString()} />
              <StatCard title={t("online_ordering_stats_revenue")} value={formatCurrency(dashboard.online_ordering.today_revenue)} />
              <StatCard title={t("online_ordering_stats_aov")} value={formatCurrency(dashboard.online_ordering.average_order_value)} />
              <StatCard title={t("online_ordering_stats_pickup")} value={dashboard.online_ordering.pickup_orders.toString()} />
            </>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {isLoading || !dashboard ? (
            Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-24 rounded-2xl" />)
          ) : (
            <>
              <StatCard title={t("online_ordering_stats_delivery")} value={dashboard.online_ordering.delivery_orders.toString()} />
              <StatCard title={t("online_ordering_stats_pending")} value={dashboard.online_ordering.pending_orders.toString()} />
              <StatCard title={t("online_ordering_stats_completed")} value={dashboard.online_ordering.completed_orders.toString()} />
            </>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {isLoading || !dashboard ? (
            Array.from({ length: 2 }).map((_, index) => <Skeleton key={index} className="h-24 rounded-2xl" />)
          ) : (
            <>
              <StatCard title={t("online_ordering_stats_cancelled")} value={dashboard.online_ordering.cancelled_orders.toString()} />
              <StatCard title={t("orders_title")} value={dashboard.stats.total_orders.toString()} />
            </>
          )}
        </div>

        {!isLoading && dashboard ? (
          <>
            <Card className="overflow-hidden border-emerald-200 bg-gradient-to-l from-emerald-600 to-teal-500 text-white shadow-lg">
              <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-white/80">رصيد محفظتك من الطلبات الإلكترونية</p>
                  <p className="mt-1 text-4xl font-bold">{Number(dashboard.online_ordering.wallet_balance).toFixed(2)} <span className="text-xl">₪</span></p>
                  <p className="mt-2 text-sm text-white/75">إجمالي صافي أسعار المنتجات في الطلبات المقبولة من الديليفري</p>
                </div>
                <WalletCards className="h-16 w-16 text-white/80" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><BellRing className="h-5 w-5 text-primary" /> إشعارات الطلبات المقبولة</CardTitle>
              </CardHeader>
              <CardContent>
                {dashboard.online_ordering.notifications.length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {dashboard.online_ordering.notifications.map((order) => (
                      <div key={order.order_number} className="rounded-2xl border bg-muted/30 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-bold">تم قبول طلب جديد من الديليفري</p>
                            <p className="mt-1 text-sm text-muted-foreground">طلب #{order.order_number}</p>
                            <p className="text-sm">{order.customer_name} · {order.customer_phone}</p>
                          </div>
                          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">مقبول</span>
                        </div>
                        <div className="mt-3 space-y-2 text-sm">
                          {order.items?.map((item) => (
                            <div key={item.id} className="flex items-center justify-between gap-3">
                              <span>{item.product_name_snapshot ?? item.offer_name_snapshot ?? "منتج"} × {item.quantity}</span>
                              <span className="font-bold">{item.line_total} ₪</span>
                            </div>
                          ))}
                          <p className="border-t pt-2 font-bold">صافي المنتجات: {order.subtotal} ₪</p>
                          {order.order_type === "delivery" ? <p>سعر التوصيل: {order.delivery_fee ?? "0.00"} ₪</p> : null}
                          <p className="font-bold">الإجمالي: {order.total} ₪</p>
                          {order.payments?.find((payment) => payment.receipt_url)?.receipt_url ? (
                            <PaymentReceiptImage url={order.payments.find((payment) => payment.receipt_url)?.receipt_url ?? ""} alt="إشعار الدفع" className="max-h-40 w-auto rounded-lg border object-contain" />
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="py-4 text-center text-sm text-muted-foreground">لا توجد طلبات مقبولة من الديليفري حتى الآن.</p>}
              </CardContent>
            </Card>
          </>
        ) : null}

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => refetch()} disabled={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Refresh
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
