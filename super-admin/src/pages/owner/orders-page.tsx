import { useState, useEffect, useRef, useCallback } from "react";
import {
  RefreshCw,
  Clock,
  Package,
  CheckCircle,
  XCircle,
  Search,
  X,
  ChevronRight,
  ShoppingBag,
  Loader2,
  AlertTriangle,
  Trash2,
  BellRing,
  Hash,
} from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { PaymentReceiptImage } from "@/components/payment-receipt-image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Pagination } from "@/components/ui/pagination";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useOwnerCashierOrders as useCashierOrders, useOwnerOrderStatusCounts as useOrderStatusCounts, useUpdateOwnerOrderStatus as useUpdateOrderStatus, useOwnerWaiterCalls, useServeOwnerWaiterCall } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
import { useDirection } from "@/providers/display-provider";
import { formatCurrency, formatDate, formatLocalizedDate, formatLocalizedTime, statusColor, getErrorMessage, getErrorStatus, cn } from "@/lib/utils";
import { isPickupOrder } from "@/lib/order-display";
import { orderStatusLabel, paymentStatusLabel, sourceLabel, orderTypeLabel, orderTypeBadge, orderActionLabel, paymentMethodLabel, paymentProviderLabel, ORDER_TYPE_ICONS } from "@/lib/order-status";
import type { Order } from "@/types";
import { ownerDailyRolloverApi } from "@/api";

const PER_PAGE = 15;

const statusFlow: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

const statusIcons: Record<string, typeof Clock> = {
  pending: Clock,
  confirmed: CheckCircle,
  preparing: Package,
  ready: CheckCircle,
  completed: CheckCircle,
  cancelled: XCircle,
};

function deliveryZoneName(order: Order): string | null {
  return order.delivery_zone?.name ?? null;
}

function hasDeliveryDetails(order: Order): boolean {
  return Boolean(
    order.delivery_zone?.name ||
      order.delivery_address ||
      order.delivery_landmark ||
      order.delivery_notes,
  );
}

export function OwnerOrdersPage() {
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";
  const setPendingOrderCount = useAuthStore((s) => s.setPendingOrderCount);

  const [statusFilter, setStatusFilter] = useState("all");
  const [orderTypeFilter, setOrderTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelConfirmOrder, setCancelConfirmOrder] = useState<Order | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingOrders, setDeletingOrders] = useState(false);
  const { isRTL, t, locale, timezone } = useDirection();

  const statusTabs = [
    { value: "all", label: t('tab_all') },
    { value: "pending", label: t('tab_pending') },
    { value: "confirmed", label: t('tab_confirmed') },
    { value: "preparing", label: t('tab_preparing') },
    { value: "ready", label: t('tab_ready') },
    { value: "completed", label: t('tab_completed') },
    { value: "cancelled", label: t('tab_cancelled') },
  ];

  const statusLabels: Record<string, string> = {
    pending: t('order_status_pending'),
    confirmed: t('order_status_confirmed'),
    preparing: t('order_status_preparing'),
    ready: t('order_status_ready'),
    completed: t('order_status_completed'),
    cancelled: t('order_status_cancelled'),
    rejected: t('order_status_rejected'),
  };

  const prevOrderIdsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    setPage(1);
  }, [statusFilter, orderTypeFilter, search]);

  const queryParams: Record<string, string | number> = { page, per_page: PER_PAGE };
  if (statusFilter !== "all") queryParams.status = statusFilter;
  if (orderTypeFilter !== "all") queryParams.order_type = orderTypeFilter;
  if (search) queryParams.search = search;

  const { data, isLoading, refetch, isFetching } = useCashierOrders(slug, queryParams);
  const { data: statusCounts } = useOrderStatusCounts(slug);
  const { data: waiterCalls = [] } = useOwnerWaiterCalls(slug);
  const serveWaiterCall = useServeOwnerWaiterCall(slug);
  const updateStatus = useUpdateOrderStatus(slug);

  const orders = data?.data ?? [];

  // Update pending count for badge in top nav
  useEffect(() => {
    if (!data?.data) return;
    const currentIds = new Set(data.data.map((o) => o.id));
    prevOrderIdsRef.current = currentIds;

    const pendingCount = data.data.filter((o) => o.order_status === "pending" || o.order_status === "confirmed").length;
    setPendingOrderCount(pendingCount);
  }, [data, setPendingOrderCount]);

  const handleStatusChange = async (orderNumber: string, newStatus: string, orderId: number) => {
    setUpdatingOrderId(orderId);
    try {
      await updateStatus.mutateAsync({ orderNumber, status: newStatus });
      setSuccessMsg(`Order ${orderNumber} moved to ${statusLabels[newStatus] ?? newStatus}.`);
      setTimeout(() => setSuccessMsg(""), 3000);
      setSelectedOrder(null);
      setCancelConfirmOrder(null);
    } catch {
      // error shown via mutation state
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const openDetails = useCallback((order: Order) => {
    setSelectedOrder(order);
  }, []);

  const handleDeleteArchivedOrders = async () => {
    setDeletingOrders(true);
    try {
      const result = await ownerDailyRolloverApi.deleteArchivedOrders(slug);
      setSuccessMsg(
        isRTL
          ? `تمت إزالة ${result.deleted_orders} طلبًا من قائمة الطلبات.`
          : `${result.deleted_orders} ${t("orders_delete_success")}`,
      );
      setDeleteConfirmOpen(false);
      await refetch();
    } catch (requestError) {
      setSuccessMsg(
        getErrorStatus(requestError) === 422
          ? t("orders_delete_rollover_required")
          : getErrorMessage(requestError, t("error_network")),
      );
    } finally {
      setDeletingOrders(false);
    }
  };

  return (
    <AppLayout title={t('orders_title')}>
      <div className="space-y-6">
        {successMsg && (
          <Alert variant="success">
            <AlertDescription>{successMsg}</AlertDescription>
          </Alert>
        )}

        {updateStatus.isError && (
          <Alert variant="destructive">
            <AlertDescription>
              {getErrorMessage(updateStatus.error, "Failed to update order status.")}
            </AlertDescription>
          </Alert>
        )}

        {waiterCalls.length > 0 && (
          <Card
            className="border-2 border-transparent bg-gradient-to-r from-orange-500/20 via-amber-400/10 to-orange-600/20 shadow-[0_0_24px_rgba(249,115,22,0.22)]"
            style={{
              borderImage: `linear-gradient(90deg, ${restaurant?.settings?.primary_color ?? "#f97316"}, #f59e0b, ${restaurant?.settings?.primary_color ?? "#f97316"}) 1`,
            }}
          >
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center gap-2">
                <BellRing className="h-5 w-5 text-brand-600" />
                <h2 className="font-semibold">{t("waiter_calls_title")}</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {waiterCalls.map((call) => (
                  <div
                    key={call.id}
                    className="flex items-center gap-3 rounded-xl border border-orange-400/30 bg-background/80 p-3 shadow-sm"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-[0_4px_12px_rgba(249,115,22,0.28)]">
                      <div className="text-center">
                        <Hash className="mx-auto h-3.5 w-3.5" />
                        <span className="text-lg font-bold leading-none">{call.table.table_number}</span>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-medium text-muted-foreground">{t("waiter_call_number")}</p>
                        <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-sm font-bold text-orange-500">
                          {call.table.table_number}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold">
                        {call.table.name ?? `${t("waiter_call_table")} ${call.table.table_number}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatLocalizedTime(call.called_at, locale, timezone)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 border-orange-400/40 hover:border-orange-500 hover:bg-orange-500/10"
                      onClick={() => serveWaiterCall.mutate(call.id)}
                      disabled={serveWaiterCall.isPending}
                    >
                      {t("waiter_call_serve")}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Controls Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-3 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search order #, phone, or name..."
                className="ps-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 hover:bg-muted cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteConfirmOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              {t("orders_delete_archived")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Status Tabs */}
        <Tabs>
          <TabsList>
            {statusTabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                isActive={statusFilter === tab.value}
                onClick={() => setStatusFilter(tab.value)}
              >
                {tab.label}
                {tab.value !== "all" && statusCounts?.[tab.value] != null && (
                  <span className="ms-1.5 text-xs opacity-70">
                    ({statusCounts[tab.value]})
                  </span>
                )}
                {tab.value === "all" && statusCounts?.total != null && (
                  <span className="ms-1.5 text-xs opacity-70">
                    ({statusCounts.total})
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Order Type Tabs */}
        <Tabs>
          <TabsList>
            {[
              { value: "all", label: t('tab_all') },
              { value: "dine_in", label: `${ORDER_TYPE_ICONS.dine_in} ${t('order_type_dine_in')}` },
              { value: "takeaway", label: `${ORDER_TYPE_ICONS.takeaway} ${t('order_type_pickup')}` },
              { value: "delivery", label: `${ORDER_TYPE_ICONS.delivery} ${t('order_type_delivery')}` },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                isActive={orderTypeFilter === tab.value}
                onClick={() => setOrderTypeFilter(tab.value)}
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {/* Order Grid */}
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-5">
                  <Skeleton className="mb-3 h-5 w-24" />
                  <Skeleton className="mb-2 h-4 w-32" />
                  <Skeleton className="mb-2 h-4 w-20" />
                  <Skeleton className="mb-2 h-4 w-40" />
                  <Skeleton className="h-8 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <ShoppingBag className="mb-4 h-12 w-12 text-muted-foreground/50" />
              <h3 className="text-lg font-medium">No orders found</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {search
                  ? "No orders match your search."
                  : statusFilter !== "all"
                    ? `No ${statusFilter} orders at the moment.`
                    : "Orders will appear here when customers place them."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {orders.map((order) => {
              const Icon = statusIcons[order.order_status] ?? Clock;
              const itemCount = order.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

              return (
                <Card
                  key={order.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => openDetails(order)}
                >
                  <CardContent className="p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold">{order.order_number}</span>
                      <div className="flex items-center gap-2">
                        {order.order_type && (
                          <Badge className={orderTypeBadge(order.order_type).color}>
                            <span className="me-1">{orderTypeBadge(order.order_type).icon}</span>
                            {orderTypeLabel(t, order.order_type)}
                          </Badge>
                        )}
                        <Badge className={statusColor(order.order_status)}>
                          <Icon className="me-1 h-3 w-3" />
                          {orderStatusLabel(t, order.order_status)}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-1 text-sm">
                      {order.customer_name && (
                        <p className="font-medium">{order.customer_name}</p>
                      )}
                      <p className="text-muted-foreground">{order.customer_phone}</p>
                      {order.table && (
                        <p className="text-muted-foreground">
                          {t('label_table')} {order.table.table_number}
                          {order.table.name ? ` — ${order.table.name}` : ""}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-foreground">
                          {formatCurrency(parseFloat(order.total))}
                        </span>
                        <Badge
                          variant={order.payment_status === "paid" ? "success" : "warning"}
                          className="text-xs"
                        >
                          {paymentStatusLabel(t, order.payment_status)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <ShoppingBag className="h-3 w-3" />
                        {itemCount}
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {order.placed_at ? formatDate(order.placed_at) : "—"}
                      </span>
                      <ChevronRight className={cn("h-4 w-4 text-muted-foreground", isRTL && "rotate-180")} />
                    </div>

                    {statusFlow[order.order_status]?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {statusFlow[order.order_status].map((next) => {
                          const isUpdating = updatingOrderId === order.id;
                          return (
                            <Button
                              key={next}
                              size="sm"
                              variant={next === "cancelled" ? "destructive" : "default"}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (next === "cancelled") {
                                  setCancelConfirmOrder(order);
                                } else {
                                  handleStatusChange(order.order_number, next, order.id);
                                }
                              }}
                              disabled={isUpdating}
                            >
                              {isUpdating && (
                                <Loader2 className="me-1 h-3 w-3 animate-spin" />
                              )}
                              {orderActionLabel(t, next)}
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Pagination meta={data?.meta ?? null} onPageChange={setPage} />

        {/* Order Details Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            {selectedOrder && (
              <>
                <DialogHeader>
                  <DialogTitle className="font-mono">{selectedOrder.order_number}</DialogTitle>
                  <DialogDescription>
                    {formatDate(selectedOrder.placed_at ?? selectedOrder.created_at)}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  {/* Status Badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={statusColor(selectedOrder.order_status)}>
                      {statusLabels[selectedOrder.order_status] ?? selectedOrder.order_status}
                    </Badge>
                    <Badge variant={selectedOrder.payment_status === "paid" ? "success" : "warning"}>
                      {t('label_payment_status')}: {paymentStatusLabel(t, selectedOrder.payment_status)}
                    </Badge>
                    {selectedOrder.source && (
                      <Badge variant="outline">{t('label_source')}: {sourceLabel(t, selectedOrder.source)}</Badge>
                    )}
                    {selectedOrder.order_type && (
                      <Badge variant="outline">{t('label_order_type')}: {orderTypeBadge(selectedOrder.order_type).icon} {orderTypeLabel(t, selectedOrder.order_type)}</Badge>
                    )}
                  </div>

                  {/* Customer & Table Info */}
                  <div className="rounded-lg border p-3 text-sm space-y-1">
                    {selectedOrder.customer_name && selectedOrder.customer_name !== "Guest" && (
                      <p><span className="text-muted-foreground">{t('customer')}:</span> {selectedOrder.customer_name}</p>
                    )}
                    <p><span className="text-muted-foreground">{t('label_phone')}:</span> {
                      selectedOrder.customer_phone !== "0000000000"
                        ? selectedOrder.customer_phone
                        : selectedOrder.payments?.find((payment) => payment.payment_phone)?.payment_phone ?? selectedOrder.customer_phone
                    }</p>
                    <p><span className="text-muted-foreground">{t('label_order_status')}:</span> {statusLabels[selectedOrder.order_status] ?? selectedOrder.order_status}</p>
                    <p><span className="text-muted-foreground">{t('label_payment_status')}:</span> {paymentStatusLabel(t, selectedOrder.payment_status)}</p>
                    <p><span className="text-muted-foreground">{t('label_source')}:</span> {sourceLabel(t, selectedOrder.source)}</p>
                    <p><span className="text-muted-foreground">{t('label_order_type')}:</span> {orderTypeLabel(t, selectedOrder.order_type)}</p>
                    {selectedOrder.table && (
                      <p>
                        <span className="text-muted-foreground">{t('label_table')}:</span>{" "}
                        {selectedOrder.table.table_number}
                        {selectedOrder.table.name ? ` — ${selectedOrder.table.name}` : ""}
                        {selectedOrder.table.capacity ? ` (${selectedOrder.table.capacity} ${t('capacity')})` : ""}
                      </p>
                    )}
                    {selectedOrder.notes && (
                      <p className="italic"><span className="text-muted-foreground">{t('label_notes')}:</span> {selectedOrder.notes}</p>
                    )}
                  </div>

                  {/* Delivery Information */}
                  {selectedOrder.order_type === "delivery" && hasDeliveryDetails(selectedOrder) && (
                    <>
                      <h4 className="text-sm font-medium">{t('order_details_delivery_info')}</h4>
                      <div className="rounded-lg border p-3 text-sm space-y-2">
                        {deliveryZoneName(selectedOrder) && (
                          <div>
                            <p className="text-xs text-muted-foreground">{t('label_delivery_zone')}</p>
                            <p className="font-medium break-words">{deliveryZoneName(selectedOrder)}</p>
                          </div>
                        )}
                        {selectedOrder.delivery_address && (
                          <div>
                            <p className="text-xs text-muted-foreground">{t('label_delivery_address')}</p>
                            <p className="font-medium break-words">{selectedOrder.delivery_address}</p>
                          </div>
                        )}
                        {selectedOrder.delivery_landmark && (
                          <div>
                            <p className="text-xs text-muted-foreground">{t('label_delivery_landmark')}</p>
                            <p className="font-medium break-words">{selectedOrder.delivery_landmark}</p>
                          </div>
                        )}
                        {selectedOrder.delivery_notes && (
                          <div>
                            <p className="text-xs text-muted-foreground">{t('label_delivery_notes')}</p>
                            <p className="font-medium break-words">{selectedOrder.delivery_notes}</p>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  {/* Pickup Information */}
                  {isPickupOrder(selectedOrder) && selectedOrder.pickup_at && (
                    <>
                      <h4 className="text-sm font-medium">{t('pickup_information')}</h4>
                      <div className="rounded-lg border p-3 text-sm space-y-1">
                        <div className="text-xs text-muted-foreground">{t('requested_pickup_time')}</div>
                        <div className="space-y-1">
                          <div className="text-sm text-muted-foreground">
                            {formatLocalizedDate(selectedOrder.pickup_at, locale, timezone)}
                          </div>
                          <div dir="ltr" className="text-base font-semibold text-foreground">
                            {formatLocalizedTime(selectedOrder.pickup_at, locale, timezone)}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  <Separator />

                  {/* Order Items */}
                  <div>
                    <h4 className="mb-2 text-sm font-medium">{t('label_items')}</h4>
                    <div className="space-y-2">
                      {selectedOrder.items?.map((item) => (
                        <div key={item.id} className="flex items-start justify-between text-sm gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{item.offer_name_snapshot ?? item.product_name_snapshot}</p>
                            <p className="text-muted-foreground">
                              {formatCurrency(parseFloat(item.unit_price_snapshot))} x {item.quantity}
                            </p>
                            {item.restaurant_offer_id && item.offer_items_snapshot?.length ? (
                              <div className="mt-1 text-xs text-muted-foreground">
                                <p className="font-medium">Contains:</p>
                                {item.offer_items_snapshot.map((component) => (
                                  <p key={`${item.id}-${component.product_id}`}>
                                    {component.quantity * item.quantity} × {component.product_name}
                                  </p>
                                ))}
                              </div>
                            ) : null}
                            {item.notes && (
                              <p className="text-xs italic text-muted-foreground">{item.notes}</p>
                            )}
                          </div>
                          <span className="font-medium whitespace-nowrap">
                            {formatCurrency(parseFloat(item.line_total))}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  {/* Pricing Breakdown */}
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('label_products')}</span>
                      <span>{formatCurrency(parseFloat(selectedOrder.subtotal))}</span>
                    </div>
                    {parseFloat(selectedOrder.discount_total) > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>{t('label_discount')}</span>
                        <span>-{formatCurrency(parseFloat(selectedOrder.discount_total))}</span>
                      </div>
                    )}
                    {parseFloat(selectedOrder.tax_total) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t('label_tax')}</span>
                        <span>{formatCurrency(parseFloat(selectedOrder.tax_total))}</span>
                      </div>
                    )}
                    {parseFloat(selectedOrder.service_charge_total) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t('label_service_charge')}</span>
                        <span>{formatCurrency(parseFloat(selectedOrder.service_charge_total))}</span>
                      </div>
                    )}
                    {selectedOrder.order_type === "delivery" && selectedOrder.delivery_fee != null && selectedOrder.delivery_fee !== "" && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t('label_delivery_fee')}</span>
                        <span>{formatCurrency(parseFloat(selectedOrder.delivery_fee))}</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between text-base font-semibold">
                      <span>{t('total')}</span>
                      <span>{formatCurrency(parseFloat(selectedOrder.total))}</span>
                    </div>
                  </div>

                  {/* Payment Info */}
                  {selectedOrder.payments && selectedOrder.payments.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="mb-2 text-sm font-medium">{t('label_payment')}</h4>
                        <div className="space-y-2">
                          {selectedOrder.payments.map((p) => (
                            <div key={p.id} className="rounded-lg border p-3 text-sm space-y-2">
                              <div>
                                <p className="text-xs text-muted-foreground">{t('label_payment_method')}</p>
                                <p className="font-medium break-words">
                                  {(selectedOrder.payment_method ?? p.payment_method)
                                    ? paymentMethodLabel(t, selectedOrder.payment_method ?? p.payment_method)
                                    : paymentProviderLabel(t, p.provider)}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">{t('label_payment_status')}</p>
                                <p className="font-medium break-words">{paymentStatusLabel(t, p.status)}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">{t('label_amount')}</p>
                                <p className="font-medium break-words">{formatCurrency(parseFloat(p.amount))}</p>
                              </div>
                              {p.receipt_url ? (
                                <div className="overflow-hidden rounded-lg border">
                                  <PaymentReceiptImage url={p.receipt_url} alt={t('label_payment_receipt')} className="max-h-56 w-full object-contain" />
                                </div>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Status Actions */}
                  {statusFlow[selectedOrder.order_status]?.length > 0 && (
                    <>
                      <Separator />
                      <div className="flex flex-wrap gap-2">
                        {statusFlow[selectedOrder.order_status].map((next) => {
                          const isUpdating = updatingOrderId === selectedOrder.id;
                          return (
                            <Button
                              key={next}
                              variant={next === "cancelled" ? "destructive" : "default"}
                              onClick={() => {
                                if (next === "cancelled") {
                                  setCancelConfirmOrder(selectedOrder);
                                  setSelectedOrder(null);
                                } else {
                                  handleStatusChange(selectedOrder.order_number, next, selectedOrder.id);
                                }
                              }}
                              disabled={isUpdating}
                            >
                              {isUpdating && (
                                <Loader2 className="me-1 h-4 w-4 animate-spin" />
                              )}
                              {orderActionLabel(t, next)}
                            </Button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
        {/* Cancel Confirmation Dialog */}
        <Dialog open={!!cancelConfirmOrder} onOpenChange={() => setCancelConfirmOrder(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                {t('action_cancel_order')}
              </DialogTitle>
              <DialogDescription>
                {t('confirm_cancel_order').replace("{order_number}", cancelConfirmOrder?.order_number ?? "")}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCancelConfirmOrder(null)}>
                {t('keep_order')}
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (cancelConfirmOrder) {
                    handleStatusChange(cancelConfirmOrder.order_number, "cancelled", cancelConfirmOrder.id);
                  }
                }}
                disabled={updatingOrderId === (cancelConfirmOrder?.id ?? null)}
              >
                {updatingOrderId === (cancelConfirmOrder?.id ?? null) && (
                  <Loader2 className="me-1 h-4 w-4 animate-spin" />
                )}
                {t('yes_cancel_order')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                {t("orders_delete_confirm_title")}
              </DialogTitle>
              <DialogDescription>
                {t("orders_delete_confirm_desc")}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)} disabled={deletingOrders}>{t("cancel")}</Button>
              <Button variant="destructive" onClick={() => void handleDeleteArchivedOrders()} disabled={deletingOrders}>
                {deletingOrders ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {t("orders_delete_confirm_action")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
