import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, ClipboardList, Package, Megaphone, Settings, LogOut, ChevronLeft, ChevronRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { logout } from "@/api/auth";
import { useDirection } from "@/providers/display-provider";
import { VexoMark } from "@/components/ui/vexo-logo";
import { deliveryApi } from "@/api";

export function DeliverySidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { platformName, t } = useDirection();
  const [unreadOrders, setUnreadOrders] = useState(0);

  useEffect(() => {
    let knownIds: Set<number> | null = null;
    let active = true;

    const loadUnreadOrders = async () => {
      try {
        const orders = (await deliveryApi.list({ per_page: 100 })).data;
        if (!active) return;
        const currentIds = new Set(orders.map((order) => order.id));
        if (knownIds === null) {
          knownIds = currentIds;
          return;
        }
        const newCount = orders.filter((order) => !knownIds?.has(order.id)).length;
        if (newCount > 0) {
          setUnreadOrders((count) => count + newCount);
        }
        knownIds = currentIds;
      } catch {
        // The orders page handles and displays API errors.
      }
    };

    void loadUnreadOrders();
    const timer = window.setInterval(() => { void loadUnreadOrders(); }, 3000);
    const clearUnread = () => setUnreadOrders(0);
    window.addEventListener("vexo:delivery-orders-opened", clearUnread);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("vexo:delivery-orders-opened", clearUnread);
    };
  }, []);
  const navItems = [
    { label: t("nav_dashboard"), href: "/delivery/dashboard", icon: LayoutDashboard },
    { label: "الطلبات / Orders", href: "/delivery/orders", icon: ClipboardList },
    { label: "منتجات جوع آخر الليل", href: "/delivery/products", icon: Package },
    { label: t("nav_announcements"), href: "/delivery/announcements", icon: Megaphone },
    { label: "إعدادات الطلبات", href: "/delivery/settings", icon: Settings },
  ];
  const handleLogout = async () => { try { await logout(); } finally { useAuthStore.getState().logout(); navigate("/login", { replace: true }); } };
  const content = <div className="vexo-sidebar flex h-full flex-col border-r">
    <div className="flex items-center justify-between px-4 py-5">
      {!collapsed && <div className="flex items-center gap-2"><VexoMark size="sm" /><span className="text-lg font-bold">{platformName}</span></div>}
      {collapsed && <VexoMark size="sm" className="mx-auto" />}
      <button onClick={() => setCollapsed(!collapsed)} className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted">{collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}</button>
    </div>
    <nav className="flex-1 space-y-1 px-3 py-2">{navItems.map((item) => <Link key={item.href} to={item.href} onClick={() => { setMobileOpen(false); if (item.href === "/delivery/orders") window.dispatchEvent(new Event("vexo:delivery-orders-opened")); }} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium", location.pathname.startsWith(item.href) ? "vexo-nav-active shadow-sm" : "text-muted-foreground hover:bg-muted", collapsed && "justify-center px-2")}><item.icon className="h-5 w-5 shrink-0" />{!collapsed && <span className="flex-1">{item.label}</span>}{item.href === "/delivery/orders" && unreadOrders > 0 ? <span className="min-w-5 rounded-full bg-orange-500 px-1.5 py-0.5 text-center text-xs font-bold text-white">{unreadOrders}</span> : null}</Link>)}</nav>
    <div className="border-t p-3">{!collapsed && user && <div className="mb-3 px-3"><p className="truncate text-sm font-medium">{user.name}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div>}<button onClick={handleLogout} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:text-destructive", collapsed && "justify-center")}><LogOut className="h-5 w-5" />{!collapsed && t("sign_out")}</button></div>
  </div>;
  return <><button onClick={() => setMobileOpen(true)} className="fixed left-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-lg border bg-card lg:hidden"><Menu className="h-5 w-5" /></button>{mobileOpen && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} /><div className="absolute left-0 top-0 h-full w-72"><button onClick={() => setMobileOpen(false)} className="absolute right-3 top-3 z-50"><X className="h-4 w-4" /></button>{content}</div></div>}<aside className={cn("hidden h-screen transition-all duration-300 lg:block", collapsed ? "w-[68px]" : "w-64")}>{content}</aside></>;
}
