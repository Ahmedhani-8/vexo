import { api } from "./client";
import type {
  ApiResponse,
  PaginatedResponse,
  DashboardPayload,
  Restaurant,
  Plan,
  Subscription,
  User,
  AnalyticsPayload,
  SupportTicket,
  SupportTicketReply,
  Announcement,
  PlatformSetting,
  OwnerDashboardData,
  OwnerProduct,
  OwnerOrder,
  OwnerDiningTable,
  Category as OwnerCategory,
  RestaurantSetting as OwnerRestaurantSetting,
  Announcement as   OwnerAnnouncement,
  DeliveryZone,
  PlatformBranding,
  RestaurantOffer,
  RestaurantOfferPayload,
  LateNightDeal,
  LateNightPayload,
  LateNightAnalyticsPayload,
  ProjectRegistration,
  ProjectRegistrationStats,
  ProjectRegistrationUnreadCount,
  ProjectRegistrationFormPayload,
  ProjectRegistrationStatus,
} from "@/types";

const ADMIN = "/admin/super-admin";

export const ownerOfferApi = {
  list: async (slug: string) => (await api.get<ApiResponse<RestaurantOffer[]>>(`/restaurants/${slug}/offers`)).data.data,
  create: async (slug: string, payload: RestaurantOfferPayload) => (await api.post<ApiResponse<RestaurantOffer>>(`/restaurants/${slug}/offers`, payload)).data.data,
  update: async (slug: string, id: number, payload: RestaurantOfferPayload) => (await api.put<ApiResponse<RestaurantOffer>>(`/restaurants/${slug}/offers/${id}`, payload)).data.data,
  remove: async (slug: string, id: number) => { await api.delete(`/restaurants/${slug}/offers/${id}`); },
};

export const driverApi = {
  requestOrder: async (orderNumber: string) => (
    await api.post<ApiResponse<unknown>>(`/driver/orders/${orderNumber}/request`)
  ).data.data,
  cancelRequest: async (orderNumber: string) => (
    await api.post<ApiResponse<unknown>>(`/driver/orders/${orderNumber}/cancel-request`)
  ).data.data,
  updateDeliveryStatus: async (orderNumber: string, status: string) => (
    await api.patch<ApiResponse<unknown>>(`/driver/orders/${orderNumber}/delivery-status`, { status })
  ).data.data,
};

export const lateNightApi = {
  list: async (slug: string) => (await api.get<ApiResponse<{settings: OwnerRestaurantSetting; deals: LateNightDeal[]}>>(`/restaurants/${slug}/late-night-deals`)).data.data,
  settings: async (slug: string, payload: Record<string, unknown>) => (await api.put<ApiResponse<OwnerRestaurantSetting>>(`/restaurants/${slug}/late-night-deals/settings`, payload)).data.data,
  create: async (slug: string, payload: LateNightPayload) => (await api.post<ApiResponse<LateNightDeal>>(`/restaurants/${slug}/late-night-deals`, payload)).data.data,
  update: async (slug: string, id: number, payload: LateNightPayload) => (await api.put<ApiResponse<LateNightDeal>>(`/restaurants/${slug}/late-night-deals/${id}`, payload)).data.data,
  remove: async (slug: string, id: number) => { await api.delete(`/restaurants/${slug}/late-night-deals/${id}`); },
  orders: async (slug: string) => (await api.get<ApiResponse<import("@/types").OwnerLateNightOrdersPayload>>(`/restaurants/${slug}/late-night-deals/orders`)).data.data,
  exportOrders: async (slug: string) => {
    const { data } = await api.get<Blob>(`/restaurants/${slug}/late-night-deals/orders/export`, { responseType: "blob" });
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `late-night-restaurant-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  },
};

export const dashboardApi = {
  getDashboard: async () => {
    const { data } = await api.get<ApiResponse<DashboardPayload>>(`${ADMIN}/dashboard`);
    return data.data;
  },
};

export const deliveryWalletApi = {
  list: async () => {
    const { data } = await api.get<ApiResponse<Array<{
      id: number;
      name: string;
      type: string;
      wallet_reset_at: string | null;
      products_total: number;
      delivery_total: number;
      total: number;
    }>>>(`/admin/super-admin/delivery-wallets`);
    return data.data;
  },
  reset: async (restaurantId: number) => {
    const { data } = await api.post<ApiResponse<{ id: number; wallet_reset_at: string }>>(
      `/admin/super-admin/delivery-wallets/${restaurantId}/reset`,
    );
    return data.data;
  },
};

export const restaurantApi = {
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<Restaurant>>(`${ADMIN}/restaurants`, { params });
    return data;
  },
  get: async (id: number) => {
    const { data } = await api.get<ApiResponse<Restaurant>>(`${ADMIN}/restaurants/${id}`);
    return data.data;
  },
  create: async (payload: {
    name: string;
    slug: string;
    description?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    country?: string;
    owner_name: string;
    owner_email: string;
    owner_password: string;
    plan_id?: number;
  }) => {
    const { data } = await api.post<ApiResponse<Restaurant>>(`${ADMIN}/restaurants`, payload);
    return data.data;
  },
  update: async (id: number, payload: Partial<Restaurant>) => {
    const { data } = await api.put<ApiResponse<Restaurant>>(`${ADMIN}/restaurants/${id}`, payload);
    return data.data;
  },
  delete: async (id: number) => {
    const { data } = await api.delete<ApiResponse<null>>(`${ADMIN}/restaurants/${id}`);
    return data;
  },
  suspend: async (id: number) => {
    const { data } = await api.post<ApiResponse<Restaurant>>(`${ADMIN}/restaurants/${id}/suspend`);
    return data.data;
  },
  activate: async (id: number) => {
    const { data } = await api.post<ApiResponse<Restaurant>>(`${ADMIN}/restaurants/${id}/activate`);
    return data.data;
  },
};

export const homeProjectApi = {
  create: async (payload: {
    name: string;
    slug: string;
    description?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    country?: string;
    owner_name: string;
    owner_email: string;
    owner_password: string;
  }) => {
    const { data } = await api.post<ApiResponse<unknown>>(`${ADMIN}/home-projects`, payload);
    return data.data;
  },
};

export const planApi = {
  list: async () => {
    const { data } = await api.get<ApiResponse<Plan[]>>(`${ADMIN}/plans`);
    return data.data;
  },
  get: async (id: number) => {
    const { data } = await api.get<ApiResponse<Plan>>(`${ADMIN}/plans/${id}`);
    return data.data;
  },
  create: async (payload: Partial<Plan>) => {
    const { data } = await api.post<ApiResponse<Plan>>(`${ADMIN}/plans`, payload);
    return data.data;
  },
  update: async (id: number, payload: Partial<Plan>) => {
    const { data } = await api.put<ApiResponse<Plan>>(`${ADMIN}/plans/${id}`, payload);
    return data.data;
  },
  delete: async (id: number) => {
    const { data } = await api.delete<ApiResponse<null>>(`${ADMIN}/plans/${id}`);
    return data;
  },
};

export const subscriptionApi = {
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<Subscription>>(`${ADMIN}/subscriptions`, { params });
    return data;
  },
  get: async (id: number) => {
    const { data } = await api.get<ApiResponse<Subscription>>(`${ADMIN}/subscriptions/${id}`);
    return data.data;
  },
  create: async (payload: {
    restaurant_id: number;
    plan_id: number;
    status: string;
    billing_period: string;
    starts_at: string;
    ends_at?: string;
    trial_ends_at?: string;
    amount: number;
    notes?: string;
  }) => {
    const { data } = await api.post<ApiResponse<Subscription>>(`${ADMIN}/subscriptions`, payload);
    return data.data;
  },
  activate: async (id: number) => {
    const { data } = await api.post<ApiResponse<Subscription>>(`${ADMIN}/subscriptions/${id}/activate`);
    return data.data;
  },
  cancel: async (id: number) => {
    const { data } = await api.post<ApiResponse<Subscription>>(`${ADMIN}/subscriptions/${id}/cancel`);
    return data.data;
  },
};

export const userApi = {
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<User>>(`${ADMIN}/users`, { params });
    return data;
  },
  createDelivery: async (payload: { name: string; email: string; password: string; password_confirmation: string }) => {
    const { data } = await api.post<ApiResponse<User>>(`${ADMIN}/users`, payload);
    return data.data;
  },
  get: async (id: number) => {
    const { data } = await api.get<ApiResponse<User>>(`${ADMIN}/users/${id}`);
    return data.data;
  },
  update: async (id: number, payload: Partial<User>) => {
    const { data } = await api.put<ApiResponse<User>>(`${ADMIN}/users/${id}`, payload);
    return data.data;
  },
  delete: async (id: number) => {
    const { data } = await api.delete<ApiResponse<null>>(`${ADMIN}/users/${id}`);
    return data;
  },
  assignRole: async (id: number, payload: { role: string }) => {
    const { data } = await api.post<ApiResponse<User>>(`${ADMIN}/users/${id}/assign-role`, payload);
    return data.data;
  },
};

export const deliveryApi = {
  settings: async () => {
    const { data } = await api.get<ApiResponse<{ enable_takeaway: boolean; enable_delivery: boolean; zones: DeliveryZone[]; payment_methods: Array<{ key: string; label: string; number: string }> }>>("/delivery/settings");
    return data.data;
  },
  updateSettings: async (payload: Record<string, unknown>) => {
    const { data } = await api.patch<ApiResponse<{ enable_takeaway: boolean; enable_delivery: boolean; zones: DeliveryZone[]; payment_methods: Array<{ key: string; label: string; number: string }> }>>("/delivery/settings", payload);
    return data.data;
  },
  createZone: async (payload: Partial<DeliveryZone>) => {
    const { data } = await api.post<ApiResponse<DeliveryZone>>("/delivery/zones", payload);
    return data.data;
  },
  updateZone: async (id: number, payload: Partial<DeliveryZone>) => {
    const { data } = await api.patch<ApiResponse<DeliveryZone>>(`/delivery/zones/${id}`, payload);
    return data.data;
  },
  deleteZone: async (id: number) => {
    await api.delete(`/delivery/zones/${id}`);
  },
  dashboard: async () => {
    const { data } = await api.get<ApiResponse<{ stats: { total_orders: number; today_orders: number; pending_orders: number; accepted_orders: number; completed_orders: number; available_products: number; wallet_balance: number } }>>("/delivery/dashboard");
    return data.data;
  },
  products: async () => {
    const { data } = await api.get<ApiResponse<Array<{ id: number; restaurant_name: string; product_name: string | null; description: string | null; image_url: string | null; discounted_price: string; discount_percentage: number; available_quantity: number; remaining_quantity: number }>>>("/delivery/products");
    return data.data;
  },
  announcements: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<import("@/types").Announcement>>("/delivery/announcements", { params });
    return data;
  },
  markAnnouncementRead: async (id: number) => {
    await api.post(`/delivery/announcements/${id}/mark-read`);
  },
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<OwnerOrder>>("/delivery/orders", { params });
    return data;
  },
  get: async (orderNumber: string) => {
    const { data } = await api.get<ApiResponse<OwnerOrder>>(`/delivery/orders/${encodeURIComponent(orderNumber)}`);
    return data.data;
  },
  status: async (orderNumber: string, status: "confirmed" | "rejected") => {
    const { data } = await api.patch<ApiResponse<OwnerOrder>>(`/delivery/orders/${orderNumber}/status`, { status });
    return data.data;
  },
  rollover: async () => {
    const response = await api.get("/delivery/daily-rollover", { responseType: "blob" });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `late-night-delivery-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  },
  deleteArchivedOrders: async () => {
    const { data } = await api.delete<ApiResponse<{ deleted_orders: number }>>("/delivery/daily-rollover/orders");
    return data.data;
  },
};

export const analyticsApi = {
  get: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<ApiResponse<AnalyticsPayload>>(`${ADMIN}/analytics`, { params });
    return data.data;
  },
  lateNight: async (restaurantId?: number) => {
    const { data } = await api.get<ApiResponse<LateNightAnalyticsPayload>>(`${ADMIN}/analytics/late-night`, { params: restaurantId ? { restaurant_id: restaurantId } : undefined });
    return data.data;
  },
  exportLateNight: async (restaurantId?: number) => {
    const { data } = await api.get<Blob>(`${ADMIN}/analytics/late-night/export`, { params: restaurantId ? { restaurant_id: restaurantId } : undefined, responseType: "blob" });
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `late-night-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  },
  deleteLateNight: async () => {
    const { data } = await api.delete<ApiResponse<{ deleted_orders: number }>>(`${ADMIN}/analytics/late-night/orders`);
    return data.data;
  },
};

export const supportApi = {
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<SupportTicket>>(`${ADMIN}/support-tickets`, { params });
    return data;
  },
  get: async (id: number) => {
    const { data } = await api.get<ApiResponse<SupportTicket>>(`${ADMIN}/support-tickets/${id}`);
    return data.data;
  },
  create: async (payload: { restaurant_id: number; subject: string; description: string; category?: string; priority?: string }) => {
    const { data } = await api.post<ApiResponse<SupportTicket>>(`${ADMIN}/support-tickets`, payload);
    return data.data;
  },
  resolve: async (id: number) => {
    const { data } = await api.post<ApiResponse<SupportTicket>>(`${ADMIN}/support-tickets/${id}/resolve`);
    return data.data;
  },
  close: async (id: number) => {
    const { data } = await api.post<ApiResponse<SupportTicket>>(`${ADMIN}/support-tickets/${id}/close`);
    return data.data;
  },
  reopen: async (id: number) => {
    const { data } = await api.post<ApiResponse<SupportTicket>>(`${ADMIN}/support-tickets/${id}/reopen`);
    return data.data;
  },
  reply: async (id: number, message: string) => {
    const { data } = await api.post<ApiResponse<SupportTicketReply>>(`${ADMIN}/support-tickets/${id}/reply`, { message });
    return data.data;
  },
  assign: async (id: number, assignedTo: number) => {
    const { data } = await api.post<ApiResponse<SupportTicket>>(`${ADMIN}/support-tickets/${id}/assign`, { assigned_to: assignedTo });
    return data.data;
  },
  changePriority: async (id: number, priority: string) => {
    const { data } = await api.post<ApiResponse<SupportTicket>>(`${ADMIN}/support-tickets/${id}/change-priority`, { priority });
    return data.data;
  },
  unreadCount: async () => {
    const { data } = await api.get<ApiResponse<{ unread_count: number }>>(`${ADMIN}/support-tickets/unread-count`);
    return data.data;
  },
};

export const announcementApi = {
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<Announcement>>(`${ADMIN}/announcements`, { params });
    return data;
  },
  get: async (id: number) => {
    const { data } = await api.get<ApiResponse<Announcement>>(`${ADMIN}/announcements/${id}`);
    return data.data;
  },
  create: async (payload: Partial<Announcement> & { restaurant_ids?: number[]; plan_ids?: number[] }) => {
    const { data } = await api.post<ApiResponse<Announcement>>(`${ADMIN}/announcements`, payload);
    return data.data;
  },
  update: async (id: number, payload: Partial<Announcement> & { restaurant_ids?: number[]; plan_ids?: number[] }) => {
    const { data } = await api.put<ApiResponse<Announcement>>(`${ADMIN}/announcements/${id}`, payload);
    return data.data;
  },
  delete: async (id: number) => {
    const { data } = await api.delete<ApiResponse<null>>(`${ADMIN}/announcements/${id}`);
    return data;
  },
  toggleActive: async (id: number) => {
    const { data } = await api.post<ApiResponse<Announcement>>(`${ADMIN}/announcements/${id}/toggle-active`);
    return data.data;
  },
  togglePinned: async (id: number) => {
    const { data } = await api.post<ApiResponse<Announcement>>(`${ADMIN}/announcements/${id}/toggle-pinned`);
    return data.data;
  },
  markRead: async (id: number) => {
    const { data } = await api.post<ApiResponse<null>>(`${ADMIN}/announcements/${id}/mark-read`);
    return data;
  },
};

export const settingsApi = {
  get: async () => {
    const { data } = await api.get<ApiResponse<PlatformSetting[]>>(`${ADMIN}/settings`);
    return data.data;
  },
  update: async (payload: { settings: Record<string, string> }) => {
    const { data } = await api.put<ApiResponse<PlatformSetting[]>>(`${ADMIN}/settings`, payload);
    return data.data;
  },
  uploadLogo: async (file: File) => {
    const fd = new FormData();
    fd.append("logo", file);
    const { data } = await api.post<ApiResponse<{ logo_url: string; logo_path: string }>>(
      `${ADMIN}/settings/logo`,
      fd,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data.data;
  },
  deleteLogo: async () => {
    const { data } = await api.delete<ApiResponse<null>>(`${ADMIN}/settings/logo`);
    return data;
  },
};

export const platformBrandingApi = {
  get: async () => {
    const { data } = await api.get<ApiResponse<PlatformBranding>>("/public/platform-branding");
    return data.data;
  },
};

export const profileApi = {
  uploadAvatar: async (file: File) => {
    const fd = new FormData();
    fd.append("avatar", file);
    const { data } = await api.post<ApiResponse<{ avatar_url: string; avatar_path: string }>>(
      "/auth/avatar",
      fd,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data.data;
  },
  deleteAvatar: async () => {
    const { data } = await api.delete<ApiResponse<null>>("/auth/avatar");
    return data;
  },
};

// --- Owner API functions (merged from dashboard) ---

export const ownerRestaurantApi = {
  get: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<Restaurant>>(
      `/restaurants/${restaurantSlug}`,
    );
    return data.data;
  },
  update: async (restaurantSlug: string, payload: FormData | Partial<Restaurant>) => {
    const isForm = payload instanceof FormData;
    if (isForm) {
      payload.append("_method", "PUT");
      const { data } = await api.post<ApiResponse<Restaurant>>(
        `/restaurants/${restaurantSlug}`,
        payload,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data.data;
    }
    const { data } = await api.put<ApiResponse<Restaurant>>(
      `/restaurants/${restaurantSlug}`,
      payload,
    );
    return data.data;
  },
};

export const ownerDashboardApi = {
  getRestaurantDashboard: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<OwnerDashboardData>>(
      `/restaurants/${restaurantSlug}/dashboard`,
    );
    return data.data;
  },
};

export const ownerCategoryApi = {
  list: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<OwnerCategory>>(
      `/restaurants/${restaurantSlug}/categories`,
      { params },
    );
    return data;
  },
  get: async (restaurantSlug: string, id: number) => {
    const { data } = await api.get<ApiResponse<OwnerCategory>>(
      `/restaurants/${restaurantSlug}/categories/${id}`,
    );
    return data.data;
  },
  create: async (restaurantSlug: string, payload: FormData | Partial<OwnerCategory>) => {
    const isForm = payload instanceof FormData;
    const { data } = await api.post<ApiResponse<OwnerCategory>>(
      `/restaurants/${restaurantSlug}/categories`,
      payload,
      isForm ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
    );
    return data.data;
  },
  update: async (restaurantSlug: string, id: number, payload: FormData | Partial<OwnerCategory>) => {
    const isForm = payload instanceof FormData;
    if (isForm) {
      payload.append("_method", "PUT");
    }
    const { data } = await api.post<ApiResponse<OwnerCategory>>(
      `/restaurants/${restaurantSlug}/categories/${id}`,
      payload,
      isForm ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
    );
    return data.data;
  },
  delete: async (restaurantSlug: string, id: number) => {
    const { data } = await api.delete<ApiResponse<null>>(
      `/restaurants/${restaurantSlug}/categories/${id}`,
    );
    return data;
  },
};

export const ownerProductApi = {
  list: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<OwnerProduct>>(
      `/restaurants/${restaurantSlug}/products`,
      { params },
    );
    return data;
  },
  get: async (restaurantSlug: string, slug: string) => {
    const { data } = await api.get<ApiResponse<OwnerProduct>>(
      `/restaurants/${restaurantSlug}/products/${slug}`,
    );
    return data.data;
  },
  create: async (restaurantSlug: string, payload: FormData) => {
    const { data } = await api.post<ApiResponse<OwnerProduct>>(
      `/restaurants/${restaurantSlug}/products`,
      payload,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data.data;
  },
  update: async (restaurantSlug: string, productSlug: string, payload: FormData) => {
    payload.append("_method", "PUT");
    const { data } = await api.post<ApiResponse<OwnerProduct>>(
      `/restaurants/${restaurantSlug}/products/${productSlug}`,
      payload,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data.data;
  },
  delete: async (restaurantSlug: string, productSlug: string) => {
    const { data } = await api.delete<ApiResponse<null>>(
      `/restaurants/${restaurantSlug}/products/${productSlug}`,
    );
    return data;
  },
  duplicate: async (restaurantSlug: string, productSlug: string) => {
    const { data } = await api.post<ApiResponse<OwnerProduct>>(
      `/restaurants/${restaurantSlug}/products/${productSlug}/duplicate`,
    );
    return data.data;
  },
  uploadImages: async (restaurantSlug: string, productSlug: string, files: FormData) => {
    const { data } = await api.post<ApiResponse<OwnerProduct>>(
      `/restaurants/${restaurantSlug}/products/${productSlug}/images`,
      files,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data.data;
  },
  deleteImage: async (restaurantSlug: string, productSlug: string, imageId: number) => {
    const { data } = await api.delete<ApiResponse<null>>(
      `/restaurants/${restaurantSlug}/products/${productSlug}/images/${imageId}`,
    );
    return data;
  },
};

export const ownerTableApi = {
  list: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<OwnerDiningTable>>(
      `/restaurants/${restaurantSlug}/tables`,
      { params },
    );
    return data;
  },
  get: async (restaurantSlug: string, id: number) => {
    const { data } = await api.get<ApiResponse<OwnerDiningTable>>(
      `/restaurants/${restaurantSlug}/tables/${id}`,
    );
    return data.data;
  },
  create: async (restaurantSlug: string, payload: Partial<OwnerDiningTable>) => {
    const { data } = await api.post<ApiResponse<OwnerDiningTable>>(
      `/restaurants/${restaurantSlug}/tables`,
      payload,
    );
    return data.data;
  },
  update: async (restaurantSlug: string, id: number, payload: Partial<OwnerDiningTable>) => {
    const { data } = await api.put<ApiResponse<OwnerDiningTable>>(
      `/restaurants/${restaurantSlug}/tables/${id}`,
      payload,
    );
    return data.data;
  },
  delete: async (restaurantSlug: string, id: number) => {
    const { data } = await api.delete<ApiResponse<null>>(
      `/restaurants/${restaurantSlug}/tables/${id}`,
    );
    return data;
  },
  generateQr: async (restaurantSlug: string, id: number) => {
    const { data } = await api.post<ApiResponse<OwnerDiningTable>>(
      `/restaurants/${restaurantSlug}/tables/${id}/qr-code`,
    );
    return data.data;
  },
  updateStatus: async (restaurantSlug: string, id: number, status: string) => {
    const { data } = await api.patch<ApiResponse<OwnerDiningTable>>(
      `/restaurants/${restaurantSlug}/tables/${id}/status`,
      { status },
    );
    return data.data;
  },
  bulkQr: async (restaurantSlug: string, ids: number[]) => {
    const response = await api.post(
      `/restaurants/${restaurantSlug}/tables/bulk-qr`,
      { ids },
      { responseType: "blob" },
    );
    return response.data as Blob;
  },
};

export const ownerOrderApi = {
  listCashier: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<OwnerOrder>>(
      `/restaurants/${restaurantSlug}/cashier/orders`,
      { params },
    );
    return data;
  },
  getCashier: async (restaurantSlug: string, orderNumber: string) => {
    const { data } = await api.get<ApiResponse<OwnerOrder>>(
      `/restaurants/${restaurantSlug}/cashier/orders/${orderNumber}`,
    );
    return data.data;
  },
  updateStatus: async (restaurantSlug: string, orderNumber: string, status: string) => {
    const { data } = await api.patch<ApiResponse<OwnerOrder>>(
      `/restaurants/${restaurantSlug}/cashier/orders/${orderNumber}/status`,
      { status },
    );
    return data.data;
  },
  statusCounts: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<Record<string, number>>>(
      `/restaurants/${restaurantSlug}/cashier/orders/status-counts`,
    );
    return data.data;
  },
  waiterCalls: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<import("@/types").WaiterCall[]>>(
      `/restaurants/${restaurantSlug}/cashier/waiter-calls`,
    );
    return data.data;
  },
  serveWaiterCall: async (restaurantSlug: string, id: number) => {
    await api.patch(`/restaurants/${restaurantSlug}/cashier/waiter-calls/${id}/serve`);
  },
};

export const ownerDailyRolloverApi = {
  export: async (restaurantSlug: string, format: "xlsx" | "pdf") => {
    const response = await api.post<Blob>(
      `/restaurants/${restaurantSlug}/daily-rollover`,
      { format },
      {
        responseType: "blob",
        transformResponse: [(data) => data],
      },
    );
    if (response.data.size === 0) {
      throw new Error("The report file is empty.");
    }
    return response.data;
  },
  deleteArchivedOrders: async (restaurantSlug: string) => {
    const { data } = await api.delete<ApiResponse<{ deleted_orders: number }>>(
      `/restaurants/${restaurantSlug}/daily-rollover/orders`,
    );
    return data.data;
  },
};

export const ownerSettingsApi = {
  get: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<OwnerRestaurantSetting>>(
      `/restaurants/${restaurantSlug}/settings`,
    );
    return data.data;
  },
  update: async (restaurantSlug: string, payload: Partial<OwnerRestaurantSetting>) => {
    const { data } = await api.put<ApiResponse<OwnerRestaurantSetting>>(
      `/restaurants/${restaurantSlug}/settings`,
      payload,
    );
    return data.data;
  },
};

export const ownerDeliveryZoneApi = {
  list: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<DeliveryZone[]>>(
      `/restaurants/${restaurantSlug}/delivery-zones`,
    );
    return data.data;
  },
  create: async (restaurantSlug: string, payload: Partial<DeliveryZone>) => {
    const { data } = await api.post<ApiResponse<DeliveryZone>>(
      `/restaurants/${restaurantSlug}/delivery-zones`,
      payload,
    );
    return data.data;
  },
  update: async (restaurantSlug: string, id: number, payload: Partial<DeliveryZone>) => {
    const { data } = await api.put<ApiResponse<DeliveryZone>>(
      `/restaurants/${restaurantSlug}/delivery-zones/${id}`,
      payload,
    );
    return data.data;
  },
  remove: async (restaurantSlug: string, id: number) => {
    const { data } = await api.delete<ApiResponse<null>>(
      `/restaurants/${restaurantSlug}/delivery-zones/${id}`,
    );
    return data;
  },
};

export const ownerAnnouncementApi = {
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<OwnerAnnouncement>>("/announcements", { params });
    return data;
  },
  get: async (id: number) => {
    const { data } = await api.get<ApiResponse<OwnerAnnouncement>>(`/announcements/${id}`);
    return data.data;
  },
  markRead: async (id: number) => {
    const { data } = await api.post<ApiResponse<null>>(`/announcements/${id}/mark-read`);
    return data;
  },
  unreadCount: async () => {
    const { data } = await api.get<ApiResponse<{ unread_count: number; latest_unread: OwnerAnnouncement[] }>>("/announcements/unread-count");
    return data.data;
  },
};

export const ownerSupportApi = {
  list: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<SupportTicket>>(
      `/restaurants/${restaurantSlug}/support`,
      { params },
    );
    return data;
  },
  get: async (restaurantSlug: string, id: number) => {
    const { data } = await api.get<ApiResponse<SupportTicket>>(
      `/restaurants/${restaurantSlug}/support/${id}`,
    );
    return data.data;
  },
  create: async (restaurantSlug: string, payload: { subject: string; description: string; category?: string; priority?: string }) => {
    const { data } = await api.post<ApiResponse<SupportTicket>>(
      `/restaurants/${restaurantSlug}/support`,
      payload,
    );
    return data.data;
  },
  reply: async (restaurantSlug: string, id: number, message: string) => {
    const { data } = await api.post<ApiResponse<SupportTicketReply>>(
      `/restaurants/${restaurantSlug}/support/${id}/reply`,
      { message },
    );
    return data.data;
  },
  close: async (restaurantSlug: string, id: number) => {
    const { data } = await api.post<ApiResponse<SupportTicket>>(
      `/restaurants/${restaurantSlug}/support/${id}/close`,
    );
    return data.data;
  },
  unreadCount: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<{ unread_count: number }>>(
      `/restaurants/${restaurantSlug}/support/unread-count`,
    );
    return data.data;
  },
};

export const publicProjectRegistrationApi = {
  submit: async (payload: ProjectRegistrationFormPayload) => {
    const { data } = await api.post<{
      success: boolean;
      message: string;
      data: { id: number; reference_code: string };
    }>("/public/project-registrations", payload);
    return data;
  },
};

export const projectRegistrationApi = {
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<ProjectRegistration>>(
      `${ADMIN}/project-registrations`,
      { params },
    );
    return data;
  },
  stats: async () => {
    const { data } = await api.get<ProjectRegistrationStats>(
      `${ADMIN}/project-registrations/stats`,
    );
    return data;
  },
  unreadCount: async () => {
    const { data } = await api.get<ProjectRegistrationUnreadCount>(
      `${ADMIN}/project-registrations/unread-count`,
    );
    return data;
  },
  get: async (id: number) => {
    const { data } = await api.get<{ registration: ProjectRegistration }>(
      `${ADMIN}/project-registrations/${id}`,
    );
    return data.registration;
  },
  updateStatus: async (id: number, status: ProjectRegistrationStatus) => {
    const { data } = await api.patch<{
      success: boolean;
      message: string;
      registration: ProjectRegistration;
    }>(`${ADMIN}/project-registrations/${id}/status`, { status });
    return data;
  },
  updateNotes: async (id: number, admin_notes: string | null) => {
    const { data } = await api.patch<{
      success: boolean;
      message: string;
      registration: ProjectRegistration;
    }>(`${ADMIN}/project-registrations/${id}/notes`, { admin_notes });
    return data;
  },
  linkRestaurant: async (id: number, restaurant_id: number) => {
    const { data } = await api.post<{
      success: boolean;
      message: string;
      registration: ProjectRegistration;
    }>(`${ADMIN}/project-registrations/${id}/link-restaurant`, { restaurant_id });
    return data;
  },
  delete: async (id: number) => {
    const { data } = await api.delete<{ success: boolean; message: string }>(
      `${ADMIN}/project-registrations/${id}`,
    );
    return data;
  },
};
