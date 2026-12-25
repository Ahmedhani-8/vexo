import { Languages, MoonStar, SunMedium } from "lucide-react";
import { useDirection } from "@/providers/display-provider";
import { useAuthStore } from "@/store/auth";

export function DeliveryTopNav({ title }: { title: string }) {
  const user = useAuthStore((s) => s.user);
  const { theme, locale, toggleTheme, setLocale, t } = useDirection();
  return <header className="vexo-topbar sticky top-0 z-30 flex h-14 items-center border-b px-4 sm:h-16 sm:px-6"><h1 className="truncate text-base font-semibold sm:text-lg">{title}</h1><div className="ms-auto flex items-center gap-2"><button type="button" aria-label={theme === "dark" ? t("theme_light") : t("theme_dark")} onClick={toggleTheme} className="cursor-pointer rounded-full border px-3 py-1.5 text-xs">{theme === "dark" ? <SunMedium className="inline h-4 w-4" /> : <MoonStar className="inline h-4 w-4" />} <span className="hidden sm:inline">{theme === "dark" ? t("theme_light") : t("theme_dark")}</span></button><button type="button" aria-label={t("locale_label")} onClick={() => setLocale(locale === "en" ? "ar" : "en")} className="cursor-pointer rounded-full border px-3 py-1.5 text-xs"><Languages className="inline h-4 w-4" /> {t("locale_label")}</button><span className="hidden text-sm font-semibold sm:inline">{user?.name}</span></div></header>;
}
