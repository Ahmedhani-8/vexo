import type {
  ApiEnvelope,
  ApiErrorPayload,
  CartPreviewPayload,
  CheckoutPayload,
  DiningTable,
  MenuResponse,
  Order,
  Payment,
  Product,
  RestaurantContextPayload,
} from './types';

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
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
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

export function getProduct(slug: string, productId: number): Promise<Product> {
  return request<Product>(`/restaurants/${slug}/products/${productId}`);
}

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
  });
}

export function getOrder(slug: string, orderNumber: string): Promise<Order> {
  return request<Order>(`/restaurants/${slug}/orders/${orderNumber}`);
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
  });
}
