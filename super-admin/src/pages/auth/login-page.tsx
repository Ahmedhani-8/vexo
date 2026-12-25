import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, HeartHandshake, Loader2, Languages, MoonStar, SunMedium } from "lucide-react";
import { fetchPublicHomeProjectProducts, fetchPublicLateNightDeals, fetchPublicRestaurants, login, type PublicHomeProjectProduct, type PublicLateNightDeal, type PublicRestaurant } from "@/api/auth";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDirection } from "@/providers/display-provider";
import { VexoLogo } from "@/components/ui/vexo-logo";
import { ProjectRegistrationDialog } from "@/components/auth/project-registration-dialog";
import config from "@/lib/config";

export function LoginPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const setRestaurant = useAuthStore((s) => s.setRestaurant);
  const setPermissions = useAuthStore((s) => s.setPermissions);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);
  const [lateNightDeals, setLateNightDeals] = useState<PublicLateNightDeal[]>([]);
  const [homeProjectProducts, setHomeProjectProducts] = useState<PublicHomeProjectProduct[]>([]);
  const [publicRestaurants, setPublicRestaurants] = useState<PublicRestaurant[]>([]);
  const { theme, locale, toggleTheme, setLocale, t } = useDirection();

  useEffect(() => {
    void fetchPublicLateNightDeals().then(setLateNightDeals).catch(() => setLateNightDeals([]));
    void fetchPublicHomeProjectProducts().then(setHomeProjectProducts).catch(() => setHomeProjectProducts([]));
    void fetchPublicRestaurants().then(setPublicRestaurants).catch(() => setPublicRestaurants([]));
  }, []);

  const loginSchema = z.object({
    email: z.string().email(t("error_invalid_email")),
    password: z.string().min(1, t("error_password_required")),
    remember: z.boolean().optional(),
  });

  type LoginForm = z.infer<typeof loginSchema>;

  function getLoginError(err: unknown): string {
    if (!err) return t("error_login_failed");
    const axiosErr = err as {
      code?: string;
      response?: { status?: number; data?: { message?: string } };
    };
    if (axiosErr.code === "ERR_NETWORK") {
      return t("error_network");
    }
    if (axiosErr.code === "ECONNABORTED") {
      return t("error_timeout");
    }
    if (axiosErr.response?.status === 422) {
      return axiosErr.response.data?.message || t("error_invalid_credentials");
    }
    if (axiosErr.response && axiosErr.response.status !== undefined && axiosErr.response.status >= 500) {
      return t("error_server");
    }
    return axiosErr.response?.data?.message || t("error_login_failed");
  }

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false },
  });

  const onSubmit = async (data: LoginForm) => {
    setError("");
    setLoading(true);
    try {
      const res = await login(data);
      const user = res.data.user;
      const roles = user.roles ?? [];
      const isSuperAdmin = roles.some((r) => r === "super-admin" || r === "super_admin");
      const isDelivery = roles.includes("delivery");

      setUser(user);
      setRestaurant(res.data.restaurant ?? null);
      setPermissions(res.data.permissions ?? []);

      if (isSuperAdmin) {
        navigate("/admin/dashboard", { replace: true });
      } else if (isDelivery) {
        navigate("/delivery/orders", { replace: true });
      } else {
        navigate("/owner/dashboard", { replace: true });
      }
    } catch (err: unknown) {
      setError(getLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between rounded-2xl border bg-card px-4 py-3 shadow-sm">
          <div className="flex items-center gap-3">
            <VexoLogo size="md" showAdmin={false} />
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={toggleTheme} className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold transition hover:bg-muted">
              {theme === "dark" ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
              {theme === "dark" ? t("theme_light") : t("theme_dark")}
            </button>
            <button type="button" onClick={() => setLocale(locale === "en" ? "ar" : "en")} className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold transition hover:bg-muted">
              <Languages className="h-4 w-4" />
              {t("locale_label")}
            </button>
          </div>
        </div>

        <div className="relative">
          <section className="overflow-hidden rounded-3xl border bg-card shadow-sm">
            <div className="aspect-video bg-cover bg-center lg:aspect-auto lg:min-h-[440px]" style={{ backgroundImage: "linear-gradient(90deg, rgba(20,8,14,.24), rgba(20,8,14,.05)), url('/restaurant-hero.png')" }} />
            <div className="border-t bg-card/75 px-6 py-5 text-center backdrop-blur-sm sm:px-8">
              <p className="text-sm font-semibold tracking-[0.3em] text-primary">PRESTIGE</p>
              <h1 className="mt-2 text-3xl font-black">{t("late_night_title")}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{t("late_night_description")}</p>
            </div>
            <div dir="rtl" className="border-t bg-card/80 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold">{t("late_night_title")}</h2>
                <a
                  href={`${config.customerAppUrl}/late-night`}
                  className="text-sm font-semibold text-primary transition hover:underline"
                >
                  {t("view_all")}
                </a>
              </div>
              <div className="mt-4 flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-color:var(--primary)_transparent]">
                {lateNightDeals.map((deal) => (
                  <a
                    key={`${deal.restaurant_slug}-${deal.id}`}
                    href={`${config.customerAppUrl}/late-night`}
                    className="flex min-w-[285px] snap-start items-center gap-3 rounded-2xl border bg-background/70 p-3 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md sm:min-w-[330px]"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-muted">
                      {deal.image_url ? <img src={deal.image_url} alt={deal.product_name ?? ""} className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-bold">{deal.product_name}</p>
                      <p className="truncate text-xs text-muted-foreground">{deal.product_description}</p>
                      <p className="mt-1 truncate text-xs font-semibold text-primary">{deal.restaurant_name}</p>
                      <p className="mt-1 text-sm font-bold text-primary">{deal.discounted_price} ₪</p>
                    </div>
                  </a>
                ))}
                {lateNightDeals.length === 0 ? <p className="text-sm text-muted-foreground">{t("late_night_empty")}</p> : null}
              </div>
            </div>
            <div dir="rtl" className="border-t bg-card/80 p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-bold">من البيت</h2>
                </div>
                <a
                  href={`${config.customerAppUrl}/home-project`}
                  className="text-sm font-semibold text-primary transition hover:underline"
                >
                  عرض الكل
                </a>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">منتجات منزلية مميزة، محضّرة بحب وتصل لعندك.</p>
              <div className="mt-4 flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-color:var(--primary)_transparent]">
                {homeProjectProducts.map((product) => (
                  <a
                    key={product.id}
                    href={`${config.customerAppUrl}/home-project`}
                    className="flex min-w-[285px] snap-start items-center gap-3 rounded-2xl border bg-background/70 p-3 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md sm:min-w-[330px]"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-muted">
                      {product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-bold">{product.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{product.description}</p>
                      <p className="mt-1 truncate text-xs font-semibold text-primary">{product.restaurant?.name ?? "مشروع منزلي"}</p>
                      <p className="mt-1 text-sm font-bold text-primary">{product.price} ₪</p>
                    </div>
                  </a>
                ))}
                {homeProjectProducts.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد منتجات منزلية متاحة حاليًا.</p> : null}
              </div>
            </div>
            <div dir="rtl" className="border-t bg-card/80 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold">المطاعم المتاحة للطلب الإلكتروني</h2>
                <span className="text-sm text-muted-foreground">استلام أو توصيل</span>
              </div>
              <div className="mt-4 flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-color:var(--primary)_transparent]">
                {publicRestaurants.map((restaurant) => (
                  <a
                    key={restaurant.id}
                    href={`${config.customerAppUrl}/r/${restaurant.slug}`}
                    className="flex min-w-[150px] snap-start flex-col items-center gap-2 rounded-2xl border bg-background/70 p-3 text-center transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
                  >
                    <div className="h-20 w-20 overflow-hidden rounded-full border bg-muted">
                      {restaurant.logo_url ? <img src={restaurant.logo_url} alt={restaurant.name} className="h-full w-full object-cover" /> : null}
                    </div>
                    <p className="max-w-[130px] truncate font-bold">{restaurant.name}</p>
                  </a>
                ))}
                {publicRestaurants.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد مطاعم مفعّلة للطلب الإلكتروني حاليًا.</p> : null}
              </div>
            </div>
          </section>

          <div className="relative z-10 mt-6 rounded-3xl border border-white/15 bg-card/55 p-6 shadow-xl backdrop-blur-md lg:absolute lg:left-8 lg:top-8 lg:mt-0 lg:w-[330px]">
          <div className="mb-5 text-center">
            <h1 className="text-2xl font-bold tracking-tight">{t("login_welcome")}</h1>
          </div>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("label_email")}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t("placeholder_email")}
                autoComplete="email"
                disabled={loading}
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t("label_password")}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("placeholder_password")}
                  autoComplete="current-password"
                  disabled={loading}
                  className="pr-10"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  id="remember"
                  type="checkbox"
                  className="h-4 w-4 rounded border-input"
                  {...form.register("remember")}
                />
                <Label htmlFor="remember" className="text-sm font-normal cursor-pointer">
                  {t("remember_me")}
                </Label>
              </div>

              <button
                type="button"
                onClick={() => setShowRegisterDialog(true)}
                className="text-xs font-semibold text-primary hover:underline transition cursor-pointer"
              >
                {t("register_project_link")}
              </button>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("login_button")}
            </Button>
          </form>
          </div>
        </div>
      </div>

      <ProjectRegistrationDialog
        open={showRegisterDialog}
        onOpenChange={setShowRegisterDialog}
      />
    </div>
  );
}
