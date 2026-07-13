export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Restaurant {
  id: number;
  owner_user_id: number;
  name: string;
  slug: string;
  description: string | null;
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
  settings: RestaurantSetting | null;
  created_at: string;
  updated_at: string;
}

export interface RestaurantSetting {
  id: number;
  restaurant_id: number;
  locale: string;
  currency: string;
  timezone: string;
  tax_rate: string;
  service_charge_rate: string;
  minimum_order_amount: number;
  preparation_time_minutes: number;
  customer_notes_enabled: boolean;
  primary_color: string;
  accept_orders: boolean;
  accept_payments: boolean;
  working_hours: WorkingHours | null;
}

export interface WorkingHoursDay {
  enabled: boolean;
  open: string;
  close: string;
}

export type WorkingHours = Partial<Record<DayOfWeek, WorkingHoursDay>>;
export type DayOfWeek = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export interface Category {
  id: number;
  restaurant_id: number;
  name: string;
  slug: string;
  image_path: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface ProductImage {
  id: number;
  restaurant_id: number;
  product_id: number;
  path: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
  url: string | null;
}

export interface Product {
  id: number;
  restaurant_id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string | null;
  price: string;
  cost_price: string | null;
  sku: string | null;
  is_available: boolean;
  is_featured: boolean;
  prep_time_minutes: number | null;
  category?: Category;
  images?: ProductImage[];
  created_at: string;
  updated_at: string;
}

export interface DiningTable {
  id: number;
  restaurant_id: number;
  table_number: number;
  name: string | null;
  capacity: number | null;
  zone: string | null;
  status: string;
  qr_token: string;
  is_active: boolean;
  qr_code_url: string | null;
  public_url: string | null;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name_snapshot: string;
  unit_price_snapshot: string;
  quantity: number;
  line_total: string;
  notes: string | null;
}

export interface Payment {
  id: number;
  order_id: number;
  provider: string;
  provider_reference: string | null;
  amount: string;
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
  subtotal: string;
  discount_total: string;
  tax_total: string;
  service_charge_total: string;
  total: string;
  payment_status: string;
  order_status: string;
  source: string | null;
  notes: string | null;
  placed_at: string | null;
  completed_at: string | null;
  table?: DiningTable;
  items?: OrderItem[];
  payments?: Payment[];
  created_at: string;
  updated_at: string;
}

export interface RestaurantDashboardStats {
  total_orders: number;
  revenue: number;
  pending_orders: number;
  confirmed_orders: number;
  preparing_orders: number;
  ready_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  products_count: number;
  tables_count: number;
  categories_count: number;
}

export interface RevenueByDay {
  date: string;
  revenue: number;
}

export interface OrdersByDay {
  date: string;
  count: number;
}

export interface OrdersByStatus {
  pending: number;
  confirmed: number;
  preparing: number;
  ready: number;
  completed: number;
  cancelled: number;
}

export interface RecentOrder {
  order_number: string;
  table: string;
  customer_name: string;
  total: number;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  placed_at: string | null;
}

export interface PopularProduct {
  name: string;
  quantity_sold: number;
  revenue: number;
}

export interface RestaurantDashboardData {
  stats: RestaurantDashboardStats;
  revenue_by_day: RevenueByDay[];
  orders_by_day: OrdersByDay[];
  orders_by_status: OrdersByStatus;
  recent_orders: RecentOrder[];
  popular_products: PopularProduct[];
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface ApiResponse<T> {
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  message: string;
  data: T[];
  meta: PaginationMeta;
}

export type OrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";
export type PaymentStatus = "pending" | "processing" | "paid" | "failed" | "cancelled";
