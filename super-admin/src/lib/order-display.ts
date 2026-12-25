export function isValidPickupAt(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }
  return !Number.isNaN(new Date(value).getTime());
}

export function isPickupOrder(order: { order_type?: string | null; pickup_at?: string | null }): boolean {
  return order.order_type === "takeaway" && isValidPickupAt(order.pickup_at);
}
