export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  status: string;
  email_verified_at: string | null;
  roles: string[];
  created_at: string;
  updated_at: string;
}

export interface Restaurant {
  id: number;
  owner_user_id: number;
  owner?: User;
  name: string;
  slug: string;
  description: string | null;
  logo_path: string | null;
  logo_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  currency: string;
  timezone: string;
  default_locale: string;
  is_active: boolean;
  status: string;
  settings: RestaurantSetting | null;
  subscription?: Subscription | null;
  subscriptions?: Subscription[];
  tables?: DiningTable[];
  products?: RestaurantProduct[];
  orders?: RestaurantOrder[];
  employees?: RestaurantEmployee[];
  categories?: RestaurantCategory[];
  activity_logs?: ActivityLog[];
  tables_count?: number;
  products_count?: number;
  orders_count?: number;
  employees_count?: number;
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
  payment_phone: string | null;
  payment_bank_palestine: string | null;
  payment_palpay: string | null;
  payment_jawwal_pay: string | null;
  payment_bank_palestine_enabled: boolean;
  payment_palpay_enabled: boolean;
  payment_jawwal_pay_enabled: boolean;
  enable_takeaway: boolean;
  enable_delivery: boolean;
  enable_surprise_me: boolean;
  enable_offers: boolean;
  minimum_delivery_order: number;
  estimated_delivery_time: number | null;
  delivery_notes_enabled: boolean;
  delivery_payment_cash_enabled: boolean;
  delivery_payment_online_enabled: boolean;
  working_hours: Record<string, unknown> | null;
  late_night_enabled: boolean;
  late_night_manual_active: boolean;
  late_night_start_time: string | null;
  late_night_end_time: string | null;
}

export interface RestaurantOfferItem { product_id: number; product_name: string; quantity: number; unit_price: string | number; image_url?: string | null; }
export interface RestaurantOffer { id: number; name: string; description: string | null; offer_price: string; is_active: boolean; is_featured: boolean; include_in_surprise_me: boolean; starts_at: string | null; ends_at: string | null; items: RestaurantOfferItem[]; }
export interface RestaurantOfferPayload { name: string; description?: string | null; offer_price: string; is_active: boolean; is_featured: boolean; include_in_surprise_me: boolean; starts_at?: string | null; ends_at?: string | null; items: Array<{product_id:number;quantity:number}>; }
export interface LateNightDeal { id:number; product_id:number; product_name:string; original_price:string|number; discount_percentage:number; discounted_price:string|number; available_quantity:number; remaining_quantity:number; is_active:boolean; expires_at:string|null; status:string; image_url:string|null; }
export interface LateNightPayload { product_id:number; discount_percentage:number; available_quantity:number; is_active:boolean; expires_at?:string|null; }

export interface DeliveryZone {
  id: number;
  restaurant_id: number | null;
  delivery_user_id?: number | null;
  name: string;
  fee: number;
  minimum_order_amount: number;
  estimated_minutes: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Plan {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  price_monthly: number;
  price_yearly: number;
  max_tables: number;
  max_products: number;
  max_storage_mb: number;
  max_employees: number;
  features: string[];
  is_active: boolean;
  is_default: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: number;
  restaurant_id: number;
  restaurant?: Restaurant;
  plan_id: number;
  plan?: Plan;
  status: string;
  billing_period: string;
  amount: number;
  currency: string;
  starts_at: string;
  ends_at: string | null;
  trial_ends_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportTicket {
  id: number;
  restaurant_id: number;
  user_id: number | null;
  ticket_number: string | null;
  restaurant?: Restaurant;
  user?: User;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assigned_to: number | null;
  assigned_to_user?: User | null;
  last_reply_at: string | null;
  replies_count?: number;
  resolved_at: string | null;
  closed_at: string | null;
  replies?: SupportTicketReply[];
  last_reply?: SupportTicketReply | null;
  created_at: string;
  updated_at: string;
}

export interface SupportTicketReply {
  id: number;
  support_ticket_id: number;
  user_id: number;
  message: string;
  is_staff_reply: boolean;
  attachment_path: string | null;
  attachment_url?: string | null;
  user?: User;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: number;
  title: string;
  body: string;
  type: string;
  audience_type: string;
  is_active: boolean;
  is_pinned: boolean;
  published_at: string | null;
  expires_at: string | null;
  closed_at: string | null;
  created_by: number | null;
  creator?: User;
  targeted_restaurants?: Restaurant[];
  targeted_plans?: Plan[];
  reads_count?: number;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlatformSetting {
  id: number;
  group: string;
  key: string;
  value: string | null;
  type: string;
  label: string;
  description: string | null;
}

export interface PlatformBranding {
  platform_name: string;
  platform_logo_url: string | null;
}

export interface ApiResponse<T> {
  message: string;
  data: T;
}

export interface PaginatedMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface PaginatedResponse<T> {
  message: string;
  data: T[];
  meta: PaginatedMeta;
}

export interface DashboardPayload {
  total_restaurants: number;
  active_restaurants: number;
  trial_restaurants: number;
  expired_restaurants: number;
  monthly_revenue: number;
  total_orders: number;
  total_users: number;
  mrr: number;
  revenue_change: number;
  orders_change: number;
  users_change: number;
  restaurants_change: number;
  recent_restaurants: Restaurant[];
  recent_orders: RecentOrder[];
  revenue_by_day: RevenueByDay[];
  restaurant_growth: RestaurantGrowth[];
}

export interface RecentOrder {
  id: number;
  restaurant_name: string;
  order_number: string;
  customer_name: string | null;
  total: number;
  order_status: string;
  payment_status: string;
  placed_at: string | null;
  created_at: string;
}

export interface RevenueByDay {
  date: string;
  revenue: number;
}

export interface RestaurantGrowth {
  date: string;
  restaurants: number;
}

export interface AnalyticsPayload {
  revenue_over_time: RevenueByDay[];
  restaurant_growth: RestaurantGrowth[];
  top_restaurants: TopRestaurant[];
  total_revenue: number;
  total_orders: number;
  average_order_value: number;
  conversion_rate: number;
  total_restaurants?: number;
  total_users?: number;
  active_subscriptions?: number;
  trialing_subscriptions?: number;
  cancelled_subscriptions?: number;
  mrr?: number;
}

export interface LateNightAnalyticsItem {
  product_name: string;
  original_price: number;
  discount_percentage: number;
  discounted_price: number;
  quantity: number;
}

export interface LateNightAnalyticsOrder {
  id: number;
  order_number: string;
  customer_name: string | null;
  customer_phone: string;
  restaurant_name: string | null;
  delivery_fee: number;
  total: number;
  order_status: string;
  placed_at: string | null;
  items: LateNightAnalyticsItem[];
}

export interface LateNightAnalyticsPayload {
  orders: LateNightAnalyticsOrder[];
  total_orders: number;
  total_revenue: number;
  total_delivery_fees: number;
}

export interface OwnerLateNightOrdersPayload {
  orders: LateNightAnalyticsOrder[];
  total_orders: number;
  total_revenue: number;
}

export interface TopRestaurant {
  id: number;
  name: string;
  type?: string | null;
  revenue: number;
  orders: number;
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
  qr_code_url: string | null;
  public_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RestaurantProduct {
  id: number;
  restaurant_id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  is_available: boolean;
  is_featured: boolean;
  prep_time_minutes: number | null;
  category?: RestaurantCategory;
  created_at: string;
  updated_at: string;
}

export interface RestaurantOrder {
  id: number;
  restaurant_id: number;
  table_id: number | null;
  customer_name: string | null;
  customer_phone: string;
  order_number: string;
  subtotal: number;
  tax_total: number;
  total: number;
  payment_status: string;
  order_status: string;
  source: string;
  placed_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RestaurantEmployee {
  id: number;
  restaurant_id: number;
  user_id: number;
  user?: User;
  job_title: string | null;
  status: string;
  hired_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RestaurantCategory {
  id: number;
  restaurant_id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: number;
  restaurant_id: number;
  actor_user_id: number | null;
  actor?: User;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  ip_address: string | null;
  created_at: string;
  updated_at: string;
}

// --- Owner-specific types (merged from dashboard) ---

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

export interface OwnerProduct {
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
  category?: RestaurantCategory;
  images?: ProductImage[];
  created_at: string;
  updated_at: string;
}

export interface OwnerOrderItem {
  id: number;
  product_id: number;
  restaurant_offer_id?: number | null;
  product_name_snapshot: string;
  offer_name_snapshot?: string | null;
  offer_items_snapshot?: Array<{
    product_id: number;
    product_name: string;
    quantity: number;
    unit_price: string;
  }> | null;
  unit_price_snapshot: string;
  quantity: number;
  line_total: string;
  notes: string | null;
  image_url?: string | null;
  restaurant?: { id: number; name: string } | null;
}

export interface OwnerPayment {
  id: number;
  order_id: number;
  provider: string;
  payment_method?: string | null;
  provider_reference: string | null;
  amount: string;
  currency: string;
  status: string;
  paid_at: string | null;
  account_name?: string | null;
  payment_phone?: string | null;
  receipt_url?: string | null;
}

export interface OwnerDeliveryZone {
  id: number;
  restaurant_id: number;
  name: string;
  fee: string;
  minimum_order_amount: string | null;
  estimated_minutes: number | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface OwnerOrder {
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
  order_type: string | null;
  notes: string | null;
  placed_at: string | null;
  completed_at: string | null;
  pickup_at: string | null;
  delivery_zone_id: number | null;
  delivery_address: string | null;
  delivery_landmark: string | null;
  delivery_notes: string | null;
  delivery_fee: string | null;
  delivery_status: string | null;
  payment_method: string | null;
  delivery_zone?: OwnerDeliveryZone | null;
  table?: DiningTable;
  items?: OwnerOrderItem[];
  payments?: OwnerPayment[];
  created_at: string;
  updated_at: string;
  restaurant?: { id: number; name: string } | null;
  restaurants?: Array<{ id: number; name: string }>;
}

export interface WaiterCall {
  id: number;
  status: string;
  called_at: string;
  table: DiningTable;
}

export interface OwnerDiningTable extends DiningTable {
  qr_code_url: string | null;
  public_url: string | null;
}

export interface WorkingHoursDay {
  enabled: boolean;
  open: string;
  close: string;
}

export type WorkingHours = Partial<Record<DayOfWeek, WorkingHoursDay>>;
export type DayOfWeek = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export type OwnerOrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled" | "rejected";
export type OwnerPaymentStatus = "pending" | "processing" | "paid" | "failed" | "cancelled" | "refunded";

export type { DriverDeliveryOrder } from "./driver";

export interface OwnerDashboardStats {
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

export interface OwnerOnlineOrderingStats {
  today_orders: number;
  today_revenue: number;
  average_order_value: number;
  pickup_orders: number;
  delivery_orders: number;
  pending_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  wallet_balance: number;
  notifications: OwnerOrder[];
}

export interface OwnerOrdersByDay {
  date: string;
  count: number;
}

export interface OwnerOrdersByStatus {
  pending: number;
  confirmed: number;
  preparing: number;
  ready: number;
  completed: number;
  cancelled: number;
}

export interface OwnerRecentOrder {
  order_number: string;
  table: string;
  customer_name: string;
  total: number;
  order_status: OwnerOrderStatus;
  payment_status: OwnerPaymentStatus;
  placed_at: string | null;
}

export interface PopularProduct {
  name: string;
  quantity_sold: number;
  revenue: number;
  price: number;
}

export interface OwnerDashboardData {
  stats: OwnerDashboardStats;
  online_ordering: OwnerOnlineOrderingStats;
  revenue_by_day: RevenueByDay[];
  orders_by_day: OwnerOrdersByDay[];
  orders_by_status: OwnerOrdersByStatus;
  recent_orders: OwnerRecentOrder[];
  popular_products: PopularProduct[];
}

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

export type PaginationMeta = PaginatedMeta;

export type Order = OwnerOrder;

export type ProjectRegistrationStatus = 'new' | 'under_review' | 'contacted' | 'approved' | 'rejected';

export interface ProjectRegistration {
  id: number;
  reference_code: string;
  full_name: string;
  phone_country_code: string;
  phone: string;
  whatsapp_country_code: string;
  whatsapp: string;
  business_name: string;
  business_type: string;
  city: string;
  area: string | null;
  email: string | null;
  notes: string | null;
  status: ProjectRegistrationStatus;
  admin_notes: string | null;
  restaurant_id: number | null;
  restaurant?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  full_phone?: string;
  full_whatsapp?: string;
  whatsapp_url?: string;
}

export interface ProjectRegistrationStats {
  total: number;
  new: number;
  under_review: number;
  contacted: number;
  approved: number;
  rejected: number;
  unreviewed: number;
}

export interface ProjectRegistrationUnreadCount {
  unreviewed_count: number;
  new_count: number;
  latest: {
    id: number;
    reference_code: string;
    business_name: string;
    full_name: string;
    created_at: string;
  } | null;
}

export interface ProjectRegistrationFormPayload {
  full_name: string;
  phone_country_code: string;
  phone: string;
  whatsapp_country_code: string;
  whatsapp: string;
  business_name: string;
  business_type: string;
  city: string;
  area?: string;
  email?: string;
  notes?: string;
}

export interface HomeProject {
  id: number;
  owner_user_id: number;
  name: string;
  type: string;
  slug: string;
  description: string | null;
  logo_path: string | null;
  logo_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  is_active: boolean;
  products_count?: number;
  orders_count?: number;
  owner?: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
  };
  settings?: RestaurantSetting;
  created_at: string;
  updated_at: string;
}

export interface HomeProjectProduct {
  id: number;
  restaurant_id: number;
  category_id?: number;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  is_available: boolean;
  stock_quantity: number | null;
  sort_order?: number;
  image_url?: string | null;
  images?: Array<{ id: number; image_path: string; image_url: string; is_primary: boolean }>;
  created_at?: string;
}

export interface HomeProjectDashboardStats {
  total_products: number;
  available_products: number;
  unavailable_products: number;
  total_orders: number;
  new_orders: number;
  in_progress_orders: number;
  completed_orders: number;
}

export interface HomeProjectOrdersStats {
  total: number;
  pending: number;
  unassigned: number;
  confirmed: number;
  out_for_delivery: number;
  delivered: number;
  cancelled: number;
}
