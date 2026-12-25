import { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Check,
} from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { usePlans, useCreatePlan, useUpdatePlan, useDeletePlan } from "@/hooks/use-queries";
import { formatCurrency, formatLimit } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

function toSlug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const planSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional().nullable(),
  price_monthly: z.coerce.number().min(0, "Must be >= 0"),
  price_yearly: z.coerce.number().min(0, "Must be >= 0"),
  max_tables: z.coerce.number().min(-1, "Must be >= -1"),
  max_products: z.coerce.number().min(-1, "Must be >= -1"),
  max_storage_mb: z.coerce.number().min(-1, "Must be >= -1"),
  max_employees: z.coerce.number().min(-1, "Must be >= -1"),
});

type PlanForm = z.infer<typeof planSchema>;

export function PlansPage() {
  const { data: plans, isLoading, isError, error, refetch } = usePlans();
  const createPlan = useCreatePlan();
  const updatePlan = useUpdatePlan();
  const deletePlan = useDeletePlan();
  const { t } = useDirection();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const form = useForm<PlanForm>({
    resolver: zodResolver(planSchema) as Resolver<PlanForm>,
    defaultValues: {
      name: "",
      description: "",
      price_monthly: 0,
      price_yearly: 0,
      max_tables: 10,
      max_products: 50,
      max_storage_mb: 1000,
      max_employees: 5,
    },
  });

  const openCreate = () => {
    setEditingId(null);
    form.reset({ name: "", description: "", price_monthly: 0, price_yearly: 0, max_tables: 10, max_products: 50, max_storage_mb: 1000, max_employees: 5 });
    setDialogOpen(true);
  };

  const openEdit = (plan: NonNullable<typeof plans>[number]) => {
    setEditingId(plan.id);
    form.reset({
      name: plan.name,
      description: plan.description ?? "",
      price_monthly: plan.price_monthly,
      price_yearly: plan.price_yearly,
      max_tables: plan.max_tables,
      max_products: plan.max_products,
      max_storage_mb: plan.max_storage_mb,
      max_employees: plan.max_employees,
    });
    setDialogOpen(true);
  };

  const onSubmit = async (data: PlanForm) => {
    const payload = { ...data, slug: toSlug(data.name) };
    if (editingId) {
      await updatePlan.mutateAsync({ id: editingId, data: payload });
    } else {
      await createPlan.mutateAsync(payload);
    }
    setDialogOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deletePlan.mutateAsync(deleteId);
    setDeleteId(null);
  };

  return (
    <AppLayout title="Plans">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('plans_title')}</h2>
            <p className="text-sm text-muted-foreground">{t('plans_subtitle')}</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t('button_create_plan')}
          </Button>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ?? t('error_load_plans')}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t('retry')}</Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </CardContent>
                </Card>
              ))
            : (plans ?? []).map((plan) => (
                <Card key={plan.id} className="relative">
                  {plan.is_default && (
                    <div className="absolute -top-2 right-4">
                      <Badge>{t('badge_default')}</Badge>
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle>{plan.name}</CardTitle>
                    <CardDescription>{plan.description ?? t('no_description')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">{t('period_monthly')}</p>
                        <p className="text-lg font-bold">{formatCurrency(plan.price_monthly)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t('period_yearly')}</p>
                        <p className="text-lg font-bold">{formatCurrency(plan.price_yearly)}</p>
                      </div>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" />{formatLimit(plan.max_tables)} {t('unit_tables')}</div>
                      <div className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" />{formatLimit(plan.max_products)} {t('unit_products')}</div>
                      <div className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" />{formatLimit(plan.max_storage_mb)} {t('unit_mb_storage')}</div>
                      <div className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" />{formatLimit(plan.max_employees)} {t('unit_employees')}</div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(plan)}>
                        <Pencil className="h-4 w-4" />{t('edit')}
                      </Button>
                      <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeleteId(plan.id)}>
                        <Trash2 className="h-4 w-4" />{t('delete')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? t('dialog_edit_plan') : t('dialog_create_plan')}</DialogTitle>
              <DialogDescription>{editingId ? t('dialog_edit_plan_desc') : t('dialog_create_plan_desc')}</DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('label_name')} *</Label>
                <Input {...form.register("name")} placeholder={t('label_name')} />
                {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>{t('label_description')}</Label>
                <Input {...form.register("description")} placeholder={t('label_description')} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_monthly_price')}</Label>
                  <Input type="number" step="0.01" {...form.register("price_monthly")} />
                </div>
                <div className="space-y-2">
                  <Label>{t('label_yearly_price')}</Label>
                  <Input type="number" step="0.01" {...form.register("price_yearly")} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_max_tables')}</Label>
                  <Input type="number" {...form.register("max_tables")} />
                </div>
                <div className="space-y-2">
                  <Label>{t('label_max_products')}</Label>
                  <Input type="number" {...form.register("max_products")} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_max_storage')}</Label>
                  <Input type="number" {...form.register("max_storage_mb")} />
                </div>
                <div className="space-y-2">
                  <Label>{t('label_max_employees')}</Label>
                  <Input type="number" {...form.register("max_employees")} />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{t('cancel')}</Button>
                <Button type="submit" disabled={createPlan.isPending || updatePlan.isPending}>
                  {(createPlan.isPending || updatePlan.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? t('save_changes') : t('button_create_plan')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('dialog_delete_plan')}</DialogTitle>
              <DialogDescription>{t('confirm_delete_plan')}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteId(null)}>{t('cancel')}</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={deletePlan.isPending}>
                {deletePlan.isPending ? t('deleting') : t('delete')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
