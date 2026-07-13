import { api } from "./client";
import type {
  ApiResponse,
  PaginatedResponse,
  RestaurantDashboardData,
  Restaurant,
  RestaurantSetting,
  Category,
  Product,
  DiningTable,
  Order,
} from "@/types";

export const dashboardApi = {
  getRestaurantDashboard: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<RestaurantDashboardData>>(
      `/restaurants/${restaurantSlug}/dashboard`,
    );
    return data.data;
  },
};

export const restaurantApi = {
  list: async (params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<Restaurant>>("/restaurants", { params });
    return data;
  },
  get: async (slug: string) => {
    const { data } = await api.get<ApiResponse<Restaurant>>(`/restaurants/${slug}`);
    return data.data;
  },
  create: async (payload: FormData) => {
    const { data } = await api.post<ApiResponse<Restaurant>>("/restaurants", payload, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },
  update: async (slug: string, payload: FormData) => {
    payload.append("_method", "PUT");
    const { data } = await api.post<ApiResponse<Restaurant>>(`/restaurants/${slug}`, payload, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },
  delete: async (slug: string) => {
    const { data } = await api.delete<ApiResponse<null>>(`/restaurants/${slug}`);
    return data;
  },
};

export const settingsApi = {
  get: async (restaurantSlug: string) => {
    const { data } = await api.get<ApiResponse<RestaurantSetting>>(
      `/restaurants/${restaurantSlug}/settings`,
    );
    return data.data;
  },
  update: async (restaurantSlug: string, payload: Partial<RestaurantSetting>) => {
    const { data } = await api.put<ApiResponse<RestaurantSetting>>(
      `/restaurants/${restaurantSlug}/settings`,
      payload,
    );
    return data.data;
  },
};

export const categoryApi = {
  list: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<Category>>(
      `/restaurants/${restaurantSlug}/categories`,
      { params },
    );
    return data;
  },
  get: async (restaurantSlug: string, id: number) => {
    const { data } = await api.get<ApiResponse<Category>>(
      `/restaurants/${restaurantSlug}/categories/${id}`,
    );
    return data.data;
  },
  create: async (restaurantSlug: string, payload: FormData | Partial<Category>) => {
    const isForm = payload instanceof FormData;
    const { data } = await api.post<ApiResponse<Category>>(
      `/restaurants/${restaurantSlug}/categories`,
      payload,
      isForm ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
    );
    return data.data;
  },
  update: async (restaurantSlug: string, id: number, payload: FormData | Partial<Category>) => {
    const isForm = payload instanceof FormData;
    if (isForm) {
      payload.append("_method", "PUT");
    }
    const { data } = await api.post<ApiResponse<Category>>(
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

export const productApi = {
  list: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<Product>>(
      `/restaurants/${restaurantSlug}/products`,
      { params },
    );
    return data;
  },
  get: async (restaurantSlug: string, slug: string) => {
    const { data } = await api.get<ApiResponse<Product>>(
      `/restaurants/${restaurantSlug}/products/${slug}`,
    );
    return data.data;
  },
  create: async (restaurantSlug: string, payload: FormData) => {
    const { data } = await api.post<ApiResponse<Product>>(
      `/restaurants/${restaurantSlug}/products`,
      payload,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data.data;
  },
  update: async (restaurantSlug: string, productSlug: string, payload: FormData) => {
    payload.append("_method", "PUT");
    const { data } = await api.post<ApiResponse<Product>>(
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
  uploadImages: async (restaurantSlug: string, productSlug: string, files: FormData) => {
    const { data } = await api.post<ApiResponse<Product>>(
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

export const tableApi = {
  list: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<DiningTable>>(
      `/restaurants/${restaurantSlug}/tables`,
      { params },
    );
    return data;
  },
  get: async (restaurantSlug: string, id: number) => {
    const { data } = await api.get<ApiResponse<DiningTable>>(
      `/restaurants/${restaurantSlug}/tables/${id}`,
    );
    return data.data;
  },
  create: async (restaurantSlug: string, payload: Partial<DiningTable>) => {
    const { data } = await api.post<ApiResponse<DiningTable>>(
      `/restaurants/${restaurantSlug}/tables`,
      payload,
    );
    return data.data;
  },
  update: async (restaurantSlug: string, id: number, payload: Partial<DiningTable>) => {
    const { data } = await api.put<ApiResponse<DiningTable>>(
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
    const { data } = await api.post<ApiResponse<DiningTable>>(
      `/restaurants/${restaurantSlug}/tables/${id}/qr-code`,
    );
    return data.data;
  },
  updateStatus: async (restaurantSlug: string, id: number, status: string) => {
    const { data } = await api.patch<ApiResponse<DiningTable>>(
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

export const orderApi = {
  listCashier: async (restaurantSlug: string, params?: Record<string, string | number>) => {
    const { data } = await api.get<PaginatedResponse<Order>>(
      `/restaurants/${restaurantSlug}/cashier/orders`,
      { params },
    );
    return data;
  },
  getCashier: async (restaurantSlug: string, orderNumber: string) => {
    const { data } = await api.get<ApiResponse<Order>>(
      `/restaurants/${restaurantSlug}/cashier/orders/${orderNumber}`,
    );
    return data.data;
  },
  updateStatus: async (restaurantSlug: string, orderNumber: string, status: string) => {
    const { data } = await api.patch<ApiResponse<Order>>(
      `/restaurants/${restaurantSlug}/cashier/orders/${orderNumber}/status`,
      { status },
    );
    return data.data;
  },
};
