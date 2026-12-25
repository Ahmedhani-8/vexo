import type { CopyKey } from "@/providers/display-provider";
import type { DriverDeliveryOrder } from "@/types";

export const DELIVERY_FLOW = {
  pending: [],
  assigned: ["picked_up"],
  picked_up: ["out_for_delivery"],
  out_for_delivery: ["delivered", "failed"],
  delivered: [],
  failed: [],
  cancelled: [],
} as const;

export const DELIVERY_ACTION_KEYS: Record<string, CopyKey> = {
  picked_up: "driver_action_mark_picked_up",
  out_for_delivery: "driver_action_mark_out_for_delivery",
  delivered: "driver_action_mark_delivered",
  failed: "driver_action_mark_failed",
};

const statusKeys: Record<string, CopyKey> = {
  pending: "delivery_status_pending",
  assigned: "delivery_status_assigned",
  picked_up: "delivery_status_picked_up",
  out_for_delivery: "delivery_status_out_for_delivery",
  delivered: "delivery_status_delivered",
  failed: "delivery_status_failed",
  cancelled: "delivery_status_cancelled",
};

export const deliveryStatusLabel = (t: (key: CopyKey) => string, status: string) =>
  t(statusKeys[status] ?? statusKeys.pending);

export const requestStatusLabel = (t: (key: CopyKey) => string, status: string | null) =>
  t(({
    pending: "request_status_pending",
    approved: "request_status_approved",
    rejected: "request_status_rejected",
    cancelled: "request_status_cancelled",
    expired: "request_status_expired",
  }[status ?? ""] ?? "request_status_pending") as CopyKey);

export const availabilityLabel = (t: (key: CopyKey) => string, status: string) =>
  t(({
    available: "availability_available",
    busy: "availability_busy",
    offline: "availability_offline",
  }[status] ?? "availability_offline") as CopyKey);

export const nextDeliveryActions = (status: keyof typeof DELIVERY_FLOW): string[] =>
  [...(DELIVERY_FLOW[status] ?? [])];

export const deliveryActionLabel = (t: (key: CopyKey) => string, status: string) =>
  t(DELIVERY_ACTION_KEYS[status] ?? "driver_action_mark_delivered");

export const isActiveDeliveryStatus = (status: string) =>
  ["assigned", "picked_up", "out_for_delivery"].includes(status);

export const isCompletedDeliveryStatus = (status: string) =>
  ["delivered", "failed", "cancelled"].includes(status);

export const assignmentModeForOrder = (order: DriverDeliveryOrder) =>
  order.assignment_mode === "auto_claim" ? "auto_claim" : "approval";

export const driverOrderHasCustomerData = (order: DriverDeliveryOrder) => Boolean(order.customer_name);
export const driverHasPendingRequest = (order: DriverDeliveryOrder) => order.request_status === "pending";
export const activeDeliveriesDisplay = (count: number | null | undefined) =>
  typeof count === "number" && Number.isFinite(count) && count >= 0 ? String(count) : "0";
export const DRIVER_STATUS_ERROR_KEY: CopyKey = "error_driver_status";
