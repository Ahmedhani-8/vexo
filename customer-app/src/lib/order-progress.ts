export type OrderProgressStep = 'received' | 'on_the_way' | 'delivered' | 'rejected';

export const deliveryProgressOrder: readonly OrderProgressStep[] = ['received', 'on_the_way', 'delivered'];

const RECEIVED_ORDER_STATUSES = new Set(['pending', 'confirmed', 'preparing', 'ready']);
const RECEIVED_DELIVERY_STATUSES = new Set(['pending', 'assigned', 'picked_up']);
const REJECTED_ORDER_STATUSES = new Set(['cancelled', 'rejected', 'failed']);
const REJECTED_DELIVERY_STATUSES = new Set(['cancelled', 'failed']);

export interface OrderProgressInput {
  order_type?: string | null;
  order_status?: string | null;
  delivery_status?: string | null;
}

export function progressStep(order: OrderProgressInput): OrderProgressStep {
  const orderStatus = order.order_status ?? '';
  const deliveryStatus = order.delivery_status ?? '';

  if (REJECTED_ORDER_STATUSES.has(orderStatus) || REJECTED_DELIVERY_STATUSES.has(deliveryStatus)) {
    return 'rejected';
  }

  if (deliveryStatus === 'delivered' || orderStatus === 'completed') {
    return 'delivered';
  }

  if (deliveryStatus === 'out_for_delivery') {
    return 'on_the_way';
  }

  if (RECEIVED_ORDER_STATUSES.has(orderStatus) || RECEIVED_DELIVERY_STATUSES.has(deliveryStatus)) {
    return 'received';
  }

  return 'received';
}

export function isSuccessStep(step: OrderProgressStep): boolean {
  return step === 'received' || step === 'on_the_way' || step === 'delivered';
}

export function isRejectedStep(step: OrderProgressStep): boolean {
  return step === 'rejected';
}
