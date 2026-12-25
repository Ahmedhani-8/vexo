import { useState } from "react";
import { Loader2, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useDirection } from "@/providers/display-provider";
import { formatCurrency, getErrorMessage } from "@/lib/utils";
import type { DeliveryZone } from "@/types";
import {
  useOwnerDeliveryZones,
  useCreateOwnerDeliveryZone,
  useUpdateOwnerDeliveryZone,
  useDeleteOwnerDeliveryZone,
} from "@/hooks/use-queries";

interface DeliveryZonesSectionProps {
  slug: string;
}

export function DeliveryZonesSection({ slug }: DeliveryZonesSectionProps) {
  const { t } = useDirection();
  const { data: zones, isLoading } = useOwnerDeliveryZones(slug);
  const createZone = useCreateOwnerDeliveryZone(slug);
  const updateZone = useUpdateOwnerDeliveryZone(slug);
  const deleteZone = useDeleteOwnerDeliveryZone(slug);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DeliveryZone | null>(null);
  const [form, setForm] = useState({
    name: "",
    fee: "",
    minimum_order_amount: "",
    estimated_minutes: "",
    is_active: true,
  });
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", fee: "", minimum_order_amount: "", estimated_minutes: "", is_active: true });
    setOpen(true);
  };

  const openEdit = (z: DeliveryZone) => {
    setEditing(z);
    setForm({
      name: z.name,
      fee: String(z.fee),
      minimum_order_amount: String(z.minimum_order_amount),
      estimated_minutes: z.estimated_minutes != null ? String(z.estimated_minutes) : "",
      is_active: z.is_active,
    });
    setOpen(true);
  };

  const submit = async () => {
    const payload = {
      name: form.name.trim(),
      fee: form.fee,
      minimum_order_amount: form.minimum_order_amount,
      estimated_minutes: form.estimated_minutes === "" ? null : Number(form.estimated_minutes),
      is_active: form.is_active,
    };
    try {
      if (editing) {
        await updateZone.mutateAsync({ id: editing.id, payload });
        setFeedback({ type: "success", message: t("success_delivery_zone_updated") });
      } else {
        await createZone.mutateAsync(payload);
        setFeedback({ type: "success", message: t("success_delivery_zone_created") });
      }
      setOpen(false);
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, editing ? t("error_update_delivery_zone") : t("error_create_delivery_zone")),
      });
    }
  };

  const toggleActive = async (z: DeliveryZone, value: boolean) => {
    try {
      await updateZone.mutateAsync({ id: z.id, payload: { is_active: value } });
      setFeedback({ type: "success", message: t("success_delivery_zone_updated") });
    } catch (error) {
      setFeedback({ type: "error", message: getErrorMessage(error, t("error_update_delivery_zone")) });
    }
  };

  const handleDelete = (z: DeliveryZone) => {
    if (!window.confirm(t("delete_delivery_zone_desc").replace("{name}", z.name))) return;
    void (async () => {
      try {
        await deleteZone.mutateAsync(z.id);
        setFeedback({ type: "success", message: t("success_delivery_zone_deleted") });
      } catch (error) {
        setFeedback({ type: "error", message: getErrorMessage(error, t("error_delete_delivery_zone")) });
      }
    })();
  };

  const busy = createZone.isPending || updateZone.isPending || deleteZone.isPending;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>{t("delivery_zones_title")}</CardTitle>
          <CardDescription>{t("delivery_zones_subtitle")}</CardDescription>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          {t("button_add_delivery_zone")}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {feedback ? (
          <Alert variant={feedback.type === "success" ? "success" : "destructive"}>
            <AlertDescription>{feedback.message}</AlertDescription>
          </Alert>
        ) : null}

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : zones && zones.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table_name")}</TableHead>
                <TableHead>{t("table_fee")}</TableHead>
                <TableHead>{t("table_minimum_order")}</TableHead>
                <TableHead>{t("table_estimated_time")}</TableHead>
                <TableHead>{t("table_active")}</TableHead>
                <TableHead className="text-right">{t("table_actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {zones.map((z) => (
                <TableRow key={z.id}>
                  <TableCell className="font-medium">{z.name}</TableCell>
                  <TableCell>{formatCurrency(z.fee)}</TableCell>
                  <TableCell>{formatCurrency(z.minimum_order_amount)}</TableCell>
                  <TableCell>{z.estimated_minutes != null ? `${z.estimated_minutes} ${t("minutes_unit")}` : "—"}</TableCell>
                  <TableCell>
                    <Switch checked={z.is_active} onCheckedChange={(v) => { void toggleActive(z, v); }} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(z)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(z)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <MapPin className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="text-sm font-medium">{t("empty_delivery_zones_title")}</p>
            <p className="text-sm text-muted-foreground">{t("empty_delivery_zones_desc")}</p>
          </div>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t("dialog_edit_delivery_zone") : t("dialog_add_delivery_zone")}</DialogTitle>
            <DialogDescription>{t("dialog_delivery_zone_desc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("zone_name")} *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("placeholder_zone_name")}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>{t("zone_fee")} *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.fee}
                  onChange={(e) => setForm({ ...form, fee: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{t("zone_minimum_order")}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.minimum_order_amount}
                  onChange={(e) => setForm({ ...form, minimum_order_amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{t("zone_estimated_minutes")}</Label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  value={form.estimated_minutes}
                  onChange={(e) => setForm({ ...form, estimated_minutes: e.target.value })}
                />
              </div>
            </div>
            <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
              <input
                type="checkbox"
                className="h-4 w-4 rounded"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              <div>
                <p className="text-sm font-medium">{t("table_active")}</p>
                <p className="text-xs text-muted-foreground">{t("zone_active_desc")}</p>
              </div>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("button_cancel")}</Button>
            <Button onClick={() => { void submit(); }} disabled={busy || !form.name.trim()}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? t("button_save_changes") : t("button_add_delivery_zone")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
