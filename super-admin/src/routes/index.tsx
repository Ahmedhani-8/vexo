import { Routes, Route, Navigate, useParams } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { LoginPage } from "@/pages/auth/login-page";
import { LogoutPage } from "@/pages/auth/logout-page";
import { DashboardPage } from "@/pages/dashboard/dashboard-page";
import { RestaurantsPage } from "@/pages/restaurants/restaurants-page";
import { RestaurantDetailPage } from "@/pages/restaurants/restaurant-detail-page";
import { UsersPage } from "@/pages/users/users-page";
import { AnalyticsPage } from "@/pages/analytics/analytics-page";
import { LateNightAnalyticsPage } from "@/pages/analytics/late-night-analytics-page";
import { SupportPage } from "@/pages/support/support-page";
import { AnnouncementsPage } from "@/pages/announcements/announcements-page";
import { SettingsPage } from "@/pages/settings/settings-page";
import { ProfilePage } from "@/pages/profile/profile-page";
import { ProjectRegistrationsPage } from "@/pages/project-registrations/project-registrations-page";
import { NotFoundPage } from "@/pages/not-found-page";
import { OwnerDashboardPage } from "@/pages/owner/dashboard-page";
import { OwnerCategoriesPage } from "@/pages/owner/categories-page";
import { OwnerProductsPage } from "@/pages/owner/products-page";
import { OwnerOffersPage } from "@/pages/owner/offers-page";
import { OwnerLateNightDealsPage } from "@/pages/owner/late-night-deals-page";
import { OwnerTablesPage } from "@/pages/owner/tables-page";
import { OwnerOrdersPage } from "@/pages/owner/orders-page";
import { OwnerOnlineOrderingPage } from "@/pages/owner/online-ordering-page";
import { OwnerSettingsPage } from "@/pages/owner/settings-page";
import { OwnerSupportPage } from "@/pages/owner/support-page";
import { OrderNotificationProvider } from "@/components/notifications/order-notification-provider";
import { DeliveryOrdersPage } from "@/pages/delivery/orders-page";
import { DeliveryDashboardPage } from "@/pages/delivery/dashboard-page";
import { DeliveryProductsPage } from "@/pages/delivery/products-page";
import { DeliveryOrderDetailsPage } from "@/pages/delivery/order-details-page";
import { OwnerAnnouncementsPage } from "@/pages/owner/announcements-page";
import { DeliverySettingsPage } from "@/pages/delivery/settings-page";
import { HomeProjectDashboardPage } from "@/pages/home-project/dashboard-page";
import { DeliveryWalletsPage } from "@/pages/wallets/delivery-wallets-page";

function SuperAdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoaded } = useAuthStore();
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isSuperAdmin()) {
    return <Navigate to="/owner/dashboard" replace />;
  }

  return <>{children}</>;
}

function OwnerProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoaded } = useAuthStore();
  const isOwner = useAuthStore((s) => s.isOwner);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isOwner()) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <OrderNotificationProvider>{children}</OrderNotificationProvider>;
}

function DeliveryProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoaded } = useAuthStore();
  const isDelivery = useAuthStore((s) => s.isDelivery);
  if (!isLoaded) return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isDelivery()) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function HomeProjectProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoaded } = useAuthStore();
  const isHomeProjectOwner = useAuthStore((s) => s.isHomeProjectOwner);
  if (!isLoaded) return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isHomeProjectOwner()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function GuestRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoaded } = useAuthStore();
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin);
  const isOwner = useAuthStore((s) => s.isOwner);
  const isDelivery = useAuthStore((s) => s.isDelivery);
  const isHomeProjectOwner = useAuthStore((s) => s.isHomeProjectOwner);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated) {
    if (isSuperAdmin()) return <Navigate to="/admin/dashboard" replace />;
    if (isOwner()) return <Navigate to="/owner/dashboard" replace />;
    if (isDelivery()) return <Navigate to="/delivery/orders" replace />;
    if (isHomeProjectOwner()) return <Navigate to="/home-project/dashboard" replace />;
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function RoleRedirect() {
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin);
  const isOwner = useAuthStore((s) => s.isOwner);
  const isDelivery = useAuthStore((s) => s.isDelivery);
  const isHomeProjectOwner = useAuthStore((s) => s.isHomeProjectOwner);

  if (isSuperAdmin()) return <Navigate to="/admin/dashboard" replace />;
  if (isOwner()) return <Navigate to="/owner/dashboard" replace />;
  if (isDelivery()) return <Navigate to="/delivery/orders" replace />;
  if (isHomeProjectOwner()) return <Navigate to="/home-project/dashboard" replace />;
  return <Navigate to="/login" replace />;
}

function LegacyRestaurantRedirect() {
  const { id } = useParams();
  return <Navigate to={`/admin/restaurants${id ? `/${id}` : ""}`} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        }
      />
      <Route path="/logout" element={<LogoutPage />} />
      <Route path="/delivery/orders" element={<DeliveryProtectedRoute><DeliveryOrdersPage /></DeliveryProtectedRoute>} />
      <Route path="/delivery/orders/:orderNumber" element={<DeliveryProtectedRoute><DeliveryOrderDetailsPage /></DeliveryProtectedRoute>} />
      <Route path="/delivery/dashboard" element={<DeliveryProtectedRoute><DeliveryDashboardPage /></DeliveryProtectedRoute>} />
      <Route path="/delivery/products" element={<DeliveryProtectedRoute><DeliveryProductsPage /></DeliveryProtectedRoute>} />
      <Route path="/delivery/announcements" element={<DeliveryProtectedRoute><OwnerAnnouncementsPage delivery /></DeliveryProtectedRoute>} />
      <Route path="/delivery/settings" element={<DeliveryProtectedRoute><DeliverySettingsPage /></DeliveryProtectedRoute>} />
      <Route path="/home-project/dashboard" element={<HomeProjectProtectedRoute><HomeProjectDashboardPage /></HomeProjectProtectedRoute>} />
      <Route path="/home-project/products" element={<HomeProjectProtectedRoute><OwnerProductsPage /></HomeProjectProtectedRoute>} />
      <Route path="/home-project/categories" element={<HomeProjectProtectedRoute><OwnerCategoriesPage /></HomeProjectProtectedRoute>} />
      <Route path="/home-project/settings" element={<HomeProjectProtectedRoute><OwnerSettingsPage /></HomeProjectProtectedRoute>} />
      <Route path="/home-project/profile" element={<HomeProjectProtectedRoute><ProfilePage /></HomeProjectProtectedRoute>} />

      {/* Super Admin Routes */}
      <Route path="/admin/dashboard" element={<SuperAdminProtectedRoute><DashboardPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/delivery-wallets" element={<SuperAdminProtectedRoute><DeliveryWalletsPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/restaurants" element={<SuperAdminProtectedRoute><RestaurantsPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/project-registrations" element={<SuperAdminProtectedRoute><ProjectRegistrationsPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/restaurants/:id" element={<SuperAdminProtectedRoute><RestaurantDetailPage /></SuperAdminProtectedRoute>} />
      <Route path="/restaurants" element={<SuperAdminProtectedRoute><LegacyRestaurantRedirect /></SuperAdminProtectedRoute>} />
      <Route path="/restaurants/:id" element={<SuperAdminProtectedRoute><LegacyRestaurantRedirect /></SuperAdminProtectedRoute>} />
      <Route path="/admin/plans" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/subscriptions" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/users" element={<SuperAdminProtectedRoute><UsersPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/analytics" element={<SuperAdminProtectedRoute><AnalyticsPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/analytics/late-night" element={<SuperAdminProtectedRoute><LateNightAnalyticsPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/support" element={<SuperAdminProtectedRoute><SupportPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/announcements" element={<SuperAdminProtectedRoute><AnnouncementsPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/settings" element={<SuperAdminProtectedRoute><SettingsPage /></SuperAdminProtectedRoute>} />
      <Route path="/admin/profile" element={<SuperAdminProtectedRoute><ProfilePage /></SuperAdminProtectedRoute>} />

      {/* Owner Routes */}
      <Route path="/owner/dashboard" element={<OwnerProtectedRoute><OwnerDashboardPage /></OwnerProtectedRoute>} />
      <Route path="/owner/categories" element={<OwnerProtectedRoute><OwnerCategoriesPage /></OwnerProtectedRoute>} />
      <Route path="/owner/products" element={<OwnerProtectedRoute><OwnerProductsPage /></OwnerProtectedRoute>} />
      <Route path="/owner/offers" element={<OwnerProtectedRoute><OwnerOffersPage /></OwnerProtectedRoute>} />
      <Route path="/owner/late-night-deals" element={<OwnerProtectedRoute><OwnerLateNightDealsPage /></OwnerProtectedRoute>} />
      <Route path="/owner/tables" element={<OwnerProtectedRoute><OwnerTablesPage /></OwnerProtectedRoute>} />
      <Route path="/owner/orders" element={<OwnerProtectedRoute><OwnerOrdersPage /></OwnerProtectedRoute>} />
      <Route path="/owner/online-ordering" element={<OwnerProtectedRoute><OwnerOnlineOrderingPage /></OwnerProtectedRoute>} />
      <Route path="/owner/settings" element={<OwnerProtectedRoute><OwnerSettingsPage /></OwnerProtectedRoute>} />
      <Route path="/owner/announcements" element={<OwnerProtectedRoute><OwnerAnnouncementsPage /></OwnerProtectedRoute>} />
      <Route path="/owner/support" element={<OwnerProtectedRoute><OwnerSupportPage /></OwnerProtectedRoute>} />

      <Route path="/" element={<RoleRedirect />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
