import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderTree,
  Package,
  Tags,
  Moon,
  TableProperties,
  ClipboardList,
  Settings,
  Globe,
  Megaphone,
  MessageSquare,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { logout } from "@/api/auth";
import { useDirection } from "@/providers/display-provider";
import { useOwnerAnnouncementUnreadCount, useOwnerOrderStatusCounts } from "@/hooks/use-queries";
import { VexoMark } from "@/components/ui/vexo-logo";
import { useWaiterCallNotifications } from "@/hooks/use-waiter-call-notifications";

export function OwnerSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const restaurant = useAuthStore((s) => s.restaurant);
  const { t, platformName } = useDirection();
  const { data: announcementUnreadData } = useOwnerAnnouncementUnreadCount();
  const unreadAnnouncementsCount = announcementUnreadData?.unread_count ?? 0;
  const { data: statusCounts } = useOwnerOrderStatusCounts(restaurant?.slug ?? "");
  const pendingOrdersCount = statusCounts?.pending ?? 0;
  const { count: waiterCallsCount } = useWaiterCallNotifications();
  const navItems = [
    { label: t("nav_dashboard"), href: "/owner/dashboard", icon: LayoutDashboard },
    { label: t("nav_categories"), href: "/owner/categories", icon: FolderTree },
    { label: t("nav_products"), href: "/owner/products", icon: Package },
    { label: t("nav_offers"), href: "/owner/offers", icon: Tags },
    { label: t("nav_late_night"), href: "/owner/late-night-deals", icon: Moon },
    { label: t("nav_tables"), href: "/owner/tables", icon: TableProperties },
    { label: t("nav_orders"), href: "/owner/orders", icon: ClipboardList, badge: pendingOrdersCount + waiterCallsCount },
    { label: t("nav_online_ordering"), href: "/owner/online-ordering", icon: Globe },
    { label: t("nav_announcements"), href: "/owner/announcements", icon: Megaphone, badge: unreadAnnouncementsCount },
    { label: t("nav_support"), href: "/owner/support", icon: MessageSquare },
    { label: t("nav_settings"), href: "/owner/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // ignore
    } finally {
      useAuthStore.getState().logout();
      navigate("/login", { replace: true });
    }
  };

  const sidebar = (
    <div className="vexo-sidebar flex h-full flex-col border-r">
      <div className="flex items-center justify-between px-4 py-5">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <VexoMark size="sm" />
            <span className="text-lg font-bold tracking-tight">{platformName}</span>
          </div>
        )}
        {collapsed && (
          <VexoMark size="sm" className="mx-auto" />
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "vexo-nav-active shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-2",
              )}
              title={collapsed ? item.label : undefined}
            >
              <div className="relative shrink-0">
                <item.icon className="h-5 w-5" />
                {collapsed && item.badge != null && item.badge > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-2 w-2 rounded-full bg-primary ring-2 ring-background animate-pulse" />
                )}
              </div>
              {!collapsed && (
                <>
                  <span className="flex-1">{item.label}</span>
                  {item.badge != null && item.badge > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground shadow-sm">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t">
        <div className="border-t p-3">
          {!collapsed && user && (
            <div className="mb-3 px-3">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-200 cursor-pointer",
              collapsed && "justify-center px-2",
            )}
            title={collapsed ? t("sign_out") : undefined}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span>{t("sign_out")}</span>}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-lg bg-card border shadow-sm lg:hidden cursor-pointer"
      >
        <Menu className="h-5 w-5" />
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 z-50 flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <aside className={cn("hidden lg:block h-screen transition-all duration-300", collapsed ? "w-[68px]" : "w-64")}>
        {sidebar}
      </aside>
    </>
  );
}
