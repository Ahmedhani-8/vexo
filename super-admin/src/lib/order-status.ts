import type { CopyKey } from "@/providers/display-provider";

type Translate = (key: CopyKey) => string;

export const ORDER_STATUS_KEYS: Record<string, CopyKey> = {
  pending: "order_status_pending",
  confirmed: "order_status_confirmed",
  preparing: "order_status_preparing",
  ready: "order_status_ready",
  completed: "order_status_completed",
  cancelled: "order_status_cancelled",
  rejected: "order_status_rejected",
};

export const PAYMENT_STATUS_KEYS: Record<string, CopyKey> = {
  pending: "payment_status_pending",
  paid: "payment_status_paid",
  failed: "payment_status_failed",
  refunded: "payment_status_refunded",
  cancelled: "payment_status_cancelled",
};

const SOURCE_KEYS: Record<string, CopyKey> = {
  qr: "source_qr",
  web: "source_web",
  manual: "source_manual",
  takeaway: "source_pickup",
};

const ORDER_TYPE_KEYS: Record<string, CopyKey> = {
  dine_in: "order_type_dine_in",
  takeaway: "order_type_pickup",
  delivery: "order_type_delivery",
};

export const ORDER_ACTION_KEYS: Record<string, CopyKey> = {
  confirmed: "action_confirm_order",
  preparing: "action_start_preparation",
  ready: "action_mark_ready",
  completed: "action_complete_order",
  cancelled: "action_cancel_order",
};

const PAYMENT_PROVIDER_KEYS: Record<string, CopyKey> = {
  mock: "payment_provider_mock",
};

const PAYMENT_METHOD_KEYS: Record<string, CopyKey> = {
  cashier: "payment_method_cashier",
  transfer: "payment_method_mobile",
  manual_transfer: "payment_method_mobile",
};

export const ORDER_TYPE_COLORS: Record<string, string> = {
  dine_in: "bg-teal-100 text-teal-800",
  takeaway: "bg-orange-100 text-orange-800",
  delivery: "bg-violet-100 text-violet-800",
};

export const ORDER_TYPE_ICONS: Record<string, string> = {
  dine_in: "🍽",
  takeaway: "🛍",
  delivery: "🛵",
};

export function orderTypeBadge(type: string | null | undefined): { color: string; icon: string } {
  return {
    color: ORDER_TYPE_COLORS[type ?? ""] ?? "bg-gray-100 text-gray-800",
    icon: ORDER_TYPE_ICONS[type ?? ""] ?? "",
  };
}

export function orderStatusLabel(t: Translate, status: string | null | undefined): string {
  const key = ORDER_STATUS_KEYS[status ?? ""];
  return key ? t(key) : (status ?? "");
}

export function paymentStatusLabel(t: Translate, status: string | null | undefined): string {
  const key = PAYMENT_STATUS_KEYS[status ?? ""];
  return key ? t(key) : (status ?? "");
}

export function sourceLabel(t: Translate, source: string | null | undefined): string {
  const key = SOURCE_KEYS[source ?? ""];
  return key ? t(key) : (source ?? "");
}

export function orderTypeLabel(t: Translate, type: string | null | undefined): string {
  const key = ORDER_TYPE_KEYS[type ?? ""];
  return key ? t(key) : (type ?? "");
}

export function orderActionLabel(t: Translate, status: string | null | undefined): string {
  const key = ORDER_ACTION_KEYS[status ?? ""];
  return key ? t(key) : (status ?? "");
}

export function paymentProviderLabel(t: Translate, provider: string | null | undefined): string {
  const key = PAYMENT_PROVIDER_KEYS[provider ?? ""];
  return key ? t(key) : (provider ?? "");
}

export function paymentMethodLabel(t: Translate, method: string | null | undefined): string {
  const key = PAYMENT_METHOD_KEYS[method ?? ""];
  return key ? t(key) : (method ?? "");
}
