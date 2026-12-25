import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { deliveryApi } from "@/api";
import type { DeliveryZone } from "@/types";
import axios from "axios";

type ZoneForm = { name: string; fee: string; minimum_order_amount: string; estimated_minutes: string };

const emptyZone: ZoneForm = { name: "", fee: "0", minimum_order_amount: "0", estimated_minutes: "" };

export function DeliverySettingsPage() {
  const [settings, setSettings] = useState({
    enable_takeaway: false, enable_delivery: false,
    payment_bank_palestine: "", payment_palpay: "", payment_jawwal_pay: "",
    payment_bank_palestine_enabled: false, payment_palpay_enabled: false, payment_jawwal_pay_enabled: false,
  });
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [form, setForm] = useState<ZoneForm>(emptyZone);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");

  const getErrorMessage = (reason: unknown, fallback: string) => {
    if (axios.isAxiosError(reason)) {
      const errors = reason.response?.data?.errors as Record<string, string[] | string> | undefined;
      const validationMessage = errors
        ? Object.values(errors).flatMap((messages) => Array.isArray(messages) ? messages : [messages])[0]
        : undefined;
      return validationMessage ?? reason.response?.data?.message ?? fallback;
    }

    return reason instanceof Error ? reason.message : fallback;
  };

  const load = async () => {
    setError("");
    try {
      const data = await deliveryApi.settings();
      setSettings((current) => ({ ...current, ...data }));
      setZones(data.zones);
    } catch (reason) {
      setError(getErrorMessage(reason, "تعذر تحميل إعدادات الطلبات."));
    }
  };

  const savePaymentMethods = async () => {
    setError("");
    const enabled = [
      settings.payment_bank_palestine_enabled,
      settings.payment_palpay_enabled,
      settings.payment_jawwal_pay_enabled,
    ];
    if (enabled.every((value) => !value)) {
      setError("فعّل رقم دفع واحدًا على الأقل.");
      return;
    }
    try {
      const data = await deliveryApi.updateSettings({
        payment_bank_palestine: settings.payment_bank_palestine || null,
        payment_palpay: settings.payment_palpay || null,
        payment_jawwal_pay: settings.payment_jawwal_pay || null,
        payment_bank_palestine_enabled: settings.payment_bank_palestine_enabled,
        payment_palpay_enabled: settings.payment_palpay_enabled,
        payment_jawwal_pay_enabled: settings.payment_jawwal_pay_enabled,
      });
      setSettings((current) => ({ ...current, ...data }));
    } catch (reason) {
      setError(getErrorMessage(reason, "تعذر حفظ أرقام الدفع."));
    }
  };

  useEffect(() => { void load(); }, []);

  const toggle = async (key: "enable_takeaway" | "enable_delivery", value: boolean) => {
    setError("");
    try {
      const data = await deliveryApi.updateSettings({ [key]: value });
      setSettings((current) => ({ ...current, ...data }));
    } catch (reason) {
      setError(getErrorMessage(reason, "تعذر حفظ الإعداد."));
    }
  };

  const saveZone = async () => {
    setError("");
    if (!form.name.trim()) {
      setError("اكتب اسم المنطقة.");
      return;
    }

    const fee = Number(form.fee);
    const minimumOrderAmount = Number(form.minimum_order_amount);
    const estimatedMinutes = form.estimated_minutes ? Number(form.estimated_minutes) : null;
    if (!Number.isFinite(fee) || fee < 0 || !Number.isFinite(minimumOrderAmount) || minimumOrderAmount < 0) {
      setError("تحقق من سعر التوصيل والحد الأدنى للطلب.");
      return;
    }
    if (estimatedMinutes !== null && (!Number.isInteger(estimatedMinutes) || estimatedMinutes < 1)) {
      setError("وقت التوصيل يجب أن يكون بالدقائق وبقيمة صحيحة أكبر من صفر.");
      return;
    }

    try {
      const payload = {
        name: form.name.trim(),
        fee,
        minimum_order_amount: minimumOrderAmount,
        estimated_minutes: estimatedMinutes,
        is_active: true,
      };
      if (editing === null) await deliveryApi.createZone(payload);
      else await deliveryApi.updateZone(editing, payload);
      setForm(emptyZone);
      setEditing(null);
      await load();
    } catch (reason) {
      setError(getErrorMessage(reason, "تعذر حفظ المكان."));
    }
  };

  const editZone = (zone: DeliveryZone) => {
    setEditing(zone.id);
    setForm({
      name: zone.name,
      fee: String(zone.fee),
      minimum_order_amount: String(zone.minimum_order_amount),
      estimated_minutes: zone.estimated_minutes == null ? "" : String(zone.estimated_minutes),
    });
  };

  const deleteZone = async (id: number) => {
    if (!window.confirm("حذف هذا المكان؟")) return;
    setError("");
    try {
      await deliveryApi.deleteZone(id);
      await load();
    } catch (reason) {
      setError(getErrorMessage(reason, "تعذر حذف المكان."));
    }
  };

  return (
    <AppLayout title="إعدادات الطلبات الإلكترونية">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">إعدادات الطلبات الإلكترونية</h1>
          <p className="text-sm text-muted-foreground">تحكم بطلبات جوع آخر الليل ومناطق التوصيل.</p>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Card>
          <CardHeader><CardTitle>قنوات الطلب</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <label className="flex items-center justify-between rounded-xl border p-4">
              <span><strong className="block">استلام من المكان</strong><small className="text-muted-foreground">السماح بطلبات الاستلام</small></span>
              <Switch checked={settings.enable_takeaway} onCheckedChange={(value) => { void toggle("enable_takeaway", value); }} />
            </label>
            <label className="flex items-center justify-between rounded-xl border p-4">
              <span><strong className="block">توصيل</strong><small className="text-muted-foreground">السماح بطلبات التوصيل</small></span>
              <Switch checked={settings.enable_delivery} onCheckedChange={(value) => { void toggle("enable_delivery", value); }} />
            </label>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>أرقام الدفع الإلكتروني</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {([
              ["payment_bank_palestine", "payment_bank_palestine_enabled", "بنك فلسطين"],
              ["payment_palpay", "payment_palpay_enabled", "بال بي"],
              ["payment_jawwal_pay", "payment_jawwal_pay_enabled", "جوال بي"],
            ] as const).map(([numberKey, enabledKey, label]) => (
              <div key={numberKey} className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
                <label className="space-y-1.5">
                  <span className="text-sm font-medium">{label}</span>
                  <Input value={settings[numberKey]} placeholder={`رقم ${label}`} onChange={(event) => setSettings({ ...settings, [numberKey]: event.target.value })} />
                </label>
                <label className="flex items-center gap-2 pb-2 text-sm">
                  <Switch checked={settings[enabledKey]} onCheckedChange={(value) => setSettings({ ...settings, [enabledKey]: value })} />
                  إظهار الرقم
                </label>
              </div>
            ))}
            <Button onClick={() => { void savePaymentMethods(); }}>حفظ أرقام الدفع</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>أماكن التوصيل</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <label className="space-y-1.5">
                <span className="text-sm font-medium">اسم المنطقة</span>
                <Input placeholder="اكتب اسم المنطقة" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium">سعر التوصيل</span>
                <Input type="number" min="0" step="0.01" placeholder="اكتب سعر التوصيل" value={form.fee} onChange={(event) => setForm({ ...form, fee: event.target.value })} />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium">الحد الأدنى للطلب</span>
                <Input type="number" min="0" step="0.01" placeholder="اكتب الحد الأدنى" value={form.minimum_order_amount} onChange={(event) => setForm({ ...form, minimum_order_amount: event.target.value })} />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium">وقت التوصيل بالدقائق</span>
                <Input type="number" min="1" placeholder="اكتب عدد الدقائق" value={form.estimated_minutes} onChange={(event) => setForm({ ...form, estimated_minutes: event.target.value })} />
              </label>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => { void saveZone(); }}>{editing === null ? "إضافة المكان" : "حفظ التعديل"}</Button>
              {editing !== null ? <Button variant="outline" onClick={() => { setEditing(null); setForm(emptyZone); }}>إلغاء</Button> : null}
            </div>
            <div className="divide-y rounded-xl border">
              {zones.map((zone) => <div key={zone.id} className="flex items-center justify-between gap-3 p-3">
                <div><strong>{zone.name}</strong><p className="text-xs text-muted-foreground">رسوم {zone.fee} · حد أدنى {zone.minimum_order_amount}</p></div>
                <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => editZone(zone)}>تعديل</Button><Button size="sm" variant="ghost" onClick={() => { void deleteZone(zone.id); }}>حذف</Button></div>
              </div>)}
              {zones.length === 0 ? <p className="p-4 text-sm text-muted-foreground">لا توجد أماكن مضافة.</p> : null}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
