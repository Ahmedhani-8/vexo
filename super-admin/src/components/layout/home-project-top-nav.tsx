import { Languages, MoonStar, SunMedium } from "lucide-react";
import { useDirection } from "@/providers/display-provider";

export function HomeProjectTopNav({ title }: { title: string }) {
  const { theme, locale, toggleTheme, setLocale } = useDirection();
  return <header className="vexo-topbar sticky top-0 z-30 flex h-14 items-center border-b px-4 sm:h-16 sm:px-6">
    <h1 className="text-base font-semibold sm:text-lg">{title}</h1>
    <div className="ms-auto flex items-center gap-2">
      <button onClick={toggleTheme} className="rounded-full border p-2"><>{theme === "dark" ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}</></button>
      <button onClick={() => setLocale(locale === "en" ? "ar" : "en")} className="rounded-full border p-2"><Languages className="h-4 w-4" /></button>
    </div>
  </header>;
}
