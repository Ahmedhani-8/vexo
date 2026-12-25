import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  Save,
  Upload,
  Store,
  X,
} from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useOwnerRestaurant,
  useUpdateOwnerRestaurant,
  useUpdateOwnerSettings as useUpdateSettings,
} from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
import { useDirection } from "@/providers/display-provider";
import { getErrorMessage } from "@/lib/utils";
import type { WorkingHours, WorkingHoursDay, DayOfWeek } from "@/types";

const restaurantSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().max(2000).optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email("Invalid email").optional().or(z.literal("")).nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  country: z.string().optional().nullable(),
  timezone: z.string().min(1, "Timezone is required"),
  default_locale: z.string().min(1, "Language is required"),
});

const optionalMinutes = z.preprocess(
  (v) => (v === "" || v == null ? null : Number(v)),
  z.number().min(0).nullable(),
);

const orderSettingsSchema = z.object({
  tax_rate: z.coerce.number().min(0).max(100),
  service_charge_rate: z.coerce.number().min(0).max(100),
  minimum_order_amount: z.coerce.number().min(0),
  preparation_time_minutes: z.coerce.number().min(1).max(240),
  customer_notes_enabled: z.boolean(),
  accept_orders: z.boolean(),
  accept_payments: z.boolean(),
  enable_takeaway: z.boolean(),
  enable_delivery: z.boolean(),
  minimum_delivery_order: z.coerce.number().min(0),
  estimated_delivery_time: optionalMinutes,
  delivery_notes_enabled: z.boolean(),
  delivery_payment_cash_enabled: z.boolean(),
  delivery_payment_online_enabled: z.boolean(),
  enable_surprise_me: z.boolean(),
  payment_bank_palestine: z.string().nullable(),
  payment_palpay: z.string().nullable(),
  payment_jawwal_pay: z.string().nullable(),
  payment_bank_palestine_enabled: z.boolean(),
  payment_palpay_enabled: z.boolean(),
  payment_jawwal_pay_enabled: z.boolean(),
});

type RestaurantForm = z.infer<typeof restaurantSchema>;
type OrderSettingsForm = z.infer<typeof orderSettingsSchema>;

const locales = [
  { value: "en", label: "English" },
  { value: "ar", label: "Arabic" },
];
const timezones = [
  "UTC",
  "Asia/Gaza",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Africa/Cairo",
];
const DAYS_ORDER: DayOfWeek[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DEFAULT_DAY: WorkingHoursDay = { enabled: false, open: "09:00", close: "22:00" };

function LogoUpload({
  currentUrl,
  onFileSelect,
  onRemove,
}: {
  currentUrl: string | null;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
}) {
  const { t } = useDirection();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setPreview(URL.createObjectURL(f));
      onFileSelect(f);
    }
  };

  const clear = () => {
    setPreview(null);
    onRemove();
    if (inputRef.current) inputRef.current.value = "";
  };

  const imgSrc = preview ?? currentUrl;

  return (
    <div className="flex items-center gap-4">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border-2 border-dashed bg-muted text-muted-foreground overflow-hidden">
        {imgSrc ? (
          <img src={imgSrc} alt="Logo" className="h-full w-full object-cover" />
        ) : (
          <Store className="h-8 w-8" />
        )}
      </div>
      <div className="space-y-1">
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            {imgSrc ? t("settings_change_logo") : t("settings_upload_logo")}
          </Button>
          {preview && (
            <Button type="button" variant="ghost" size="sm" onClick={clear}>
              <X className="h-4 w-4" />
              {t("settings_remove")}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{t("settings_image_help")}</p>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleChange} />
    </div>
  );
}

function WorkingHoursEditor({
  value,
  onChange,
}: {
  value: WorkingHours | null;
  onChange: (v: WorkingHours) => void;
}) {
  const { t } = useDirection();
  const hours = value ?? {};

  const updateDay = (day: DayOfWeek, patch: Partial<WorkingHoursDay>) => {
    const current = hours[day] ?? DEFAULT_DAY;
    onChange({ ...hours, [day]: { ...current, ...patch } });
  };

  return (
    <div className="space-y-3">
      {DAYS_ORDER.map((day) => {
        const h = hours[day] ?? DEFAULT_DAY;
        return (
          <div key={day} className="flex items-center gap-3">
            <div className="w-24 shrink-0">
              <Label className="text-sm font-normal">{t(`day_${day}` as Parameters<typeof t>[0])}</Label>
            </div>
            <input
              type="checkbox"
              checked={h.enabled}
              onChange={(e) => updateDay(day, { enabled: e.target.checked })}
              className="h-4 w-4 rounded"
            />
            <div className={`flex items-center gap-2 ${!h.enabled ? "opacity-40 pointer-events-none" : ""}`}>
              <Input
                type="time"
                value={h.open}
                onChange={(e) => updateDay(day, { open: e.target.value })}
                className="w-32"
              />
              <span className="text-muted-foreground text-sm">{t("settings_to")}</span>
              <Input
                type="time"
                value={h.close}
                onChange={(e) => updateDay(day, { close: e.target.value })}
                className="w-32"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ProfileTab({
  restData,
  updateRestaurant,
}: {
  restData: NonNullable<ReturnType<typeof useOwnerRestaurant>["data"]>;
  updateRestaurant: ReturnType<typeof useUpdateOwnerRestaurant>;
}) {
  const { t } = useDirection();
  const [selectedLogo, setSelectedLogo] = useState<File | null>(null);
  const [logoRemoved, setLogoRemoved] = useState(false);

  const form = useForm<RestaurantForm>({
    resolver: zodResolver(restaurantSchema) as Resolver<RestaurantForm>,
    defaultValues: {
      name: "", description: "", phone: "", email: "", address: "",
      city: "", country: "", timezone: "Asia/Gaza", default_locale: "en",
    },
  });

  useEffect(() => {
    form.reset({
      name: restData.name,
      description: restData.description ?? "",
      phone: restData.phone ?? "",
      email: restData.email ?? "",
      address: restData.address ?? "",
      city: restData.city ?? "",
      country: restData.country ?? "",
      timezone: restData.timezone,
      default_locale: restData.default_locale,
    });
  }, [restData, form]);

  const onSubmit = async (data: RestaurantForm) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v != null && v !== "") fd.append(k, String(v));
    });
    if (selectedLogo) {
      fd.append("logo", selectedLogo);
    } else if (logoRemoved) {
      fd.append("logo_path", "");
    }
    await updateRestaurant.mutateAsync({ id: restData.id, data: fd });
    setSelectedLogo(null);
    setLogoRemoved(false);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>{t("settings_restaurant_profile")}</CardTitle>
          <CardDescription>{t("settings_restaurant_profile_desc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <LogoUpload currentUrl={restData.logo_url} onFileSelect={(f) => { setSelectedLogo(f); setLogoRemoved(false); }} onRemove={() => { setSelectedLogo(null); setLogoRemoved(true); }} />

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("settings_restaurant_name")} *</Label>
              <Input {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t("settings_slug")}</Label>
              <Input value={restData.slug} disabled className="bg-muted" />
              <p className="text-xs text-muted-foreground">{t("settings_cannot_change")}</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("settings_description")}</Label>
            <Textarea {...form.register("description")} placeholder={t("settings_description_placeholder")} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("settings_phone")}</Label>
              <Input {...form.register("phone")} placeholder="+1 (555) 123-4567" />
            </div>
            <div className="space-y-2">
              <Label>{t("settings_email")}</Label>
              <Input type="email" {...form.register("email")} placeholder="info@restaurant.com" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("settings_address")}</Label>
            <Textarea {...form.register("address")} rows={2} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("settings_city")}</Label>
              <Input {...form.register("city")} />
            </div>
            <div className="space-y-2">
              <Label>{t("settings_country")}</Label>
              <Input {...form.register("country")} />
            </div>
          </div>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("settings_language")}</Label>
              <Select {...form.register("default_locale")}>
                {locales.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("settings_timezone")}</Label>
              <Select {...form.register("timezone")}>
                {timezones.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={updateRestaurant.isPending}>
              {updateRestaurant.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <Save className="h-4 w-4" />
              {t("settings_save_profile")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

export function OrderSettingsTab({
  restData,
  updateSettings,
}: {
  restData: NonNullable<ReturnType<typeof useOwnerRestaurant>["data"]>;
  updateSettings: ReturnType<typeof useUpdateSettings>;
}) {
  const { t } = useDirection();
  const settings = restData.settings;

  const form = useForm<OrderSettingsForm>({
    resolver: zodResolver(orderSettingsSchema) as Resolver<OrderSettingsForm>,
    defaultValues: {
      tax_rate: 0, service_charge_rate: 0, minimum_order_amount: 0,
      preparation_time_minutes: 15, customer_notes_enabled: true,
      accept_orders: true, accept_payments: true, enable_takeaway: false, enable_delivery: false,
      minimum_delivery_order: 0, estimated_delivery_time: null,
      delivery_notes_enabled: true, delivery_payment_cash_enabled: true, delivery_payment_online_enabled: true, enable_surprise_me: false,
      payment_bank_palestine: "", payment_palpay: "", payment_jawwal_pay: "",
      payment_bank_palestine_enabled: false, payment_palpay_enabled: false, payment_jawwal_pay_enabled: false,
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        tax_rate: parseFloat(settings.tax_rate),
        service_charge_rate: parseFloat(settings.service_charge_rate),
        minimum_order_amount: settings.minimum_order_amount,
        preparation_time_minutes: settings.preparation_time_minutes,
        customer_notes_enabled: settings.customer_notes_enabled,
        accept_orders: settings.accept_orders,
        accept_payments: settings.accept_payments,
        enable_takeaway: settings.enable_takeaway ?? false,
        enable_delivery: settings.enable_delivery ?? false,
        minimum_delivery_order: settings.minimum_delivery_order ?? 0,
        estimated_delivery_time: settings.estimated_delivery_time ?? null,
        delivery_notes_enabled: settings.delivery_notes_enabled ?? true,
        delivery_payment_cash_enabled: settings.delivery_payment_cash_enabled ?? true,
        delivery_payment_online_enabled: settings.delivery_payment_online_enabled ?? true,
        enable_surprise_me: settings.enable_surprise_me ?? false,
        payment_bank_palestine: settings.payment_bank_palestine ?? "",
        payment_palpay: settings.payment_palpay ?? "",
        payment_jawwal_pay: settings.payment_jawwal_pay ?? "",
        payment_bank_palestine_enabled: settings.payment_bank_palestine_enabled ?? false,
        payment_palpay_enabled: settings.payment_palpay_enabled ?? false,
        payment_jawwal_pay_enabled: settings.payment_jawwal_pay_enabled ?? false,
      });
    }
  }, [settings, form]);

  const onSubmit = async (data: OrderSettingsForm) => {
    await updateSettings.mutateAsync({
      ...data,
      payment_bank_palestine_enabled: Boolean(data.payment_bank_palestine?.trim()),
      payment_palpay_enabled: Boolean(data.payment_palpay?.trim()),
      payment_jawwal_pay_enabled: Boolean(data.payment_jawwal_pay?.trim()),
    } as Record<string, unknown>);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>{t("settings_order_settings")}</CardTitle>
          <CardDescription>{t("settings_order_settings_desc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-base font-semibold">{t("settings_toggles")}</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("accept_orders")} />
                <div>
                  <p className="text-sm font-medium">{t("settings_accept_orders")}</p>
                  <p className="text-xs text-muted-foreground">{t("settings_accept_orders_desc")}</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("accept_payments")} />
                <div>
                  <p className="text-sm font-medium">{t("settings_accept_payments")}</p>
                  <p className="text-xs text-muted-foreground">{t("settings_accept_payments_desc")}</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("customer_notes_enabled")} />
                <div>
                  <p className="text-sm font-medium">{t("settings_customer_notes")}</p>
                  <p className="text-xs text-muted-foreground">{t("settings_customer_notes_desc")}</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("enable_takeaway")} />
                <div>
                  <p className="text-sm font-medium">{t("settings_enable_pickup")}</p>
                  <p className="text-xs text-muted-foreground">{t("settings_enable_pickup_desc")}</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("enable_delivery")} />
                <div>
                  <p className="text-sm font-medium">{t("settings_enable_delivery")}</p>
                  <p className="text-xs text-muted-foreground">{t("settings_enable_delivery_desc")}</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("enable_surprise_me")} />
                <div>
                  <p className="text-sm font-medium">Surprise Me without using AI / فاجئني</p>
                  <p className="text-xs text-muted-foreground">Suggest available offers without using AI / بدون استخدام الذكاء الاصطناعي</p>
                </div>
              </label>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-base font-semibold">أرقام الدفع الإلكتروني</Label>
            <p className="text-sm text-muted-foreground">أدخل أي أرقام متوفرة، وستظهر الأرقام المدخلة للزبون في صفحة دفع طلبات الطاولة.</p>
            {([
              ["payment_bank_palestine", "بنك فلسطين"],
              ["payment_palpay", "بال بي"],
              ["payment_jawwal_pay", "جوال بي"],
            ] as const).map(([numberKey, label]) => (
              <div key={numberKey} className="space-y-2">
                <div className="space-y-2">
                  <Label>{label}</Label>
                  <Input {...form.register(numberKey)} placeholder={`رقم ${label}`} />
                </div>
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-base font-semibold">{t("settings_pricing_timing")}</Label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("settings_tax_rate")}</Label>
                <Input type="number" step="0.01" {...form.register("tax_rate")} />
              </div>
              <div className="space-y-2">
                <Label>{t("settings_service_charge")}</Label>
                <Input type="number" step="0.01" {...form.register("service_charge_rate")} />
              </div>
              <div className="space-y-2">
                <Label>{t("settings_min_order")}</Label>
                <Input type="number" step="0.01" {...form.register("minimum_order_amount")} />
              </div>
              <div className="space-y-2">
                <Label>{t("settings_prep_time")}</Label>
                <Input type="number" step="1" min="1" max="240" {...form.register("preparation_time_minutes")} />
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-base font-semibold">{t("settings_delivery")}</Label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("settings_min_delivery")}</Label>
                <Input type="number" step="0.01" min="0" {...form.register("minimum_delivery_order")} />
              </div>
              <div className="space-y-2">
                <Label>{t("settings_estimated_delivery")}</Label>
                <Input type="number" step="1" min="0" {...form.register("estimated_delivery_time")} />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("delivery_notes_enabled")} />
                <div>
                  <p className="text-sm font-medium">{t("settings_delivery_notes")}</p>
                    <p className="text-xs text-muted-foreground">{t("settings_delivery_notes_desc")}</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("delivery_payment_cash_enabled")} />
                <div>
                  <p className="text-sm font-medium">{t("settings_cash_delivery")}</p>
                  <p className="text-xs text-muted-foreground">{t("settings_cash_delivery_desc")}</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("delivery_payment_online_enabled")} />
                <div>
                  <p className="text-sm font-medium">{t("settings_online_payment")}</p>
                  <p className="text-xs text-muted-foreground">{t("settings_online_payment_desc")}</p>
                </div>
              </label>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={updateSettings.isPending}>
              {updateSettings.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <Save className="h-4 w-4" />
              {t("settings_save_orders")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

export function WorkingHoursTab({
  restData,
  updateSettings,
}: {
  restData: NonNullable<ReturnType<typeof useOwnerRestaurant>["data"]>;
  updateSettings: ReturnType<typeof useUpdateSettings>;
}) {
  const { t } = useDirection();
  const settings = restData.settings;
  const [hours, setHours] = useState<WorkingHours>(settings?.working_hours ?? {});

  const onSubmit = async () => {
    await updateSettings.mutateAsync({ working_hours: hours } as Record<string, unknown>);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings_working_hours")}</CardTitle>
        <CardDescription>{t("settings_working_hours_desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <WorkingHoursEditor value={hours} onChange={setHours} />
        <div className="pt-2">
          <Button type="button" onClick={onSubmit} disabled={updateSettings.isPending}>
            {updateSettings.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <Save className="h-4 w-4" />
            {t("settings_save_hours")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function OwnerSettingsPage() {
  const { t } = useDirection();
  const restaurant = useAuthStore((s) => s.restaurant);
  const setAuthRestaurant = useAuthStore((s) => s.setRestaurant);
  const { data: restData, isLoading: restLoading } = useOwnerRestaurant(restaurant?.slug ?? "");
  const updateRestaurant = useUpdateOwnerRestaurant(restaurant?.slug ?? "");
  const updateSettings = useUpdateSettings(restaurant?.slug ?? "");

  useEffect(() => {
    if (restData) {
      const current = useAuthStore.getState().restaurant;
      if (current) {
        setAuthRestaurant({ ...current, ...restData });
      }
    }
  }, [restData, setAuthRestaurant]);

  if (restLoading) {
    return (
      <AppLayout title={t('settings_title')}>
        <div className="space-y-6 max-w-2xl">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </AppLayout>
    );
  }

  if (!restData) {
    return (
      <AppLayout title={t('settings_title')}>
        <Card className="max-w-2xl">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Store className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">{t("settings_no_restaurant")}</p>
            <p className="text-sm text-muted-foreground">{t("settings_contact_support")}</p>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={t('settings_title')}>
      <div className="space-y-6 max-w-2xl">
        {(updateRestaurant.isError || updateSettings.isError) && (
          <Alert variant="destructive">
            <AlertDescription>
              {getErrorMessage(updateRestaurant.error ?? updateSettings.error, t('error_save_settings'))}
            </AlertDescription>
          </Alert>
        )}
        {(updateRestaurant.isSuccess || updateSettings.isSuccess) && (
          <Alert variant="success">
            <AlertDescription>{t('success_settings_saved')}.</AlertDescription>
          </Alert>
        )}

        <ProfileTab key={restData.id} restData={restData} updateRestaurant={updateRestaurant} />
        <OrderSettingsTab key={`orders-${restData.id}`} restData={restData} updateSettings={updateSettings} />
      </div>
    </AppLayout>
  );
}
