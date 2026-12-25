export interface DriverDeliveryOrder {
  id?: number;
  order_number?: string;
  customer_name?: string | null;
  assignment_mode?: "approval" | "auto_claim" | null;
  request_status?: "pending" | "approved" | "rejected" | "cancelled" | "expired" | null;
  delivery_status?: string | null;
}
