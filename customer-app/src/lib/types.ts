export interface ApiErrorPayload {
  message: string;
  errors?: Record<string, string[]>;
}

export interface ApiEnvelope<T> {
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface RestaurantSettings {
  id: number;
  restaurant_id: number;
  locale: string;
  currency: string;
  timezone: string;
  tax_rate: string | number;
  service_charge_rate: string | number;
  accept_orders: boolean;
  accept_payments: boolean;
  working_hours: Record<string, unknown> | null;
}

export interface Restaurant {
  id: number;
  owner_user_id: number;
  name: string;
  slug: string;
  logo_path: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  currency: string;
  timezone: string;
  default_locale: string;
  is_active: boolean;
  settings?: RestaurantSettings | null;
}

export interface DiningTable {
  id: number;
  restaurant_id: number;
  table_number: number;
  name: string | null;
  capacity: number | null;
  status: string;
  qr_token: string;
  is_active: boolean;
}

export interface Category {
  id: number;
  restaurant_id?: number;
  name: string;
  slug: string;
  image_path: string | null;
  sort_order: number;
  is_active?: boolean;
}

export interface ProductImage {
  id: number;
  restaurant_id?: number;
  product_id?: number;
  path: string;
  alt_text: string | null;
  sort_order?: number;
  is_primary?: boolean;
  url?: string | null;
}

export interface Product {
  id: number;
  restaurant_id?: number;
  category_id: number;
  name: string;
  slug: string;
  description: string | null;
  price: string | number;
  cost_price?: string | number | null;
  sku?: string | null;
  is_available?: boolean;
  is_featured?: boolean;
  prep_time_minutes?: number;
  category?: Category;
  images?: ProductImage[];
}

export interface CartItem {
  productId: number;
  name: string;
  slug: string;
  categoryId: number;
  price: number;
  imageUrl?: string | null;
  quantity: number;
  notes?: string;
}

export interface OrderItem {
  id?: number;
  product_id: number;
  product_name_snapshot: string;
  unit_price_snapshot: string | number;
  quantity: number;
  line_total: string | number;
  notes: string | null;
}

export interface Payment {
  id: number;
  order_id: number;
  provider: string;
  provider_reference: string | null;
  amount: string | number;
  currency: string;
  status: string;
  paid_at: string | null;
}

export interface Order {
  id: number;
  restaurant_id: number;
  table_id: number | null;
  customer_name: string | null;
  customer_phone: string;
  order_number: string;
  subtotal: string | number;
  discount_total: string | number;
  tax_total: string | number;
  service_charge_total: string | number;
  total: string | number;
  payment_status: string;
  order_status: string;
  source: string;
  notes: string | null;
  placed_at: string | null;
  completed_at: string | null;
  estimated_preparation_time: number | null;
  table?: DiningTable | null;
  items?: OrderItem[];
  payments?: Payment[];
}

export interface RestaurantContextPayload {
  restaurant: Restaurant;
  table: DiningTable;
}

export interface MenuResponse {
  restaurant: Restaurant;
  categories: Category[];
  products: Product[];
}

export interface CartPreviewSummary {
  subtotal: string;
  tax: string;
  service_charge: string;
  total: string;
  currency: string;
}

export interface CartPreviewPayload {
  restaurant: Restaurant;
  table_token: string | null;
  table: DiningTable | null;
  phone: string | null;
  items: Array<{
    product_id: number;
    product_name: string;
    unit_price: string;
    quantity: number;
    line_total: string;
    notes?: string | null;
    product?: Product;
  }>;
  summary: CartPreviewSummary;
}

export interface CheckoutPayload {
  phone: string;
  customer_name: string;
  table_token: string;
  notes?: string;
  items: Array<{
    product_id: number;
    quantity: number;
    notes?: string;
  }>;
}

export interface RestaurantSessionState {
  restaurant: Restaurant | null;
  table: DiningTable | null;
  tableToken: string | null;
  direction: 'ltr' | 'rtl';
}
