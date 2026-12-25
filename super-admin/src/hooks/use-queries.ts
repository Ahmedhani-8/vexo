import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  dashboardApi,
  restaurantApi,
  homeProjectApi,
  planApi,
  subscriptionApi,
  userApi,
  analyticsApi,
  supportApi,
  announcementApi,
  settingsApi,
  platformBrandingApi,
  profileApi,
  ownerRestaurantApi,
  ownerDashboardApi,
  ownerCategoryApi,
  ownerProductApi,
  ownerTableApi,
  ownerOrderApi,
  ownerSettingsApi,
  ownerAnnouncementApi,
  ownerSupportApi,
  ownerDeliveryZoneApi,
  projectRegistrationApi,
} from "@/api";
import { mergeUpdatedOrder } from "@/lib/order-cache";
import type {
  OwnerOrder,
  PaginatedResponse,
  ProjectRegistrationStatus,
} from "@/types";

export function useSuperDashboard() {
  return useQuery({
    queryKey: ["super-dashboard"],
    queryFn: () => dashboardApi.getDashboard(),
    refetchInterval: 30_000,
  });
}

export function useRestaurants(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["admin-restaurants", params],
    queryFn: () => restaurantApi.list(params),
  });
}

export function useRestaurant(id: number) {
  return useQuery({
    queryKey: ["admin-restaurant", id],
    queryFn: () => restaurantApi.get(id),
    enabled: !!id,
  });
}

export function useSuspendRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => restaurantApi.suspend(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-restaurants"] });
    },
  });
}

export function useActivateRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => restaurantApi.activate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-restaurants"] });
    },
  });
}

export function useDeleteRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => restaurantApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-restaurants"] });
    },
  });
}

export function useUpdateRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Record<string, unknown>> }) =>
      restaurantApi.update(id, data as Partial<import("@/types").Restaurant>),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-restaurants"] }),
  });
}

export function useCreateRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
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
    }) => restaurantApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-restaurants"] }),
  });
}

export function useCreateHomeProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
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
    }) => homeProjectApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-home-projects"] }),
  });
}

export function usePlans() {
  return useQuery({
    queryKey: ["admin-plans"],
    queryFn: () => planApi.list(),
  });
}

export function usePlan(id: number) {
  return useQuery({
    queryKey: ["admin-plan", id],
    queryFn: () => planApi.get(id),
    enabled: !!id,
  });
}

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Record<string, unknown>>) => planApi.create(data as Partial<import("@/types").Plan>),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-plans"] }),
  });
}

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Record<string, unknown>> }) =>
      planApi.update(id, data as Partial<import("@/types").Plan>),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-plans"] }),
  });
}

export function useDeletePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => planApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-plans"] }),
  });
}

export function useSubscriptions(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["admin-subscriptions", params],
    queryFn: () => subscriptionApi.list(params),
  });
}

export function useCreateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      restaurant_id: number;
      plan_id: number;
      status: string;
      billing_period: string;
      starts_at: string;
      ends_at?: string;
      trial_ends_at?: string;
      amount: number;
      notes?: string;
    }) => subscriptionApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-subscriptions"] }),
  });
}

export function useActivateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => subscriptionApi.activate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-subscriptions"] }),
  });
}

export function useCancelSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => subscriptionApi.cancel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-subscriptions"] }),
  });
}

export function useUsers(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["admin-users", params],
    queryFn: () => userApi.list(params),
  });
}

export function useUser(id: number) {
  return useQuery({
    queryKey: ["admin-user", id],
    queryFn: () => userApi.get(id),
    enabled: !!id,
  });
}

export function useAssignUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { role: string } }) => userApi.assignRole(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}

export function useCreateDeliveryUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; email: string; password: string; password_confirmation: string }) =>
      userApi.createDelivery(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Record<string, unknown>> }) =>
      userApi.update(id, data as Partial<import("@/types").User>),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => userApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}

export function useAnalytics() {
  return useQuery({
    queryKey: ["admin-analytics"],
    queryFn: () => analyticsApi.get(),
  });
}

export function useSupportTickets(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["admin-support-tickets", params],
    queryFn: () => supportApi.list(params),
  });
}

export function useSupportTicket(id: number) {
  return useQuery({
    queryKey: ["admin-support-ticket", id],
    queryFn: () => supportApi.get(id),
    enabled: !!id,
    refetchInterval: 5000,
  });
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { subject: string; description: string; priority: string; restaurant_id: number }) =>
      supportApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-support-tickets"] }),
  });
}

export function useResolveTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => supportApi.resolve(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-support-tickets"] }),
  });
}

export function useCloseTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => supportApi.close(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-support-tickets"] }),
  });
}

export function useReplyTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, message }: { id: number; message: string }) => supportApi.reply(id, message),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-support-tickets"] }),
  });
}

export function useSupportUnreadCount() {
  return useQuery({
    queryKey: ["admin-support-unread"],
    queryFn: () => supportApi.unreadCount(),
    refetchInterval: 15000,
  });
}

export function useAnnouncements(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["admin-announcements", params],
    queryFn: () => announcementApi.list(params),
  });
}

export function useCreateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Record<string, unknown>>) =>
      announcementApi.create(data as Partial<import("@/types").Announcement>),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useUpdateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Record<string, unknown>> }) =>
      announcementApi.update(id, data as Partial<import("@/types").Announcement>),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useDeleteAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => announcementApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useToggleAnnouncementActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => announcementApi.toggleActive(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useToggleAnnouncementPinned() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => announcementApi.togglePinned(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useMarkAnnouncementRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => announcementApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useOwnerSupportTickets(restaurantSlug: string, params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["owner-support-tickets", restaurantSlug, params],
    queryFn: () => ownerSupportApi.list(restaurantSlug, params),
    enabled: !!restaurantSlug,
  });
}

export function useOwnerSupportTicket(restaurantSlug: string, id: number) {
  return useQuery({
    queryKey: ["owner-support-ticket", restaurantSlug, id],
    queryFn: () => ownerSupportApi.get(restaurantSlug, id),
    enabled: !!restaurantSlug && !!id,
    refetchInterval: 5000,
  });
}

export function useCreateOwnerSupportTicket(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { subject: string; description: string; category?: string; priority?: string }) =>
      ownerSupportApi.create(restaurantSlug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-support-tickets", restaurantSlug] });
    },
  });
}

export function useReplyOwnerSupportTicket(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, message }: { id: number; message: string }) =>
      ownerSupportApi.reply(restaurantSlug, id, message),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["owner-support-tickets", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["owner-support-ticket", restaurantSlug, variables.id] });
    },
  });
}

export function useCloseOwnerSupportTicket(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ownerSupportApi.close(restaurantSlug, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-support-tickets", restaurantSlug] });
    },
  });
}

export function useOwnerSupportUnreadCount(restaurantSlug: string) {
  return useQuery({
    queryKey: ["owner-support-unread", restaurantSlug],
    queryFn: () => ownerSupportApi.unreadCount(restaurantSlug),
    enabled: !!restaurantSlug,
    refetchInterval: 15000,
  });
}

export function usePlatformSettings() {
  return useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => settingsApi.get(),
  });
}

export function usePlatformBranding() {
  return useQuery({
    queryKey: ["platform-branding"],
    queryFn: () => platformBrandingApi.get(),
    staleTime: 5 * 60_000,
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { settings: Record<string, string> }) => settingsApi.update(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-settings"] }),
  });
}

export function useUploadPlatformLogo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => settingsApi.uploadLogo(file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-settings"] }),
  });
}

export function useDeletePlatformLogo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => settingsApi.deleteLogo(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-settings"] }),
  });
}

export function useUploadAvatar() {
  return useMutation({
    mutationFn: (file: File) => profileApi.uploadAvatar(file),
  });
}

export function useDeleteAvatar() {
  return useMutation({
    mutationFn: () => profileApi.deleteAvatar(),
  });
}

// --- Owner hooks (merged from dashboard) ---

export function useOwnerRestaurant(restaurantSlug: string) {
  return useQuery({
    queryKey: ["owner-restaurant", restaurantSlug],
    queryFn: () => ownerRestaurantApi.get(restaurantSlug),
    enabled: !!restaurantSlug,
  });
}

export function useUpdateOwnerRestaurant(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id: _id, data }: { id: number; data: FormData | Partial<Record<string, unknown>> }) =>
      ownerRestaurantApi.update(restaurantSlug, data as FormData | Partial<import("@/types").Restaurant>),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-restaurant", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useRestaurantDashboard(restaurantSlug: string) {
  return useQuery({
    queryKey: ["restaurant-dashboard", restaurantSlug],
    queryFn: () => ownerDashboardApi.getRestaurantDashboard(restaurantSlug),
    enabled: !!restaurantSlug,
    refetchInterval: 30_000,
  });
}

export function useOwnerCategories(restaurantSlug: string, params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["owner-categories", restaurantSlug, params],
    queryFn: () => ownerCategoryApi.list(restaurantSlug, params),
    enabled: !!restaurantSlug,
  });
}

export function useCreateOwnerCategory(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FormData | Partial<Record<string, unknown>>) => ownerCategoryApi.create(restaurantSlug, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["owner-categories", restaurantSlug] }),
  });
}

export function useUpdateOwnerCategory(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: FormData | Partial<Record<string, unknown>> }) =>
      ownerCategoryApi.update(restaurantSlug, id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["owner-categories", restaurantSlug] }),
  });
}

export function useDeleteOwnerCategory(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ownerCategoryApi.delete(restaurantSlug, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["owner-categories", restaurantSlug] }),
  });
}

export function useOwnerProducts(restaurantSlug: string, params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["owner-products", restaurantSlug, params],
    queryFn: () => ownerProductApi.list(restaurantSlug, params),
    enabled: !!restaurantSlug,
  });
}

export function useCreateOwnerProduct(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FormData) => ownerProductApi.create(restaurantSlug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-products", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useUpdateOwnerProduct(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, data }: { slug: string; data: FormData }) =>
      ownerProductApi.update(restaurantSlug, slug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-products", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useDeleteOwnerProduct(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => ownerProductApi.delete(restaurantSlug, slug),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-products", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useDeleteOwnerProductImage(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productSlug, imageId }: { productSlug: string; imageId: number }) =>
      ownerProductApi.deleteImage(restaurantSlug, productSlug, imageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["owner-products", restaurantSlug] }),
  });
}

export function useOwnerTables(restaurantSlug: string, params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["owner-tables", restaurantSlug, params],
    queryFn: () => ownerTableApi.list(restaurantSlug, params),
    enabled: !!restaurantSlug,
  });
}

export function useCreateOwnerTable(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Record<string, unknown>>) => ownerTableApi.create(restaurantSlug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-tables", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useUpdateOwnerTable(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Record<string, unknown>> }) =>
      ownerTableApi.update(restaurantSlug, id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-tables", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useDeleteOwnerTable(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ownerTableApi.delete(restaurantSlug, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-tables", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useGenerateOwnerQr(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ownerTableApi.generateQr(restaurantSlug, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["owner-tables", restaurantSlug] }),
  });
}

export function useUpdateOwnerTableStatus(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      ownerTableApi.updateStatus(restaurantSlug, id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-tables", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useBulkOwnerQr(restaurantSlug: string) {
  return useMutation({
    mutationFn: (ids: number[]) => ownerTableApi.bulkQr(restaurantSlug, ids),
  });
}

export function useOwnerCashierOrders(
  restaurantSlug: string,
  params?: Record<string, string | number>,
) {
  return useQuery({
    queryKey: ["owner-cashier-orders", restaurantSlug, params],
    queryFn: () => ownerOrderApi.listCashier(restaurantSlug, params),
    enabled: !!restaurantSlug,
    refetchInterval: 3000,
  });
}

export function useOwnerOrderStatusCounts(restaurantSlug: string) {
  return useQuery({
    queryKey: ["owner-order-status-counts", restaurantSlug],
    queryFn: () => ownerOrderApi.statusCounts(restaurantSlug),
    enabled: !!restaurantSlug,
    refetchInterval: 10000,
  });
}

export function useOwnerWaiterCalls(restaurantSlug: string) {
  return useQuery({
    queryKey: ["owner-waiter-calls", restaurantSlug],
    queryFn: () => ownerOrderApi.waiterCalls(restaurantSlug),
    enabled: !!restaurantSlug,
    refetchInterval: 3000,
  });
}

export function useServeOwnerWaiterCall(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ownerOrderApi.serveWaiterCall(restaurantSlug, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["owner-waiter-calls", restaurantSlug] }),
  });
}

export function useUpdateOwnerOrderStatus(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderNumber, status }: { orderNumber: string; status: string }) =>
      ownerOrderApi.updateStatus(restaurantSlug, orderNumber, status),
    onSuccess: (updatedOrder) => {
      qc.setQueriesData<PaginatedResponse<OwnerOrder>>(
        { queryKey: ["owner-cashier-orders", restaurantSlug] },
        (oldData) => {
          if (!oldData) return oldData;
          return { ...oldData, data: mergeUpdatedOrder(oldData.data, updatedOrder) };
        },
      );
      qc.invalidateQueries({ queryKey: ["owner-cashier-orders", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["owner-order-status-counts", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useOwnerSettings(restaurantSlug: string) {
  return useQuery({
    queryKey: ["owner-settings", restaurantSlug],
    queryFn: () => ownerSettingsApi.get(restaurantSlug),
    enabled: !!restaurantSlug,
  });
}

export function useUpdateOwnerSettings(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Record<string, unknown>>) =>
      ownerSettingsApi.update(restaurantSlug, data),
    onSuccess: (data) => {
      qc.setQueryData(["owner-settings", restaurantSlug], data);
      qc.invalidateQueries({ queryKey: ["owner-restaurant", restaurantSlug] });
      qc.invalidateQueries({ queryKey: ["restaurant-dashboard", restaurantSlug] });
    },
  });
}

export function useOwnerAnnouncements(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["owner-announcements", params],
    queryFn: () => ownerAnnouncementApi.list(params),
  });
}

export function useOwnerMarkAnnouncementRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ownerAnnouncementApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-announcements"] });
      qc.invalidateQueries({ queryKey: ["owner-announcements-unread-count"] });
    },
  });
}

export function useOwnerAnnouncementUnreadCount() {
  return useQuery({
    queryKey: ["owner-announcements-unread-count"],
    queryFn: () => ownerAnnouncementApi.unreadCount(),
    refetchInterval: 10000,
  });
}

export function useOwnerDeliveryZones(restaurantSlug: string) {
  return useQuery({
    queryKey: ["owner-delivery-zones", restaurantSlug],
    queryFn: () => ownerDeliveryZoneApi.list(restaurantSlug),
    enabled: !!restaurantSlug,
  });
}

export function useCreateOwnerDeliveryZone(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      ownerDeliveryZoneApi.create(restaurantSlug, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-delivery-zones", restaurantSlug] });
    },
  });
}

export function useUpdateOwnerDeliveryZone(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) =>
      ownerDeliveryZoneApi.update(restaurantSlug, id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-delivery-zones", restaurantSlug] });
    },
  });
}

export function useDeleteOwnerDeliveryZone(restaurantSlug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ownerDeliveryZoneApi.remove(restaurantSlug, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owner-delivery-zones", restaurantSlug] });
    },
  });
}

export function useProjectRegistrations(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ["project-registrations", params],
    queryFn: () => projectRegistrationApi.list(params),
  });
}

export function useProjectRegistrationStats() {
  return useQuery({
    queryKey: ["project-registration-stats"],
    queryFn: () => projectRegistrationApi.stats(),
    refetchInterval: 15_000,
  });
}

export function useProjectRegistrationUnreadCount(options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ["project-registration-unread-count"],
    queryFn: () => projectRegistrationApi.unreadCount(),
    refetchInterval: options?.refetchInterval ?? 8_000,
  });
}

export function useProjectRegistration(id: number | null) {
  return useQuery({
    queryKey: ["project-registration", id],
    queryFn: () => projectRegistrationApi.get(id!),
    enabled: id !== null && id > 0,
  });
}

export function useUpdateProjectRegistrationStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: ProjectRegistrationStatus }) =>
      projectRegistrationApi.updateStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-registrations"] });
      qc.invalidateQueries({ queryKey: ["project-registration-stats"] });
      qc.invalidateQueries({ queryKey: ["project-registration-unread-count"] });
    },
  });
}

export function useUpdateProjectRegistrationNotes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, notes }: { id: number; notes: string | null }) =>
      projectRegistrationApi.updateNotes(id, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-registrations"] });
    },
  });
}

export function useLinkProjectRegistrationRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, restaurantId }: { id: number; restaurantId: number }) =>
      projectRegistrationApi.linkRestaurant(id, restaurantId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-registrations"] });
      qc.invalidateQueries({ queryKey: ["project-registration-stats"] });
      qc.invalidateQueries({ queryKey: ["project-registration-unread-count"] });
    },
  });
}

export function useDeleteProjectRegistration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => projectRegistrationApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-registrations"] });
      qc.invalidateQueries({ queryKey: ["project-registration-stats"] });
      qc.invalidateQueries({ queryKey: ["project-registration-unread-count"] });
    },
  });
}
