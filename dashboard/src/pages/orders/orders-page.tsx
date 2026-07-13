import { useState, useEffect, useRef, useCallback } from "react";
import {
  RefreshCw,
  Clock,
  Package,
  CheckCircle,
  XCircle,
  Search,
  X,
  Bell,
  ChevronRight,
  ShoppingBag,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCashierOrders, useUpdateOrderStatus } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
import { formatCurrency, formatDate, statusColor, getErrorMessage } from "@/lib/utils";
import type { Order } from "@/types";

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

const statusTabs = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
];

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function OrdersPage() {
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";
  const currency = restaurant?.currency ?? "USD";
  const setPendingOrderCount = useAuthStore((s) => s.setPendingOrderCount);

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelConfirmOrder, setCancelConfirmOrder] = useState<Order | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [newOrderFlash, setNewOrderFlash] = useState<string | null>(null);

  const prevOrderIdsRef = useRef<Set<number>>(new Set());

  const queryParams: Record<string, string | number> = { per_page: 50 };
  if (statusFilter !== "all") queryParams.status = statusFilter;
  if (search) queryParams.search = search;

  const { data, isLoading, refetch, isFetching } = useCashierOrders(slug, queryParams);
  const updateStatus = useUpdateOrderStatus(slug);

  const orders = data?.data ?? [];

  // Detect new orders for notification
  useEffect(() => {
    if (!data?.data) return;
    const currentIds = new Set(data.data.map((o) => o.id));
    if (prevOrderIdsRef.current.size > 0) {
      for (const id of currentIds) {
        if (!prevOrderIdsRef.current.has(id)) {
          setNewOrderFlash(String(id));
          setTimeout(() => setNewOrderFlash(null), 3000);
          break;
        }
      }
    }
    prevOrderIdsRef.current = currentIds;

    const pendingCount = data.data.filter((o) => o.order_status === "pending" || o.order_status === "confirmed").length;
    setPendingOrderCount(pendingCount);
  }, [data, setPendingOrderCount]);

  const handleStatusChange = async (orderNumber: string, newStatus: string) => {
    try {
      await updateStatus.mutateAsync({ orderNumber, status: newStatus });
      setSuccessMsg(`Order ${orderNumber} moved to ${statusLabels[newStatus] ?? newStatus}.`);
      setTimeout(() => setSuccessMsg(""), 3000);
      setSelectedOrder(null);
      setCancelConfirmOrder(null);
    } catch {
      // error shown via mutation state
    }
  };

  const openDetails = useCallback((order: Order) => {
    setSelectedOrder(order);
  }, []);

  return (
    <AppLayout title="Orders">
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

        {/* Controls Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-3 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search order #, phone, or name..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 hover:bg-muted cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {newOrderFlash && (
              <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary animate-pulse">
                <Bell className="h-3.5 w-3.5" />
                New order!
              </div>
            )}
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
                {tab.value !== "all" && data?.data && (
                  <span className="ml-1.5 text-xs opacity-70">
                    ({data.data.filter((o) => o.order_status === tab.value).length})
                  </span>
                )}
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
              const isNew = newOrderFlash === String(order.id);

              return (
                <Card
                  key={order.id}
                  className={`hover:shadow-md transition-shadow cursor-pointer ${
                    isNew ? "ring-2 ring-primary animate-pulse" : ""
                  }`}
                  onClick={() => openDetails(order)}
                >
                  <CardContent className="p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-mono text-sm font-semibold">{order.order_number}</span>
                      <Badge className={statusColor(order.order_status)}>
                        <Icon className="mr-1 h-3 w-3" />
                        {order.order_status}
                      </Badge>
                    </div>

                    <div className="space-y-1 text-sm">
                      {order.customer_name && (
                        <p className="font-medium">{order.customer_name}</p>
                      )}
                      <p className="text-muted-foreground">{order.customer_phone}</p>
                      {order.table && (
                        <p className="text-muted-foreground">
                          Table {order.table.table_number}
                          {order.table.name ? ` — ${order.table.name}` : ""}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-foreground">
                          {formatCurrency(parseFloat(order.total), currency)}
                        </span>
                        <Badge
                          variant={order.payment_status === "paid" ? "success" : "warning"}
                          className="text-xs"
                        >
                          {order.payment_status}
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
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>

                    {statusFlow[order.order_status]?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {statusFlow[order.order_status].map((next) => (
                          <Button
                            key={next}
                            size="sm"
                            variant={next === "cancelled" ? "destructive" : "default"}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (next === "cancelled") {
                                setCancelConfirmOrder(order);
                              } else {
                                handleStatusChange(order.order_number, next);
                              }
                            }}
                            disabled={updateStatus.isPending}
                          >
                            {updateStatus.isPending && (
                              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            )}
                            {next === "cancelled" ? "Cancel" : statusLabels[next] ?? next}
                          </Button>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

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
                      Payment: {selectedOrder.payment_status}
                    </Badge>
                    {selectedOrder.source && (
                      <Badge variant="outline">Source: {selectedOrder.source}</Badge>
                    )}
                  </div>

                  {/* Customer & Table Info */}
                  <div className="rounded-lg border p-3 text-sm space-y-1">
                    {selectedOrder.customer_name && (
                      <p><span className="text-muted-foreground">Customer:</span> {selectedOrder.customer_name}</p>
                    )}
                    <p><span className="text-muted-foreground">Phone:</span> {selectedOrder.customer_phone}</p>
                    {selectedOrder.table && (
                      <p>
                        <span className="text-muted-foreground">Table:</span>{" "}
                        {selectedOrder.table.table_number}
                        {selectedOrder.table.name ? ` — ${selectedOrder.table.name}` : ""}
                        {selectedOrder.table.capacity ? ` (${selectedOrder.table.capacity} seats)` : ""}
                      </p>
                    )}
                    {selectedOrder.notes && (
                      <p className="italic"><span className="text-muted-foreground">Notes:</span> {selectedOrder.notes}</p>
                    )}
                  </div>

                  <Separator />

                  {/* Order Items */}
                  <div>
                    <h4 className="mb-2 text-sm font-medium">Items</h4>
                    <div className="space-y-2">
                      {selectedOrder.items?.map((item) => (
                        <div key={item.id} className="flex items-start justify-between text-sm gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{item.product_name_snapshot}</p>
                            <p className="text-muted-foreground">
                              {formatCurrency(parseFloat(item.unit_price_snapshot), currency)} x {item.quantity}
                            </p>
                            {item.notes && (
                              <p className="text-xs italic text-muted-foreground">{item.notes}</p>
                            )}
                          </div>
                          <span className="font-medium whitespace-nowrap">
                            {formatCurrency(parseFloat(item.line_total), currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  {/* Pricing Breakdown */}
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>{formatCurrency(parseFloat(selectedOrder.subtotal), currency)}</span>
                    </div>
                    {parseFloat(selectedOrder.discount_total) > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Discount</span>
                        <span>-{formatCurrency(parseFloat(selectedOrder.discount_total), currency)}</span>
                      </div>
                    )}
                    {parseFloat(selectedOrder.tax_total) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tax</span>
                        <span>{formatCurrency(parseFloat(selectedOrder.tax_total), currency)}</span>
                      </div>
                    )}
                    {parseFloat(selectedOrder.service_charge_total) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Service Charge</span>
                        <span>{formatCurrency(parseFloat(selectedOrder.service_charge_total), currency)}</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between text-base font-semibold">
                      <span>Total</span>
                      <span>{formatCurrency(parseFloat(selectedOrder.total), currency)}</span>
                    </div>
                  </div>

                  {/* Payment Info */}
                  {selectedOrder.payments && selectedOrder.payments.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="mb-2 text-sm font-medium">Payment</h4>
                        {selectedOrder.payments.map((p) => (
                          <div key={p.id} className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">{p.provider}</span>
                            <div className="flex items-center gap-2">
                              <Badge variant={p.status === "paid" ? "success" : "secondary"} className="text-xs">
                                {p.status}
                              </Badge>
                              <span>{formatCurrency(parseFloat(p.amount), currency)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Status Actions */}
                  {statusFlow[selectedOrder.order_status]?.length > 0 && (
                    <>
                      <Separator />
                      <div className="flex flex-wrap gap-2">
                        {statusFlow[selectedOrder.order_status].map((next) => (
                          <Button
                            key={next}
                            variant={next === "cancelled" ? "destructive" : "default"}
                            onClick={() => {
                              if (next === "cancelled") {
                                setCancelConfirmOrder(selectedOrder);
                                setSelectedOrder(null);
                              } else {
                                handleStatusChange(selectedOrder.order_number, next);
                              }
                            }}
                            disabled={updateStatus.isPending}
                          >
                            {updateStatus.isPending && (
                              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                            )}
                            {next === "cancelled" ? "Cancel Order" : `Mark as ${statusLabels[next]}`}
                          </Button>
                        ))}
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
                Cancel Order
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to cancel order {cancelConfirmOrder?.order_number}? This action
                cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCancelConfirmOrder(null)}>
                Keep Order
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (cancelConfirmOrder) {
                    handleStatusChange(cancelConfirmOrder.order_number, "cancelled");
                  }
                }}
                disabled={updateStatus.isPending}
              >
                {updateStatus.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                Yes, Cancel Order
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
