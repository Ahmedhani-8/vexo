import type {
  ApiEnvelope,
  ApiErrorPayload,
  CartPreviewPayload,
  CheckoutPayload,
  DeliveryZone,
  DiningTable,
  MenuResponse,
  Order,
  Payment,
  Product,
  RestaurantOffer,
  LateNightDeal,
  SurpriseRecommendation,
  RestaurantContextPayload,
  PublicLateNightDeal,
  HomeProjectProduct,
} from './types';

export interface PlatformBranding {
  platform_name: string;
  platform_logo_url: string | null;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1/public';

export class ApiError extends Error {
  status: number;

  errors?: Record<string, string[]>;

  constructor(status: number, payload: ApiErrorPayload | null) {
    super(payload?.message ?? 'Request failed.');
    this.status = status;
    this.errors = payload?.errors;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = init.body instanceof FormData;
  const method = (init.method ?? 'GET').toUpperCase();
  const idempotencyKey = ['POST', 'PUT', 'PATCH'].includes(method)
    ? (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`)
    : undefined;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      ...getOrderAccessHeader(),
      ...(init.headers ?? {}),
    },
    ...init,
  });

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | ApiErrorPayload | null;

  if (! response.ok) {
    throw new ApiError(response.status, payload as ApiErrorPayload | null);
  }

  if (! payload || !('data' in payload)) {
    throw new ApiError(response.status, { message: 'Unexpected response from server.' });
  }

  return (payload as ApiEnvelope<T>).data;
}

function getOrderAccessHeader(): Record<string, string> {
  const token = globalThis.sessionStorage?.getItem('vexo-order-access-token');
  return token ? { 'X-Order-Access-Token': token } : {};
}

function rememberOrderAccess(order: Order): Order {
  if (order.access_token) {
    globalThis.sessionStorage?.setItem('vexo-order-access-token', order.access_token);
    globalThis.sessionStorage?.setItem(`vexo-order-access-token:${order.order_number}`, order.access_token);
  }
  return order;
}

function orderAccessHeader(orderNumber: string): Record<string, string> {
  const token = globalThis.sessionStorage?.getItem(`vexo-order-access-token:${orderNumber}`)
    ?? globalThis.sessionStorage?.getItem('vexo-order-access-token');
  return token ? { 'X-Order-Access-Token': token } : {};
}

export function resolveQrContext(token: string): Promise<RestaurantContextPayload> {
  return request<RestaurantContextPayload>(`/q/${token}`);
}

export function getRestaurantMenu(slug: string): Promise<MenuResponse> {
  return request<MenuResponse>(`/restaurants/${slug}/menu`);
}

export function getCategories(slug: string): Promise<MenuResponse['categories']> {
  return request<MenuResponse['categories']>(`/restaurants/${slug}/categories`);
}

export function getProducts(slug: string, params: { search?: string; category_id?: number } = {}): Promise<MenuResponse['products']> {
  const searchParams = new URLSearchParams();

  if (params.search) {
    searchParams.set('search', params.search);
  }

  if (params.category_id) {
    searchParams.set('category_id', String(params.category_id));
  }

  const query = searchParams.toString();
  return request<MenuResponse['products']>(`/restaurants/${slug}/products${query ? `?${query}` : ''}`);
}

export function getProduct(slug: string, productSlug: string): Promise<Product> {
  return request<Product>(`/restaurants/${slug}/products/${productSlug}`);
}

export function getSurpriseRecommendation(slug: string): Promise<SurpriseRecommendation | null> {
  return request<SurpriseRecommendation | null>(`/restaurants/${slug}/surprise`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function getDeliveryZones(slug: string): Promise<DeliveryZone[]> {
  return request<DeliveryZone[]>(`/restaurants/${slug}/delivery-zones`);
}

export function getPublicDeliverySettings(): Promise<import('./types').PublicDeliverySettings> {
  return request<import('./types').PublicDeliverySettings>('/delivery-settings');
}

export function getPublicLateNightDeals(): Promise<PublicLateNightDeal[]> {
  return request<PublicLateNightDeal[]>('/late-night-deals');
}

export function getHomeProjectFeed(): Promise<HomeProjectProduct[]> {
  return request<HomeProjectProduct[]>('/home-projects/feed');
}

export function createHomeProjectOrder(payload: CheckoutPayload & {
  project_slug: string;
  receipt?: File | null;
  account_name?: string;
  payment_phone?: string;
}): Promise<Order> {
  const form = new FormData();
  form.append('project_slug', payload.project_slug);
  form.append('customer_name', payload.customer_name);
  form.append('customer_phone', payload.phone);
  form.append('delivery_address', payload.delivery_address ?? '');
  form.append('payment_method', payload.payment_method === 'cash' ? 'cash' : 'manual_payment');
  if (payload.account_name) form.append('account_name', payload.account_name);
  if (payload.payment_phone) form.append('payment_phone', payload.payment_phone);
  if (payload.delivery_zone_id) form.append('delivery_zone_id', String(payload.delivery_zone_id));
  if (payload.delivery_landmark) form.append('delivery_landmark', payload.delivery_landmark);
  if (payload.delivery_notes) form.append('delivery_notes', payload.delivery_notes);
  payload.items.forEach((item, index) => {
    if (item.product_id !== undefined) form.append(`items[${index}][product_id]`, String(item.product_id));
    form.append(`items[${index}][quantity]`, String(item.quantity));
    if (item.notes) form.append(`items[${index}][notes]`, item.notes);
  });
  if (payload.receipt) form.append('receipt', payload.receipt);

  return request<Order>('/home-projects/orders', {
    method: 'POST',
    body: form,
  }).then(rememberOrderAccess);
}

  export function getHomeProjectOrder(orderNumber: string): Promise<Order> {
    return request<Order>(`/home-projects/orders/${orderNumber}`, {
      headers: orderAccessHeader(orderNumber),
    });
  }

export function createLateNightOrder(payload: CheckoutPayload): Promise<Order> {
  return request<Order>('/late-night-orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  }).then(rememberOrderAccess);
}

export function getOffers(slug: string): Promise<RestaurantOffer[]> { return request<RestaurantOffer[]>(`/restaurants/${slug}/offers`); }
export function getLateNightDeals(slug: string): Promise<LateNightDeal[]> { return request<LateNightDeal[]>(`/restaurants/${slug}/late-night-deals`); }

export function previewCart(slug: string, items: CheckoutPayload['items']): Promise<CartPreviewPayload> {
  return request<CartPreviewPayload>(`/restaurants/${slug}/cart/preview`, {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

export function previewCheckout(slug: string, payload: CheckoutPayload): Promise<CartPreviewPayload> {
  return request<CartPreviewPayload>(`/restaurants/${slug}/checkout/preview`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createOrder(slug: string, payload: CheckoutPayload): Promise<Order> {
  return request<Order>(`/restaurants/${slug}/orders`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }).then(rememberOrderAccess);
}

export function createTakeawayOrder(slug: string, payload: CheckoutPayload): Promise<Order> {
  return request<Order>(`/restaurants/${slug}/takeaway/orders`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }).then(rememberOrderAccess);
}

export function callWaiter(slug: string, tableToken: string): Promise<{ id: number; status: string; called_at: string }> {
  return request<{ id: number; status: string; called_at: string }>(`/restaurants/${slug}/waiter-calls`, {
    method: 'POST',
    body: JSON.stringify({ table_token: tableToken }),
  });
}

export function getWaiterCall(slug: string, id: number, tableToken: string): Promise<{ id: number; status: string; called_at: string }> {
  return request<{ id: number; status: string; called_at: string }>(
    `/restaurants/${slug}/waiter-calls/${id}?table_token=${encodeURIComponent(tableToken)}`,
  );
}

export function getOrder(slug: string, orderNumber: string): Promise<Order> {
  return request<Order>(`/restaurants/${slug}/orders/${orderNumber}`, { headers: orderAccessHeader(orderNumber) });
}

export function updateOrderCustomer(slug: string, orderNumber: string, payload: { customer_name: string; phone: string }): Promise<Order> {
  return request<Order>(`/restaurants/${slug}/orders/${orderNumber}/customer`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    headers: orderAccessHeader(orderNumber),
  });
}

export function initializePayment(
  slug: string,
  orderNumber: string,
  provider: string,
  payload: Record<string, unknown> = {},
): Promise<Payment> {
  return request<Payment>(`/restaurants/${slug}/orders/${orderNumber}/payments/${provider}/initialize`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: orderAccessHeader(orderNumber),
  });
}

export function confirmPayment(
  slug: string,
  orderNumber: string,
  provider: string,
  payload: Record<string, unknown> = {},
): Promise<Payment> {
  return request<Payment>(`/restaurants/${slug}/orders/${orderNumber}/payments/${provider}/confirm`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: orderAccessHeader(orderNumber),
  });
}

export function submitManualPayment(
  slug: string,
  orderNumber: string,
  payload: { payment_method: 'transfer'; account_name: string; payment_phone: string; receipt: File },
): Promise<Payment> {
  const form = new FormData();
  form.append('payment_method', payload.payment_method);
  if (payload.account_name) form.append('account_name', payload.account_name);
  if (payload.payment_phone) form.append('payment_phone', payload.payment_phone);
  if (payload.receipt) form.append('receipt', payload.receipt);

  return request<Payment>(`/restaurants/${slug}/orders/${orderNumber}/manual-payment`, {
    method: 'POST',
    body: form,
    headers: orderAccessHeader(orderNumber),
  });
}

export function getPlatformBranding(): Promise<PlatformBranding> {
  return request<PlatformBranding>('/platform-branding');
}
