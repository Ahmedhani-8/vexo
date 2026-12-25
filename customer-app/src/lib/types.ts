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
  payment_phone?: string | null;
  payment_methods?: PaymentMethod[];
  working_hours: Record<string, unknown> | null;
  enable_takeaway?: boolean;
  enable_delivery?: boolean;
  enable_surprise_me?: boolean;
  enable_offers?: boolean;
}

export interface Restaurant {
  id: number;
  owner_user_id: number;
  name: string;
  slug: string;
  logo_path: string | null;
  logo_url: string | null;
  phone: string | null;
  payment_phone?: string | null;
  payment_methods?: PaymentMethod[];
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  currency: string;
  timezone: string;
  default_locale: string;
  is_active: boolean;
  primary_color?: string;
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

export interface HomeProjectProduct {
  id: number;
  restaurant_id: number;
  name: string;
  slug: string;
  description: string | null;
  price: string | number;
  is_available: boolean;
  image_url?: string | null;
  images?: ProductImage[];
  restaurant?: { name: string; slug: string };
}

export interface CartItem {
  productId?: number;
  offerId?: number;
  lateNightDealId?: number;
  kind?: 'product' | 'offer';
  contents?: string;
  name: string;
  slug: string;
  categoryId: number;
  price: number;
  imageUrl?: string | null;
  quantity: number;
  maxQuantity?: number;
  restaurantSlug?: string;
  restaurantName?: string;
  notes?: string;
}

export interface RestaurantOfferItem { product_id: number; product_name: string; quantity: number; unit_price: string | number; image_url?: string | null; }
export interface LateNightDeal { id: number; product_id: number; product_name: string; product_description: string | null; image_url: string | null; original_price: string | number; discount_percentage: number; discounted_price: string | number; available_quantity: number; remaining_quantity: number; is_active: boolean; expires_at: string | null; status: string; }
export interface RestaurantOffer { id: number; name: string; description: string | null; offer_price: string | number; is_active: boolean; is_featured: boolean; include_in_surprise_me: boolean; starts_at: string | null; ends_at: string | null; items: RestaurantOfferItem[]; }
export type SurpriseRecommendation = { type: 'offer'; offer: RestaurantOffer };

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
  access_token?: string;
  subtotal: string | number;
  discount_total: string | number;
  tax_total: string | number;
  service_charge_total: string | number;
  total: string | number;
  payment_status: string;
  order_status: string;
  delivery_status?: string | null;
  source: string;
  order_type: string | null;
  notes: string | null;
  placed_at: string | null;
  completed_at: string | null;
  estimated_preparation_time: number | null;
  delivery_zone_id?: number | null;
  delivery_address?: string | null;
  delivery_landmark?: string | null;
  delivery_notes?: string | null;
  delivery_fee?: string | number | null;
  driver_id?: number | null;
  table?: DiningTable | null;
  delivery_zone?: DeliveryZone | null;
  driver?: {
    id: number;
    availability_status: string;
    user: { id: number; name: string; phone: string | null } | null;
  } | null;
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
  delivery_fee?: string;
  estimated_delivery_minutes?: number | null;
  total: string;
  currency: string;
}

export interface DeliveryZone {
  id: number;
  name: string;
  fee: string | number;
  minimum_order_amount: string | number;
  estimated_minutes: number | null;
}

export interface PublicDeliverySettings {
  enable_takeaway: boolean;
  enable_delivery: boolean;
  zones: DeliveryZone[];
  payment_methods: PaymentMethod[];
}

export interface PaymentMethod {
  key: string;
  label: string;
  number: string;
}

export interface PublicLateNightDeal {
  id: number;
  restaurant_slug: string;
  restaurant_name: string;
  product_name: string | null;
  product_description: string | null;
  image_url: string | null;
  original_price: string | number | null;
  discount_percentage: number;
  discounted_price: string | number | null;
  remaining_quantity: number;
}

export interface CartPreviewPayload {
  restaurant: Restaurant;
  table_token: string | null;
  table: DiningTable | null;
  phone: string | null;
  items: Array<{
    product_id?: number;
    offer_id?: number;
    late_night_deal_id?: number;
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
  table_token?: string;
  order_type?: OrderType;
  pickup_at?: string;
  delivery_zone_id?: number;
  delivery_address?: string;
  delivery_landmark?: string;
  delivery_notes?: string;
  payment_method?: string;
  notes?: string;
  items: Array<{
    product_id?: number;
    offer_id?: number;
    late_night_deal_id?: number;
    quantity: number;
    notes?: string;
  }>;
}

export type OrderType = 'dine_in' | 'takeaway' | 'delivery';

export interface RestaurantSessionState {
  restaurant: Restaurant | null;
  table: DiningTable | null;
  tableToken: string | null;
  orderType: OrderType | null;
  entryChosen: boolean;
  direction: 'ltr' | 'rtl';
}
