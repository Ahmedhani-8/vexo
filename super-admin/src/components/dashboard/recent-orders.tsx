import { useNavigate } from "react-router-dom";
import { Clock } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionHeader, TableSkeleton, EmptyState } from "@/components/dashboard/shared";
import type { OwnerRecentOrder } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { orderStatusLabel } from "@/lib/order-status";
import { useDirection } from "@/providers/display-provider";

interface RecentOrdersProps {
  orders: OwnerRecentOrder[];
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
  const { t } = useDirection();

  return (
    <Card>
      <CardHeader>
        <SectionHeader
          title={t('section_recent_orders')}
          description={t('section_latest_10')}
          action={
            <Button variant="outline" size="sm" onClick={() => navigate("/owner/orders")}>
              {t('view_all')}
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-muted-foreground">{t('orders_load_failed')}</p>
            {onRetry && (
              <button onClick={onRetry} className="mt-2 text-sm text-primary hover:underline cursor-pointer">
                {t('retry')}
              </button>
            )}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-7 w-7" />}
            title={t('empty_no_orders')}
            description={t('empty_orders_desc')}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('table_header_order')}</TableHead>
                <TableHead>{t('table_header_table')}</TableHead>
                <TableHead>{t('table_header_customer')}</TableHead>
                <TableHead className="text-end">{t('table_header_total')}</TableHead>
                <TableHead>{t('table_header_status')}</TableHead>
                <TableHead className="hidden sm:table-cell">{t('table_header_time')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.order_number}>
                  <TableCell className="font-medium">{order.order_number}</TableCell>
                  <TableCell>{order.table}</TableCell>
                  <TableCell>{order.customer_name}</TableCell>
                  <TableCell className="text-end font-medium">{formatCurrency(order.total)}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_BADGE[order.order_status] ?? "secondary"}>
                      {orderStatusLabel(t, order.order_status)}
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