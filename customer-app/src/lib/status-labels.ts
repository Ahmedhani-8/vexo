import type { CopyKey } from '../context/preferences';

type Translate = (key: CopyKey) => string;

const ORDER_STATUS_KEYS: Record<string, CopyKey> = {
  pending: 'orderStatusPending',
  confirmed: 'orderStatusConfirmed',
  preparing: 'orderStatusPreparing',
  ready: 'orderStatusReady',
  completed: 'orderStatusCompleted',
  cancelled: 'orderStatusCancelled',
  rejected: 'orderStatusRejected',
};

const PAYMENT_STATUS_KEYS: Record<string, CopyKey> = {
  pending: 'paymentStatusPending',
  paid: 'paymentStatusPaid',
  failed: 'paymentStatusFailed',
  refunded: 'paymentStatusRefunded',
};

const ORDER_TYPE_KEYS: Record<string, CopyKey> = {
  dine_in: 'orderTypeDineIn',
  takeaway: 'orderTypePickup',
  delivery: 'orderTypeDelivery',
};

const DELIVERY_STATUS_KEYS: Record<string, CopyKey> = {
  pending: 'deliveryStatusPending',
  assigned: 'deliveryStatusAssigned',
  picked_up: 'deliveryStatusPickedUp',
  out_for_delivery: 'deliveryStatusOutForDelivery',
  delivered: 'deliveryStatusDelivered',
  failed: 'deliveryStatusFailed',
  cancelled: 'deliveryStatusCancelled',
};

export function orderStatusLabel(t: Translate, status: string | null | undefined): string {
  const key = ORDER_STATUS_KEYS[status ?? ''];
  return key ? t(key) : (status ?? '');
}

export function deliveryStatusLabel(t: Translate, status: string | null | undefined): string {
  const key = DELIVERY_STATUS_KEYS[status ?? ''];
  return key ? t(key) : (status ?? '');
}

export function paymentStatusLabel(t: Translate, status: string | null | undefined): string {
  const key = PAYMENT_STATUS_KEYS[status ?? ''];
  return key ? t(key) : (status ?? '');
}

export function orderTypeLabel(t: Translate, type: string | null | undefined): string {
  const key = ORDER_TYPE_KEYS[type ?? ''];
  return key ? t(key) : (type ?? '');
}

export function sourceQrLabel(): string {
  return 'QR';
}
