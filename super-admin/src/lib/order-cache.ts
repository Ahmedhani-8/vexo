export interface OrderCacheShape {
  id: number;
  order_number?: string | null;
}

/**
 * Replaces only the order that matches `updated` by id (falling back to
 * order_number) inside a cached list. Every other entry keeps its reference
 * so unrelated cards never re-render with a different status.
 */
export function mergeUpdatedOrder<T extends OrderCacheShape>(orders: T[], updated: T): T[] {
  const index = orders.findIndex(
    (order) =>
      order.id === updated.id ||
      (updated.order_number != null && order.order_number === updated.order_number),
  );

  if (index === -1) {
    return orders;
  }

  const next = orders.slice();
  next[index] = updated;

  return next;
}

export function isOrderUpdating(orderId: number, updatingOrderId: number | null): boolean {
  return updatingOrderId != null && orderId === updatingOrderId;
}

/**
 * Per-order busy tracking for driver cards: only the order ids currently
 * running a request/cancel/status mutation are considered loading, so the
 * other cards stay interactive.
 */
export function isOrderBusy(busyOrderIds: ReadonlySet<number>, orderId: number): boolean {
  return busyOrderIds.has(orderId);
}
