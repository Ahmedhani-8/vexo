import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  Save,
  Upload,
  Store,
  Palette,
  ShoppingBag,
  Clock,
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useRestaurant, useUpdateRestaurant, useUpdateSettings } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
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
  currency: z.string().length(3, "Must be 3 characters"),
  timezone: z.string().min(1, "Timezone is required"),
  default_locale: z.string().min(1, "Language is required"),
});

const brandingSchema = z.object({
  primary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color"),
});

const orderSettingsSchema = z.object({
  tax_rate: z.coerce.number().min(0).max(100),
  service_charge_rate: z.coerce.number().min(0).max(100),
  minimum_order_amount: z.coerce.number().min(0),
  preparation_time_minutes: z.coerce.number().min(1).max(240),
  customer_notes_enabled: z.boolean(),
  accept_orders: z.boolean(),
  accept_payments: z.boolean(),
});

type RestaurantForm = z.infer<typeof restaurantSchema>;
type BrandingForm = z.infer<typeof brandingSchema>;
type OrderSettingsForm = z.infer<typeof orderSettingsSchema>;

const currencies = ["USD", "EUR", "GBP", "SAR", "AED", "EGP"];
const locales = [
  { value: "en", label: "English" },
  { value: "ar", label: "Arabic" },
];
const timezones = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Africa/Cairo",
];
const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};
const DAYS_ORDER: DayOfWeek[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DEFAULT_DAY: WorkingHoursDay = { enabled: false, open: "09:00", close: "22:00" };

function LogoUpload({
  currentPath,
  onFileSelect,
}: {
  currentPath: string | null;
  onFileSelect: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const file = preview ? null : currentPath;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setPreview(URL.createObjectURL(f));
      onFileSelect(f);
    }
  };

  const clear = () => {
    setPreview(null);
    onFileSelect(null as unknown as File);
    if (inputRef.current) inputRef.current.value = "";
  };

  const imgSrc = preview ?? (file ? `/storage/${file}` : null);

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
            {imgSrc ? "Change Logo" : "Upload Logo"}
          </Button>
          {preview && (
            <Button type="button" variant="ghost" size="sm" onClick={clear}>
              <X className="h-4 w-4" />
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">PNG, JPG up to 2MB</p>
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
              <Label className="text-sm font-normal">{DAY_LABELS[day]}</Label>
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
              <span className="text-muted-foreground text-sm">to</span>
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
  restData: NonNullable<ReturnType<typeof useRestaurant>["data"]>;
  updateRestaurant: ReturnType<typeof useUpdateRestaurant>;
}) {
  const [selectedLogo, setSelectedLogo] = useState<File | null>(null);

  const form = useForm<RestaurantForm>({
    resolver: zodResolver(restaurantSchema) as Resolver<RestaurantForm>,
    defaultValues: {
      name: "", description: "", phone: "", email: "", address: "",
      city: "", country: "", currency: "USD", timezone: "UTC", default_locale: "en",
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
      currency: restData.currency,
      timezone: restData.timezone,
      default_locale: restData.default_locale,
    });
  }, [restData, form]);

  const onSubmit = async (data: RestaurantForm) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v != null && v !== "") fd.append(k, String(v));
    });
    if (selectedLogo) fd.append("logo", selectedLogo);
    await updateRestaurant.mutateAsync(fd);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Restaurant Profile</CardTitle>
          <CardDescription>Your restaurant's public information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <LogoUpload currentPath={restData.logo_path} onFileSelect={(f) => setSelectedLogo(f)} />

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Restaurant Name *</Label>
              <Input {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Slug</Label>
              <Input value={restData.slug} disabled className="bg-muted" />
              <p className="text-xs text-muted-foreground">Cannot be changed</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea {...form.register("description")} placeholder="A short description of your restaurant..." />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input {...form.register("phone")} placeholder="+1 (555) 123-4567" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" {...form.register("email")} placeholder="info@restaurant.com" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Address</Label>
            <Textarea {...form.register("address")} rows={2} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>City</Label>
              <Input {...form.register("city")} />
            </div>
            <div className="space-y-2">
              <Label>Country</Label>
              <Input {...form.register("country")} />
            </div>
          </div>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Currency</Label>
              <Select {...form.register("currency")}>
                {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Language</Label>
              <Select {...form.register("default_locale")}>
                {locales.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Timezone</Label>
              <Select {...form.register("timezone")}>
                {timezones.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={updateRestaurant.isPending}>
              {updateRestaurant.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

function BrandingTab({
  restData,
  updateSettings,
}: {
  restData: NonNullable<ReturnType<typeof useRestaurant>["data"]>;
  updateSettings: ReturnType<typeof useUpdateSettings>;
}) {
  const settings = restData.settings;
  const [previewColor, setPreviewColor] = useState(settings?.primary_color ?? "#0d9488");

  const form = useForm<BrandingForm>({
    resolver: zodResolver(brandingSchema) as Resolver<BrandingForm>,
    defaultValues: { primary_color: settings?.primary_color ?? "#0d9488" },
  });

  const onSubmit = async (data: BrandingForm) => {
    await updateSettings.mutateAsync(data as Record<string, unknown>);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Branding</CardTitle>
          <CardDescription>Customize how your restaurant appears to customers.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Primary Color</Label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={previewColor}
                onChange={(e) => {
                  setPreviewColor(e.target.value);
                  form.setValue("primary_color", e.target.value);
                }}
                className="h-10 w-14 cursor-pointer rounded border"
              />
              <Input
                {...form.register("primary_color")}
                className="w-32 font-mono"
                maxLength={7}
                onChange={(e) => {
                  form.register("primary_color").onChange(e);
                  setPreviewColor(e.target.value);
                }}
              />
              <div
                className="h-10 w-10 rounded-lg border"
                style={{ backgroundColor: previewColor }}
              />
            </div>
            {form.formState.errors.primary_color && (
              <p className="text-xs text-destructive">{form.formState.errors.primary_color.message}</p>
            )}
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Logo</Label>
            <p className="text-sm text-muted-foreground">
              Logo can be uploaded in the Profile tab.
            </p>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={updateSettings.isPending}>
              {updateSettings.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <Save className="h-4 w-4" />
              Save Branding
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

function OrderSettingsTab({
  restData,
  updateSettings,
}: {
  restData: NonNullable<ReturnType<typeof useRestaurant>["data"]>;
  updateSettings: ReturnType<typeof useUpdateSettings>;
}) {
  const settings = restData.settings;

  const form = useForm<OrderSettingsForm>({
    resolver: zodResolver(orderSettingsSchema) as Resolver<OrderSettingsForm>,
    defaultValues: {
      tax_rate: 0, service_charge_rate: 0, minimum_order_amount: 0,
      preparation_time_minutes: 15, customer_notes_enabled: true,
      accept_orders: true, accept_payments: true,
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
      });
    }
  }, [settings, form]);

  const onSubmit = async (data: OrderSettingsForm) => {
    await updateSettings.mutateAsync(data as Record<string, unknown>);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Order Settings</CardTitle>
          <CardDescription>Configure how orders work for your restaurant.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-base font-semibold">Toggles</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("accept_orders")} />
                <div>
                  <p className="text-sm font-medium">Accept Orders</p>
                  <p className="text-xs text-muted-foreground">Allow customers to place orders</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("accept_payments")} />
                <div>
                  <p className="text-sm font-medium">Accept Payments</p>
                  <p className="text-xs text-muted-foreground">Process online payments</p>
                </div>
              </label>
              <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                <input type="checkbox" className="h-4 w-4 rounded" {...form.register("customer_notes_enabled")} />
                <div>
                  <p className="text-sm font-medium">Customer Notes</p>
                  <p className="text-xs text-muted-foreground">Allow order notes from customers</p>
                </div>
              </label>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-base font-semibold">Pricing & Timing</Label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Tax Rate (%)</Label>
                <Input type="number" step="0.01" {...form.register("tax_rate")} />
              </div>
              <div className="space-y-2">
                <Label>Service Charge (%)</Label>
                <Input type="number" step="0.01" {...form.register("service_charge_rate")} />
              </div>
              <div className="space-y-2">
                <Label>Minimum Order Amount</Label>
                <Input type="number" step="0.01" {...form.register("minimum_order_amount")} />
              </div>
              <div className="space-y-2">
                <Label>Preparation Time (min)</Label>
                <Input type="number" step="1" min="1" max="240" {...form.register("preparation_time_minutes")} />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={updateSettings.isPending}>
              {updateSettings.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <Save className="h-4 w-4" />
              Save Order Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

function WorkingHoursTab({
  restData,
  updateSettings,
}: {
  restData: NonNullable<ReturnType<typeof useRestaurant>["data"]>;
  updateSettings: ReturnType<typeof useUpdateSettings>;
}) {
  const settings = restData.settings;
  const [hours, setHours] = useState<WorkingHours>(settings?.working_hours ?? {});

  const onSubmit = async () => {
    await updateSettings.mutateAsync({ working_hours: hours } as Record<string, unknown>);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Working Hours</CardTitle>
        <CardDescription>Set your restaurant's opening hours for each day.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <WorkingHoursEditor value={hours} onChange={setHours} />
        <div className="pt-2">
          <Button type="button" onClick={onSubmit} disabled={updateSettings.isPending}>
            {updateSettings.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <Save className="h-4 w-4" />
            Save Working Hours
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function SettingsPage() {
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";
  const [activeTab, setActiveTab] = useState("profile");

  const { data: restData, isLoading: restLoading } = useRestaurant(slug);
  const updateRestaurant = useUpdateRestaurant(slug);
  const updateSettings = useUpdateSettings(slug);

  if (restLoading) {
    return (
      <AppLayout title="Settings">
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
      <AppLayout title="Settings">
        <Card className="max-w-2xl">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Store className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">No restaurant found</p>
            <p className="text-sm text-muted-foreground">Please contact support.</p>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Settings">
      <div className="space-y-6 max-w-2xl">
        {(updateRestaurant.isError || updateSettings.isError) && (
          <Alert variant="destructive">
            <AlertDescription>
              {getErrorMessage(updateRestaurant.error ?? updateSettings.error, "Failed to save settings.")}
            </AlertDescription>
          </Alert>
        )}
        {(updateRestaurant.isSuccess || updateSettings.isSuccess) && (
          <Alert variant="success">
            <AlertDescription>Settings saved successfully.</AlertDescription>
          </Alert>
        )}

        <Tabs>
          <TabsList>
            <TabsTrigger isActive={activeTab === "profile"} onClick={() => setActiveTab("profile")}>
              <Store className="h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger isActive={activeTab === "branding"} onClick={() => setActiveTab("branding")}>
              <Palette className="h-4 w-4" />
              Branding
            </TabsTrigger>
            <TabsTrigger isActive={activeTab === "orders"} onClick={() => setActiveTab("orders")}>
              <ShoppingBag className="h-4 w-4" />
              Orders
            </TabsTrigger>
            <TabsTrigger isActive={activeTab === "hours"} onClick={() => setActiveTab("hours")}>
              <Clock className="h-4 w-4" />
              Hours
            </TabsTrigger>
          </TabsList>

          <TabsContent hidden={activeTab !== "profile"}>
            <ProfileTab key={restData.id} restData={restData} updateRestaurant={updateRestaurant} />
          </TabsContent>
          <TabsContent hidden={activeTab !== "branding"}>
            <BrandingTab key={restData.id} restData={restData} updateSettings={updateSettings} />
          </TabsContent>
          <TabsContent hidden={activeTab !== "orders"}>
            <OrderSettingsTab key={restData.id} restData={restData} updateSettings={updateSettings} />
          </TabsContent>
          <TabsContent hidden={activeTab !== "hours"}>
            <WorkingHoursTab key={restData.id} restData={restData} updateSettings={updateSettings} />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
