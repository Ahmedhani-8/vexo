import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Store,
  UserPlus,
  Users,
  BarChart3,
  MoonStar,
  Headphones,
  Megaphone,
  Settings,
  UserCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  WalletCards,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { logout } from "@/api/auth";
import { useDirection } from "@/providers/display-provider";
import { VexoMark } from "@/components/ui/vexo-logo";
import { useProjectRegistrationUnreadCount } from "@/hooks/use-queries";

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { t, platformName } = useDirection();
  const { data: unreadData } = useProjectRegistrationUnreadCount();
  const unreviewedCount = unreadData?.unreviewed_count ?? 0;

  const navItems = [
    { label: t("nav_dashboard"), href: "/admin/dashboard", icon: LayoutDashboard },
    { label: t("nav_restaurants"), href: "/admin/restaurants", icon: Store },
    { label: "محافظ الديليفري", href: "/admin/delivery-wallets", icon: WalletCards },
    { label: t("nav_project_registrations"), href: "/admin/project-registrations", icon: UserPlus, badge: unreviewedCount },
    { label: t("nav_users"), href: "/admin/users", icon: Users },
    { label: t("nav_analytics"), href: "/admin/analytics", icon: BarChart3 },
    { label: t("nav_late_night_analytics"), href: "/admin/analytics/late-night", icon: MoonStar },
    { label: t("nav_support"), href: "/admin/support", icon: Headphones },
    { label: t("nav_announcements"), href: "/admin/announcements", icon: Megaphone },
    { label: t("nav_settings"), href: "/admin/settings", icon: Settings },
  ];

  const bottomItems = [
    { label: t("nav_profile"), href: "/admin/profile", icon: UserCircle },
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
          const isActive = item.href === "/admin/analytics"
            ? location.pathname === item.href
            : location.pathname === item.href || location.pathname.startsWith(item.href + "/");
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
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background animate-pulse" />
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
        <nav className="space-y-1 px-3 py-2">
          {bottomItems.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "vexo-nav-active shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  collapsed && "justify-center px-2",
                )}
                title={collapsed ? item.label : undefined}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {!collapsed && (
                  <span className="flex-1">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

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
