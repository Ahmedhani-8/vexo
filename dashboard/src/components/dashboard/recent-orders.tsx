import { useNavigate } from "react-router-dom";
import { Clock } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionHeader, TableSkeleton, EmptyState } from "@/components/dashboard/shared";
import type { RecentOrder } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";

interface RecentOrdersProps {
  orders: RecentOrder[];
  isLoading: boolean;
  isError: boolean;
  onRetry?: () => void;
}

const STATUS_BADGE: Record<string, "warning" | "info" | "success" | "destructive" | "secondary"> = {
  pending: "warning",
  confirmed: "info",
  preparing: "info",
  ready: "success",
  completed: "secondary",
  cancelled: "destructive",
};

export function RecentOrders({ orders, isLoading, isError, onRetry }: RecentOrdersProps) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader>
        <SectionHeader
          title="Recent Orders"
          description="Latest 10 orders"
          action={
            <Button variant="outline" size="sm" onClick={() => navigate("/orders")}>
              View all
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-muted-foreground">Failed to load orders.</p>
            {onRetry && (
              <button onClick={onRetry} className="mt-2 text-sm text-primary hover:underline cursor-pointer">
                Retry
              </button>
            )}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-7 w-7" />}
            title="No orders yet"
            description="Orders will appear here once customers start placing them."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Table</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.order_number}>
                  <TableCell className="font-medium">{order.order_number}</TableCell>
                  <TableCell>{order.table}</TableCell>
                  <TableCell>{order.customer_name}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(order.total)}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_BADGE[order.order_status] ?? "secondary"}>
                      {order.order_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground text-xs">
                    {order.placed_at ? formatDate(order.placed_at) : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
