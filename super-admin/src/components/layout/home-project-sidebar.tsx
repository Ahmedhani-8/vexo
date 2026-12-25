import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, FolderTree, Settings, UserCircle, LogOut, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { logout } from "@/api/auth";
import { VexoMark } from "@/components/ui/vexo-logo";

const items = [
  { label: "لوحة التحكم", href: "/home-project/dashboard", icon: LayoutDashboard },
  { label: "الأقسام", href: "/home-project/categories", icon: FolderTree },
  { label: "المنتجات", href: "/home-project/products", icon: Package },
  { label: "بيانات المشروع", href: "/home-project/settings", icon: Settings },
];

export function HomeProjectSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const handleLogout = async () => {
    try { await logout(); } finally {
      useAuthStore.getState().logout();
      navigate("/login", { replace: true });
    }
  };

  const content = (
    <div className="vexo-sidebar flex h-full flex-col border-r">
      <div className="flex items-center gap-2 px-4 py-5">
        <VexoMark size="sm" />
        <span className="text-lg font-bold tracking-tight">المشروع المنزلي</span>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-2">
        {items.map(({ label, href, icon: Icon }) => (
          <Link key={href} to={href} onClick={() => setMobileOpen(false)}
            className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
              location.pathname === href || location.pathname.startsWith(`${href}/`)
                ? "vexo-nav-active shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <Icon className="h-5 w-5" /><span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="border-t p-3">
        <Link to="/home-project/profile" className="mb-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted">
          <UserCircle className="h-5 w-5" /><span>الملف الشخصي</span>
        </Link>
        <div className="mb-3 px-3">
          <p className="truncate text-sm font-medium">{user?.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
        </div>
        <button onClick={() => void handleLogout()} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
          <LogOut className="h-5 w-5" /><span>تسجيل الخروج</span>
        </button>
      </div>
    </div>
  );

  return <>
    <button onClick={() => setMobileOpen(true)} className="fixed left-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-lg border bg-card lg:hidden"><Menu className="h-5 w-5" /></button>
    {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} /><div className="absolute right-0 top-0 h-full w-72"><button onClick={() => setMobileOpen(false)} className="absolute left-3 top-3 z-50"><X className="h-5 w-5" /></button>{content}</div></div>}
    <aside className="hidden h-screen w-64 lg:block">{content}</aside>
  </>;
}
