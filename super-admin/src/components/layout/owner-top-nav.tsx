import { useState } from "react";
import { useAuthStore } from "@/store/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bell, Languages, MoonStar, SunMedium } from "lucide-react";
import { useDirection } from "@/providers/display-provider";
import { useOwnerSupportUnreadCount, useOwnerOrderStatusCounts } from "@/hooks/use-queries";

export function OwnerTopNav({ title }: { title: string }) {
  const user = useAuthStore((s) => s.user);
  const restaurant = useAuthStore((s) => s.restaurant);
  const { data: statusCounts } = useOwnerOrderStatusCounts(restaurant?.slug ?? "");
  const pendingOrderCount = statusCounts?.pending ?? 0;
  const { data: unreadData } = useOwnerSupportUnreadCount(restaurant?.slug ?? "");
  const supportUnreadCount = unreadData?.unread_count ?? 0;
  const { theme, locale, toggleTheme, setLocale, t } = useDirection();
  const [imgError, setImgError] = useState(false);

  const logoUrl = restaurant?.logo_url;
  const restaurantInitial = restaurant?.name?.charAt(0)?.toUpperCase() ?? user?.name?.charAt(0)?.toUpperCase() ?? "U";
  const showLogo = logoUrl && !imgError;

  return (
    <header className="vexo-topbar sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-4 backdrop-blur sm:h-16 sm:gap-4 sm:px-6">
      <div className="lg:hidden w-10" />
      <div className="flex items-center gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">{title}</h1>
        </div>
      </div>
      <div className="flex items-center gap-2 ms-auto">
        <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-1 py-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-muted cursor-pointer"
            title={theme === "dark" ? t('theme_light') : t('theme_dark')}
          >
            {theme === "dark" ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
            <span className="hidden sm:inline">{theme === "dark" ? t('theme_light') : t('theme_dark')}</span>
          </button>
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "ar" : "en")}
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-muted cursor-pointer"
            title={t('locale_label')}
          >
            <Languages className="h-4 w-4" />
            <span className="hidden sm:inline">{t('locale_label')}</span>
          </button>
        </div>
        <button className="relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-muted cursor-pointer">
          <Bell className="h-5 w-5 text-muted-foreground" />
          {(pendingOrderCount + supportUnreadCount) > 0 && (
            <span className="absolute -top-0.5 end-[-2px] flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {(pendingOrderCount + supportUnreadCount) > 99 ? "99+" : (pendingOrderCount + supportUnreadCount)}
            </span>
          )}
        </button>
        <Avatar className="h-9 w-9">
          {showLogo && (
            <AvatarImage
              src={logoUrl}
              alt={restaurant?.name ?? "Restaurant"}
              className="object-cover"
              onError={() => setImgError(true)}
            />
          )}
          <AvatarFallback className="bg-primary text-primary-foreground text-sm font-medium">
            {restaurantInitial}
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}