import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  dashboardApi,
  restaurantApi,
  settingsApi,
  categoryApi,
  productApi,
  tableApi,
  orderApi,
} from "@/api";

export function useRestaurantDashboard(restaurantSlug: string) {
  return useQuery({
    queryKey: ["restaurant-dashboard", restaurantSlug],
    queryFn: () => dashboardApi.getRestaurantDashboard(restaurantSlug),
    enabled: !!restaurantSlug,
    refetchInterval: 30_000,
  });
}

export function useRestaurants() {
  return useQuery({
    queryKey: ["restaurants"],
    queryFn: () => restaurantApi.list(),
  });
}

export function useRestaurant(slug: string) {
  return useQuery({
    queryKey: ["restaurants", slug],
    queryFn: () => restaurantApi.get(slug),
    enabled: !!slug,
  });
}

export function useCreateRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FormData) => restaurantApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["restaurants"] }),
  });
}

export function useUpdateRestaurant(slug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FormData) => restaurantApi.update(slug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["restaurants"] });
      qc.invalidateQueries({ queryKey: ["restaurants", slug] });
    },
  });
}

export function useDeleteRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => restaurantApi.delete(slug),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["restaurants"] }),
  });
}

export function useSettings(restaurantSlug: string) {
  return useQuery({
    queryKey: ["settings", restaurantSlug],
    queryFn: () => settingsApi.get(restaurantSlug),
    enabled: !!restaurantSlug,
  });
}

export function useUpdateSettings(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Record<string, unknown>>) =>
      settingsApi.update(restaurantSlug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurants", restaurantSlug] });
    },
  });
}

export function useCategories(restaurantSlug: string, params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["categories", restaurantSlug, params],
    queryFn: () => categoryApi.list(restaurantSlug, params),
    enabled: !!restaurantSlug,
  });
}

export function useCreateCategory(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FormData | Partial<Record<string, unknown>>) => categoryApi.create(restaurantSlug, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories", restaurantSlug] }),
  });
}

export function useUpdateCategory(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: FormData | Partial<Record<string, unknown>> }) =>
      categoryApi.update(restaurantSlug, id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories", restaurantSlug] }),
  });
}

export function useDeleteCategory(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => categoryApi.delete(restaurantSlug, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories", restaurantSlug] }),
  });
}

export function useProducts(restaurantSlug: string, params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["products", restaurantSlug, params],
    queryFn: () => productApi.list(restaurantSlug, params),
    enabled: !!restaurantSlug,
  });
}

export function useCreateProduct(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FormData) => productApi.create(restaurantSlug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useUpdateProduct(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, data }: { slug: string; data: FormData }) =>
      productApi.update(restaurantSlug, slug, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products", restaurantSlug] }),
  });
}

export function useDeleteProduct(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => productApi.delete(restaurantSlug, slug),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useUploadProductImages(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productSlug, data }: { productSlug: string; data: FormData }) =>
      productApi.uploadImages(restaurantSlug, productSlug, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products", restaurantSlug] }),
  });
}

export function useDeleteProductImage(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productSlug, imageId }: { productSlug: string; imageId: number }) =>
      productApi.deleteImage(restaurantSlug, productSlug, imageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products", restaurantSlug] }),
  });
}

export function useTables(restaurantSlug: string, params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["tables", restaurantSlug, params],
    queryFn: () => tableApi.list(restaurantSlug, params),
    enabled: !!restaurantSlug,
  });
}

export function useCreateTable(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Record<string, unknown>>) => tableApi.create(restaurantSlug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tables", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useUpdateTable(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Record<string, unknown>> }) =>
      tableApi.update(restaurantSlug, id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tables", restaurantSlug] }),
  });
}

export function useDeleteTable(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => tableApi.delete(restaurantSlug, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tables", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useGenerateQr(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => tableApi.generateQr(restaurantSlug, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tables", restaurantSlug] }),
  });
}

export function useUpdateTableStatus(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      tableApi.updateStatus(restaurantSlug, id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tables", restaurantSlug] }),
  });
}

export function useBulkQr(restaurantSlug: string) {
  return useMutation({
    mutationFn: (ids: number[]) => tableApi.bulkQr(restaurantSlug, ids),
  });
}

export function useCashierOrders(
  restaurantSlug: string,
  params?: Record<string, string | number>,
) {
  return useQuery({
    queryKey: ["cashier-orders", restaurantSlug, params],
    queryFn: () => orderApi.listCashier(restaurantSlug, params),
    enabled: !!restaurantSlug,
    refetchInterval: 10000,
  });
}

export function useUpdateOrderStatus(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderNumber, status }: { orderNumber: string; status: string }) =>
      orderApi.updateStatus(restaurantSlug, orderNumber, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cashier-orders", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}
