import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChartSkeleton, SectionHeader } from "@/components/dashboard/shared";
import { Badge } from "@/components/ui/badge";
import type { OrdersByDay, OrdersByStatus } from "@/types";

interface OrdersChartProps {
  byDay: OrdersByDay[];
  byStatus: OrdersByStatus;
  isLoading: boolean;
  isError: boolean;
  onRetry?: () => void;
}

const STATUS_CONFIG: Record<string, { label: string; variant: "warning" | "info" | "success" | "destructive" | "secondary" }> = {
  pending: { label: "Pending", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "info" },
  preparing: { label: "Preparing", variant: "info" },
  ready: { label: "Ready", variant: "success" },
  completed: { label: "Completed", variant: "secondary" },
  cancelled: { label: "Cancelled", variant: "destructive" },
};

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-card p-3 shadow-md">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold">{payload[0].value} orders</p>
    </div>
  );
}

export function OrdersChart({ byDay, byStatus, isLoading, isError, onRetry }: OrdersChartProps) {
  const totalStatusOrders = byStatus.pending + byStatus.confirmed + byStatus.preparing + byStatus.ready + byStatus.completed + byStatus.cancelled;
  const hasDayData = byDay.some((d) => d.count > 0);

  return (
    <Card>
      <CardHeader>
        <SectionHeader title="Orders" description="Last 30 days" />
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <ChartSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-muted-foreground">Failed to load order data.</p>
            {onRetry && (
              <button onClick={onRetry} className="mt-2 text-sm text-primary hover:underline cursor-pointer">
                Retry
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="h-[200px]">
              {hasDayData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byDay} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v: string) => {
                        const d = new Date(v);
                        return `${d.getMonth() + 1}/${d.getDate()}`;
                      }}
                      className="text-xs"
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis className="text-xs" tickLine={false} axisLine={false} width={30} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No order data yet.
                </div>
              )}
            </div>

            {totalStatusOrders > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">By Status</p>
                <div className="flex flex-wrap gap-2">
                  {(Object.entries(STATUS_CONFIG) as [string, { label: string; variant: "warning" | "info" | "success" | "destructive" | "secondary" }][]).map(
                    ([key, config]) => {
                      const count = byStatus[key as keyof OrdersByStatus];
                      if (count === 0) return null;
                      return (
                        <Badge key={key} variant={config.variant} className="text-xs">
                          {config.label}: {count}
                        </Badge>
                      );
                    },
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
