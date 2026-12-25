import { useState } from "react";
import { useAuthStore } from "@/store/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bell, Languages, MoonStar, SunMedium } from "lucide-react";
import { useDirection } from "@/providers/display-provider";
import { VexoMark } from "@/components/ui/vexo-logo";
import { useSupportUnreadCount } from "@/hooks/use-queries";

export function TopNav({ title }: { title: string }) {
  const user = useAuthStore((s) => s.user);
  const { theme, locale, toggleTheme, setLocale, t, platformName } = useDirection();
  const { data: unreadData } = useSupportUnreadCount();
  const supportUnreadCount = unreadData?.unread_count ?? 0;
  const [imgError, setImgError] = useState(false);

  return (
    <header className="vexo-topbar sticky top-0 z-30 flex h-16 items-center gap-4 border-b px-6 backdrop-blur">
      <div className="lg:hidden w-10" />
      <div className="flex min-w-0 items-center gap-3">
        <VexoMark size="md" />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">{platformName}</p>
          <h1 className="truncate text-lg font-semibold tracking-tight">{title}</h1>
        </div>
      </div>
      <div className="ms-auto flex items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-1 py-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-muted"
            title={theme === "dark" ? t("theme_light") : t("theme_dark")}
          >
            {theme === "dark" ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
            <span className="hidden sm:inline">{theme === "dark" ? t("theme_light") : t("theme_dark")}</span>
          </button>
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "ar" : "en")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-muted"
            title={t("locale_label")}
          >
            <Languages className="h-4 w-4" />
            <span className="hidden sm:inline">{t("locale_label")}</span>
          </button>
        </div>
        <button className="relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-muted cursor-pointer">
          <Bell className="h-5 w-5 text-muted-foreground" />
          {supportUnreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
              {supportUnreadCount > 99 ? "99+" : supportUnreadCount}
            </span>
          )}
        </button>
        <Avatar className="h-9 w-9">
          {user?.avatar_url && !imgError ? (
            <AvatarImage
              src={user.avatar_url}
              alt={user.name}
              className="object-cover"
              onError={() => setImgError(true)}
            />
          ) : null}
          <AvatarFallback className="bg-primary text-primary-foreground text-sm font-medium">
            {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}