import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, CheckCircle2, Sparkles, Building2, Phone, Mail, MapPin, FileText, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDirection } from "@/providers/display-provider";
import { publicProjectRegistrationApi } from "@/api";

const COUNTRY_CODES = [
  { code: "+970", label: "فلسطين (+970)", short: "PS" },
  { code: "+972", label: "القدس / الداخل (+972)", short: "IL" },
  { code: "+962", label: "الأردن (+962)", short: "JO" },
  { code: "+966", label: "السعودية (+966)", short: "SA" },
  { code: "+971", label: "الإمارات (+971)", short: "AE" },
  { code: "+20", label: "مصر (+20)", short: "EG" },
  { code: "+974", label: "قطر (+974)", short: "QA" },
  { code: "+965", label: "الكويت (+965)", short: "KW" },
  { code: "+968", label: "عمان (+968)", short: "OM" },
  { code: "+973", label: "البحرين (+973)", short: "BH" },
  { code: "+90", label: "تركيا (+90)", short: "TR" },
  { code: "+1", label: "USA / Canada (+1)", short: "US" },
  { code: "+44", label: "UK (+44)", short: "GB" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectRegistrationDialog({ open, onOpenChange }: Props) {
  const { t, isRTL: isRtl } = useDirection();
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{ reference_code: string } | null>(null);

  const schema = z.object({
    full_name: z.string().min(2, isRtl ? "الاسم الكامل مطلوب" : "Full name is required"),
    phone_country_code: z.string().min(1),
    phone: z.string().min(6, isRtl ? "رقم الجوال مطلوب" : "Mobile number is required"),
    whatsapp_country_code: z.string().min(1),
    whatsapp: z.string().min(6, isRtl ? "رقم الواتساب مطلوب" : "WhatsApp number is required"),
    business_name: z.string().min(2, isRtl ? "اسم المشروع مطلوب" : "Business name is required"),
    business_type: z.string().min(2, isRtl ? "نوع المشروع مطلوب" : "Business type is required"),
    city: z.string().min(2, isRtl ? "المدينة مطلوبة" : "City is required"),
    area: z.string().optional(),
    email: z
      .string()
      .optional()
      .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
        message: isRtl ? "البريد الإلكتروني غير صالح" : "Invalid email address",
      }),
    notes: z.string().optional(),
  });

  type FormData = z.infer<typeof schema>;

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: "",
      phone_country_code: "+970",
      phone: "",
      whatsapp_country_code: "+970",
      whatsapp: "",
      business_name: "",
      business_type: "",
      city: "",
      area: "",
      email: "",
      notes: "",
    },
  });

  // Keep WhatsApp in sync with phone when "sameAsMobile" is checked
  const watchedPhone = form.watch("phone");
  const watchedPhoneCode = form.watch("phone_country_code");

  useEffect(() => {
    if (sameAsMobile) {
      form.setValue("whatsapp", watchedPhone || "", { shouldValidate: !!watchedPhone });
      form.setValue("whatsapp_country_code", watchedPhoneCode || "+970");
    }
  }, [sameAsMobile, watchedPhone, watchedPhoneCode, form]);

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset form when dialog closes
      setTimeout(() => {
        setSuccessData(null);
        setServerError(null);
        form.reset();
        setSameAsMobile(true);
      }, 300);
    }
    onOpenChange(newOpen);
  };

  const onSubmit = async (values: FormData) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const res = await publicProjectRegistrationApi.submit({
        full_name: values.full_name,
        phone_country_code: values.phone_country_code,
        phone: values.phone,
        whatsapp_country_code: sameAsMobile ? values.phone_country_code : values.whatsapp_country_code,
        whatsapp: sameAsMobile ? values.phone : values.whatsapp,
        business_name: values.business_name,
        business_type: values.business_type,
        city: values.city,
        area: values.area?.trim() || undefined,
        email: values.email?.trim() || undefined,
        notes: values.notes?.trim() || undefined,
      });

      setSuccessData({ reference_code: res.data.reference_code });
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { data?: { message?: string; errors?: Record<string, string[]> } };
      };
      if (axiosErr.response?.data?.errors) {
        const firstErr = Object.values(axiosErr.response.data.errors)[0]?.[0];
        setServerError(firstErr || axiosErr.response.data.message || (isRtl ? "حدث خطأ أثناء إرسال الطلب" : "Failed to submit request"));
      } else {
        setServerError(axiosErr.response?.data?.message || (isRtl ? "فشل الاتصال بالخادم، يرجى المحاولة لاحقاً" : "Connection failed, please try again"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 rounded-3xl border border-white/10 shadow-2xl backdrop-blur-xl">
        {successData ? (
          <div className="py-6 text-center space-y-5 animate-in fade-in zoom-in-95 duration-300">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-lg ring-8 ring-primary/10">
              <CheckCircle2 className="h-9 w-9 text-primary" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                {t("join_request_success_title")}
              </h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                {t("join_request_success_desc").replace("{code}", successData.reference_code)}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-2xl border bg-muted/40 px-5 py-3 font-mono text-base font-bold text-primary shadow-sm">
              <span>{successData.reference_code}</span>
            </div>

            <div className="pt-4">
              <Button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="min-w-36 rounded-xl font-bold"
              >
                {isRtl ? "إغلاق" : "Close"}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader className="space-y-2 pb-2 text-start">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <Sparkles className="h-4 w-4" />
                </span>
                <DialogTitle className="text-2xl font-black tracking-tight">
                  {t("register_project_title")}
                </DialogTitle>
              </div>
              <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
                {t("register_project_desc")}
              </DialogDescription>
            </DialogHeader>

            {serverError && (
              <Alert variant="destructive" className="my-2 rounded-2xl">
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 mt-2">
              {/* 2-Column Grid Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                {/* Column 1 - Field 1: الاسم الكامل */}
                <div className="space-y-1.5">
                  <Label htmlFor="full_name" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary" />
                    <span>{t("join_request_full_name")}</span>
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="full_name"
                    placeholder={isRtl ? "مثال: أحمد محمد" : "e.g. John Doe"}
                    disabled={submitting}
                    className="h-11 rounded-xl"
                    {...form.register("full_name")}
                  />
                  {form.formState.errors.full_name && (
                    <p className="text-xs text-destructive">{form.formState.errors.full_name.message}</p>
                  )}
                </div>

                {/* Column 2 - Field 2: اسم المشروع */}
                <div className="space-y-1.5">
                  <Label htmlFor="business_name" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-primary" />
                    <span>{t("join_request_business_name")}</span>
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="business_name"
                    placeholder={isRtl ? "مثال: كافيه ومطعم برستيج" : "e.g. Prestige Cafe & Restaurant"}
                    disabled={submitting}
                    className="h-11 rounded-xl"
                    {...form.register("business_name")}
                  />
                  {form.formState.errors.business_name && (
                    <p className="text-xs text-destructive">{form.formState.errors.business_name.message}</p>
                  )}
                </div>

                {/* Column 1 - Field 3: رقم الجوال */}
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-primary" />
                    <span>{t("join_request_mobile")}</span>
                    <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex gap-2">
                    <select
                      className="h-11 rounded-xl border border-input bg-background px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      disabled={submitting}
                      {...form.register("phone_country_code")}
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                    <Input
                      id="phone"
                      type="tel"
                      dir="ltr"
                      placeholder="59xxxxxxx"
                      disabled={submitting}
                      className="h-11 flex-1 rounded-xl text-start"
                      {...form.register("phone")}
                    />
                  </div>
                  {form.formState.errors.phone && (
                    <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
                  )}
                </div>

                {/* Column 2 - Field 4: رقم الواتساب */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="whatsapp" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-emerald-500" />
                      <span>{t("join_request_whatsapp")}</span>
                      <span className="text-destructive">*</span>
                    </Label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-muted-foreground hover:text-foreground">
                      <input
                        type="checkbox"
                        checked={sameAsMobile}
                        onChange={(e) => setSameAsMobile(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-input"
                      />
                      <span>{t("join_request_same_whatsapp")}</span>
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <select
                      className="h-11 rounded-xl border border-input bg-background px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      disabled={submitting || sameAsMobile}
                      {...form.register("whatsapp_country_code")}
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                    <Input
                      id="whatsapp"
                      type="tel"
                      dir="ltr"
                      placeholder="59xxxxxxx"
                      disabled={submitting || sameAsMobile}
                      className="h-11 flex-1 rounded-xl text-start"
                      {...form.register("whatsapp")}
                    />
                  </div>
                  {form.formState.errors.whatsapp && (
                    <p className="text-xs text-destructive">{form.formState.errors.whatsapp.message}</p>
                  )}
                </div>

                {/* Column 1 - Field 5: نوع المشروع (حقل نص عادي) */}
                <div className="space-y-1.5">
                  <Label htmlFor="business_type" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-primary" />
                    <span>{t("join_request_business_type")}</span>
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="business_type"
                    placeholder={isRtl ? "مطعم، مقهى، حلويات، فود ترك، بيكري..." : "Restaurant, Cafe, Bakery, Food Truck..."}
                    disabled={submitting}
                    className="h-11 rounded-xl"
                    {...form.register("business_type")}
                  />
                  {form.formState.errors.business_type && (
                    <p className="text-xs text-destructive">{form.formState.errors.business_type.message}</p>
                  )}
                </div>

                {/* Column 2 - Field 6: المدينة (حقل نص عادي) */}
                <div className="space-y-1.5">
                  <Label htmlFor="city" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    <span>{t("join_request_city")}</span>
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="city"
                    placeholder={isRtl ? "مثال: رام الله، الرياض، عمان..." : "e.g. Ramallah, Riyadh, Amman..."}
                    disabled={submitting}
                    className="h-11 rounded-xl"
                    {...form.register("city")}
                  />
                  {form.formState.errors.city && (
                    <p className="text-xs text-destructive">{form.formState.errors.city.message}</p>
                  )}
                </div>

                {/* Column 1 - Field 7: المنطقة / العنوان (حقل نص عادي اختياري) */}
                <div className="space-y-1.5">
                  <Label htmlFor="area" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{t("join_request_area")}</span>
                  </Label>
                  <Input
                    id="area"
                    placeholder={isRtl ? "مثال: شارع الإرسال، مقابل البرج" : "e.g. Al-Irsal St., Near the Tower"}
                    disabled={submitting}
                    className="h-11 rounded-xl"
                    {...form.register("area")}
                  />
                </div>

                {/* Column 2 - Field 8: البريد الإلكتروني (اختياري) */}
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{t("join_request_email")}</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="contact@project.com"
                    disabled={submitting}
                    className="h-11 rounded-xl"
                    {...form.register("email")}
                  />
                  {form.formState.errors.email && (
                    <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
                  )}
                </div>
              </div>

              {/* Full Width - Field 9: ملاحظات إضافية (اختياري) */}
              <div className="space-y-1.5">
                <Label htmlFor="notes" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{t("join_request_notes")}</span>
                </Label>
                <Textarea
                  id="notes"
                  rows={3}
                  placeholder={isRtl ? "أي تفاصيل أو استفسارات إضافية تود مشاركتها معنا..." : "Any additional details or questions you'd like to share..."}
                  disabled={submitting}
                  className="rounded-xl resize-none"
                  {...form.register("notes")}
                />
              </div>

              {/* Full Width: زر إرسال الطلب */}
              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 text-base font-bold rounded-xl shadow-lg transition-all"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>{t("join_request_submitting")}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-5 w-5" />
                      <span>{t("join_request_submit")}</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
