import { useState, useEffect, useCallback } from "react";
import { AlertCircle, CheckCircle, Ban, Plus, Loader2 } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useSubscriptions,
  useCreateSubscription,
  useActivateSubscription,
  useCancelSubscription,
  useRestaurants,
  usePlans,
} from "@/hooks/use-queries";
import { formatDate, formatCurrency, statusColor } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import type { Plan } from "@/types";

function calculateEndDate(startDate: string, billingPeriod: string, _plans: Plan[], _planId: string): string {
  if (!startDate) return "";
  const date = new Date(startDate + "T00:00:00");
  if (isNaN(date.getTime())) return "";
  if (billingPeriod === "yearly") {
    date.setFullYear(date.getFullYear() + 1);
  } else {
    date.setMonth(date.getMonth() + 1);
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isValidDate(dateStr: string): boolean {
  if (!dateStr) return false;
  const date = new Date(dateStr + "T00:00:00");
  if (isNaN(date.getTime())) return false;
  const parts = dateStr.split("-");
  return (
    date.getFullYear() === Number(parts[0]) &&
    date.getMonth() + 1 === Number(parts[1]) &&
    date.getDate() === Number(parts[2])
  );
}

function todayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function SubscriptionsPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [confirmAction, setConfirmAction] = useState<{ id: number; type: "activate" | "cancel" } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const { t, timezone } = useDirection();

  const [formRestaurantId, setFormRestaurantId] = useState("");
  const [formPlanId, setFormPlanId] = useState("");
  const [formBillingPeriod, setFormBillingPeriod] = useState("monthly");
  const [formStatus, setFormStatus] = useState("active");
  const [formStartsAt, setFormStartsAt] = useState("");
  const [formEndsAt, setFormEndsAt] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [amountManuallyEdited, setAmountManuallyEdited] = useState(false);

  const params: Record<string, string | number> = { page };
  if (statusFilter) params.status = statusFilter;

  const { data, isLoading, isError, error, refetch } = useSubscriptions(params);
  const createMutation = useCreateSubscription();
  const activateMutation = useActivateSubscription();
  const cancelMutation = useCancelSubscription();
  const { data: restaurants } = useRestaurants({ per_page: 100 });
  const { data: plans } = usePlans();

  const allPlans: Plan[] = plans ?? [];

  const selectedPlan = allPlans.find((p) => String(p.id) === formPlanId) ?? null;

  const getPlanPrice = useCallback(
    (plan: Plan | null, billing: string): number => {
      if (!plan) return 0;
      return billing === "yearly" ? plan.price_yearly : plan.price_monthly;
    },
    [],
  );

  useEffect(() => {
    if (!selectedPlan || amountManuallyEdited) return;
    const price = getPlanPrice(selectedPlan, formBillingPeriod);
    setFormAmount(price > 0 ? String(price) : "");
  }, [selectedPlan, formBillingPeriod, amountManuallyEdited, getPlanPrice]);

  useEffect(() => {
    const end = calculateEndDate(formStartsAt, formBillingPeriod, allPlans, formPlanId);
    setFormEndsAt(end);
  }, [formStartsAt, formBillingPeriod, formPlanId, allPlans]);

  useEffect(() => {
    setAmountManuallyEdited(false);
  }, [formPlanId, formBillingPeriod]);

  const handleConfirm = async () => {
    if (!confirmAction) return;
    if (confirmAction.type === "activate") {
      await activateMutation.mutateAsync(confirmAction.id);
    } else {
      await cancelMutation.mutateAsync(confirmAction.id);
    }
    setConfirmAction(null);
  };

  const resetForm = () => {
    setFormRestaurantId("");
    setFormPlanId("");
    setFormBillingPeriod("monthly");
    setFormStatus("active");
    setFormStartsAt("");
    setFormEndsAt("");
    setFormAmount("");
    setFormNotes("");
    setFormErrors({});
    setAmountManuallyEdited(false);
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formRestaurantId) errors.restaurant = t("error_restaurant_required");
    if (!formPlanId) errors.plan = t("error_plan_required");
    if (!formStartsAt) {
      errors.starts_at = t("error_start_date_required");
    } else if (!isValidDate(formStartsAt)) {
      errors.starts_at = t("error_start_date_required");
    }
    if (!formAmount || Number(formAmount) <= 0) errors.amount = t("error_amount_required");
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreate = async () => {
    if (!validate()) return;
    setFormErrors({});
    try {
      await createMutation.mutateAsync({
        restaurant_id: Number(formRestaurantId),
        plan_id: Number(formPlanId),
        status: formStatus,
        billing_period: formBillingPeriod,
        starts_at: formStartsAt,
        ends_at: formEndsAt || undefined,
        amount: Number(formAmount),
        notes: formNotes || undefined,
      });
      setCreateOpen(false);
      resetForm();
    } catch {
      setFormErrors({ submit: t("error_create_subscription") });
    }
  };

  const getDaysRemaining = (endsAt: string | null): string => {
    if (!endsAt) return "\u2014";
    const end = new Date(endsAt);
    const now = new Date();
    const diffMs = end.getTime() - now.getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (days < 0) return t("status_expired");
    if (days === 0) return t("today");
    return `${days}d`;
  };

  const restaurantList = restaurants?.data ?? [];

  return (
    <AppLayout title="Subscriptions">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t("subscriptions_title")}</h2>
            <p className="text-sm text-muted-foreground">{t("subscriptions_subtitle")}</p>
          </div>
          <Button onClick={() => { resetForm(); setCreateOpen(true); }}>
            <Plus className="h-4 w-4" />
            {t("dialog_create_subscription")}
          </Button>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ?? t("error_load_subscriptions")}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t("retry")}</Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="flex items-center gap-3">
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">{t("filter_all_status")}</option>
            <option value="active">{t("status_active")}</option>
            <option value="trialing">{t("status_trial")}</option>
            <option value="past_due">{t("status_past_due")}</option>
            <option value="expired">{t("status_expired")}</option>
            <option value="cancelled">{t("status_cancelled")}</option>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("table_head_restaurant")}</TableHead>
                  <TableHead>{t("table_head_plan")}</TableHead>
                  <TableHead>{t("table_head_status")}</TableHead>
                  <TableHead>{t("table_head_billing")}</TableHead>
                  <TableHead>{t("table_head_amount")}</TableHead>
                  <TableHead>{t("table_head_start_date")}</TableHead>
                  <TableHead>{t("table_head_end_date")}</TableHead>
                  <TableHead>{t("table_head_remaining")}</TableHead>
                  <TableHead className="w-[120px]">{t("table_head_actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 9 }).map((_, j) => <TableCell key={j}><Skeleton className="h-5 w-20" /></TableCell>)}
                      </TableRow>
                    ))
                  : (data?.data ?? []).map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell className="text-sm font-medium">{sub.restaurant?.name ?? `Restaurant #${sub.restaurant_id}`}</TableCell>
                        <TableCell className="text-sm">{sub.plan?.name ?? `Plan #${sub.plan_id}`}</TableCell>
                        <TableCell><Badge className={statusColor(sub.status)}>{sub.status}</Badge></TableCell>
                        <TableCell className="text-sm capitalize">{sub.billing_period}</TableCell>
                        <TableCell className="text-sm">{formatCurrency(sub.amount)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(sub.starts_at, "en", timezone)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{sub.ends_at ? formatDate(sub.ends_at, "en", timezone) : "\u2014"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{getDaysRemaining(sub.ends_at)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {sub.status !== "active" && (
                              <Button variant="outline" size="sm" onClick={() => setConfirmAction({ id: sub.id, type: "activate" })}>
                                <CheckCircle className="h-3 w-3" />
                              </Button>
                            )}
                            {sub.status === "active" && (
                              <Button variant="outline" size="sm" className="text-destructive" onClick={() => setConfirmAction({ id: sub.id, type: "cancel" })}>
                                <Ban className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                {!isLoading && (data?.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      {t("empty_no_subscriptions")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {data?.meta && data.meta.last_page > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {t("showing")} {data.meta.from} {t("of")} {data.meta.to} {t("of")} {data.meta.total}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t("previous")}</Button>
              <Button variant="outline" size="sm" disabled={page >= data.meta.last_page} onClick={() => setPage((p) => p + 1)}>{t("next")}</Button>
            </div>
          </div>
        )}

        <Dialog open={createOpen} onOpenChange={(open) => { if (!open) setCreateOpen(false); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{t("dialog_create_subscription")}</DialogTitle>
              <DialogDescription>{t("dialog_create_subscription_desc")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {formErrors.submit && (
                <p className="text-sm text-destructive">{formErrors.submit}</p>
              )}
              <div className="space-y-2">
                <Label>{t("table_head_restaurant")} *</Label>
                <Select value={formRestaurantId} onChange={(e) => { setFormRestaurantId(e.target.value); setFormErrors((prev) => { const n = { ...prev }; delete n.restaurant; return n; }); }}>
                  <option value="">{t("placeholder_select_restaurant")}</option>
                  {restaurantList.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </Select>
                {formErrors.restaurant && <p className="text-xs text-destructive">{formErrors.restaurant}</p>}
              </div>
              <div className="space-y-2">
                <Label>{t("table_head_plan")} *</Label>
                <Select value={formPlanId} onChange={(e) => { setFormPlanId(e.target.value); setFormErrors((prev) => { const n = { ...prev }; delete n.plan; return n; }); }}>
                  <option value="">{t("placeholder_select_plan")}</option>
                  {allPlans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
                {formErrors.plan && <p className="text-xs text-destructive">{formErrors.plan}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("table_head_billing")} *</Label>
                  <Select value={formBillingPeriod} onChange={(e) => setFormBillingPeriod(e.target.value)}>
                    <option value="monthly">{t("period_monthly")}</option>
                    <option value="yearly">{t("period_yearly")}</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t("table_head_status")} *</Label>
                  <Select value={formStatus} onChange={(e) => setFormStatus(e.target.value)}>
                    <option value="active">{t("status_active")}</option>
                    <option value="trialing">{t("status_trial")}</option>
                    <option value="past_due">{t("status_past_due")}</option>
                    <option value="cancelled">{t("status_cancelled")}</option>
                    <option value="expired">{t("status_expired")}</option>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("table_head_start_date")} *</Label>
                  <Input
                    type="date"
                    value={formStartsAt}
                    min={todayStr()}
                    onChange={(e) => { setFormStartsAt(e.target.value); setFormErrors((prev) => { const n = { ...prev }; delete n.starts_at; return n; }); }}
                  />
                  {formErrors.starts_at && <p className="text-xs text-destructive">{formErrors.starts_at}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{t("label_end_date")}</Label>
                  <Input
                    type="date"
                    value={formEndsAt}
                    readOnly
                    disabled
                    className="opacity-60 cursor-not-allowed"
                  />
                  <p className="text-xs text-muted-foreground">{t("auto_calculated")}</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t("table_head_amount")} *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formAmount}
                  onChange={(e) => { setAmountManuallyEdited(true); setFormAmount(e.target.value); setFormErrors((prev) => { const n = { ...prev }; delete n.amount; return n; }); }}
                  placeholder="0.00"
                />
                {formErrors.amount && <p className="text-xs text-destructive">{formErrors.amount}</p>}
              </div>
              <div className="space-y-2">
                <Label>{t("label_notes")}</Label>
                <Input value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder={t("placeholder_notes")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>{t("cancel")}</Button>
              <Button onClick={handleCreate} disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("dialog_create_subscription")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={confirmAction !== null} onOpenChange={(open) => !open && setConfirmAction(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{confirmAction?.type === "activate" ? t("dialog_activate_subscription") : t("dialog_cancel_subscription")}</DialogTitle>
              <DialogDescription>
                {confirmAction?.type === "activate"
                  ? t("confirm_activate_subscription")
                  : t("confirm_cancel_subscription")}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmAction(null)}>{t("cancel")}</Button>
              <Button
                variant={confirmAction?.type === "cancel" ? "destructive" : "default"}
                onClick={handleConfirm}
                disabled={activateMutation.isPending || cancelMutation.isPending}
              >
                {(activateMutation.isPending || cancelMutation.isPending) ? t("processing") : t("confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
