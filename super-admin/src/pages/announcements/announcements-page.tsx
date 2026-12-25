import { useState } from "react";
import { Plus, Pencil, Trash2, AlertCircle, Loader2, Megaphone, Pin, PinOff, Eye, EyeOff } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  useAnnouncements,
  useRestaurants,
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useDeleteAnnouncement,
  useToggleAnnouncementActive,
  useToggleAnnouncementPinned,
} from "@/hooks/use-queries";
import { formatDate } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const announcementSchema = z.object({
  title: z.string().min(1, "Title is required"),
  body: z.string().min(1, "Message is required"),
  type: z.enum(["info", "warning", "maintenance"], { message: "Type is required" }),
  audience_type: z.enum(["all", "restaurants", "plans"]),
  is_active: z.boolean(),
  is_pinned: z.boolean(),
  published_at: z.string().optional().nullable(),
  expires_at: z.string().optional().nullable(),
  restaurant_ids: z.array(z.number()).optional(),
  plan_ids: z.array(z.number()).optional(),
});

type AnnouncementForm = z.infer<typeof announcementSchema>;

const typeColors: Record<string, string> = {
  info: "bg-blue-100 text-blue-800",
  warning: "bg-amber-100 text-amber-800",
  maintenance: "bg-purple-100 text-purple-800",
};

export function AnnouncementsPage() {
  const { data, isLoading, isError, error, refetch } = useAnnouncements();
  const announcements = data?.data ?? [];
  const createAnnouncement = useCreateAnnouncement();
  const updateAnnouncement = useUpdateAnnouncement();
  const deleteAnnouncement = useDeleteAnnouncement();
  const toggleActive = useToggleAnnouncementActive();
  const togglePinned = useToggleAnnouncementPinned();
  const { data: restaurantsData } = useRestaurants({ per_page: 100 });
  const restaurants = restaurantsData?.data ?? [];
  const { t, timezone } = useDirection();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const form = useForm<AnnouncementForm>({
    resolver: zodResolver(announcementSchema),
    defaultValues: {
      title: "",
      body: "",
      type: "info",
      audience_type: "all",
      is_active: true,
      is_pinned: false,
      published_at: null,
      expires_at: null,
      restaurant_ids: [],
      plan_ids: [],
    },
  });

  const audienceType = form.watch("audience_type");

  const openCreate = () => {
    setEditingId(null);
    form.reset({
      title: "",
      body: "",
      type: "info",
      audience_type: "all",
      is_active: true,
      is_pinned: false,
      published_at: null,
      expires_at: null,
      restaurant_ids: [],
      plan_ids: [],
    });
    setDialogOpen(true);
  };

  const openEdit = (a: (typeof announcements)[number]) => {
    setEditingId(a.id);
    form.reset({
      title: a.title,
      body: a.body,
      type: a.type as "info" | "warning" | "maintenance",
      audience_type: (a.audience_type as "all" | "restaurants" | "plans") || "all",
      is_active: a.is_active,
      is_pinned: a.is_pinned,
      published_at: a.published_at ? a.published_at.slice(0, 16) : null,
      expires_at: a.expires_at ? a.expires_at.slice(0, 16) : null,
      restaurant_ids: a.targeted_restaurants?.map((r) => r.id) ?? [],
      plan_ids: a.targeted_plans?.map((p) => p.id) ?? [],
    });
    setDialogOpen(true);
  };

  const onSubmit = async (formData: AnnouncementForm) => {
    const payload: Record<string, unknown> = {
      ...formData,
      published_at: formData.published_at || null,
      expires_at: formData.expires_at || null,
    };

    if (formData.audience_type === "all") {
      payload.restaurant_ids = [];
      payload.plan_ids = [];
    }

    if (editingId) {
      await updateAnnouncement.mutateAsync({ id: editingId, data: payload });
    } else {
      await createAnnouncement.mutateAsync(payload);
    }
    setDialogOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteAnnouncement.mutateAsync(deleteId);
    setDeleteId(null);
  };

  return (
    <AppLayout title="Announcements">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('announcements_title')}</h2>
            <p className="text-sm text-muted-foreground">{t('announcements_subtitle')}</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t('button_create_announcement')}
          </Button>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ?? t('error_load_announcements')}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t('retry')}</Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-4">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6 space-y-3">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </CardContent>
                </Card>
              ))
            : announcements.map((a) => (
                <Card key={a.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Megaphone className="h-4 w-4 text-muted-foreground" />
                          <h3 className="font-medium">{a.title}</h3>
                          <Badge className={typeColors[a.type] ?? "bg-gray-100 text-gray-800"}>{a.type}</Badge>
                          <Badge variant={a.is_active ? "success" : "secondary"}>
                            {a.is_active ? t('badge_active') : t('badge_inactive')}
                          </Badge>
                          {a.is_pinned && <Badge variant="outline" className="gap-1"><Pin className="h-3 w-3" /> {t('badge_pinned')}</Badge>}
                          <Badge variant="outline">{a.audience_type === 'all' ? t('label_all_restaurants') : a.audience_type === 'restaurants' ? t('option_restaurants') : t('option_plans')}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{a.body}</p>
                        <div className="mt-2 flex gap-4 text-xs text-muted-foreground flex-wrap">
                          <span>{t('label_created')} {formatDate(a.created_at, "en", timezone)}</span>
                          {a.published_at && <span>{t('label_published')} {formatDate(a.published_at, "en", timezone)}</span>}
                          {a.expires_at && <span>{t('label_expires')} {formatDate(a.expires_at, "en", timezone)}</span>}
                        </div>
                        {a.targeted_restaurants && a.targeted_restaurants.length > 0 && (
                          <div className="mt-2 flex gap-1 flex-wrap">
                            {a.targeted_restaurants.map((r) => (
                              <Badge key={r.id} variant="secondary" className="text-xs">{r.name}</Badge>
                            ))}
                          </div>
                        )}
                        {a.targeted_plans && a.targeted_plans.length > 0 && (
                          <div className="mt-2 flex gap-1 flex-wrap">
                            {a.targeted_plans.map((p) => (
                              <Badge key={p.id} variant="secondary" className="text-xs">{p.name}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleActive.mutate(a.id)} title={a.is_active ? t('badge_inactive') : t('badge_active')}>
                          {a.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => togglePinned.mutate(a.id)} title={a.is_pinned ? t('badge_pinned') : t('badge_pinned')}>
                          {a.is_pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(a)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteId(a.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          {!isLoading && announcements.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Megaphone className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-lg font-medium">{t('empty_no_announcements')}</p>
                <p className="text-sm text-muted-foreground">{t('empty_create_first')}</p>
              </CardContent>
            </Card>
          )}
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? t('dialog_edit_announcement') : t('dialog_create_announcement')}</DialogTitle>
              <DialogDescription>{editingId ? "Update announcement details." : "Add a new announcement."}</DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('label_title')} *</Label>
                <Input {...form.register("title")} placeholder={t('placeholder_announcement_title')} />
                {form.formState.errors.title && <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>{t('label_message')} *</Label>
                <Textarea {...form.register("body")} placeholder={t('placeholder_announcement_message')} />
                {form.formState.errors.body && <p className="text-xs text-destructive">{form.formState.errors.body.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_type')} *</Label>
                  <Select {...form.register("type")}>
                    <option value="info">{t('option_info')}</option>
                    <option value="warning">{t('option_warning')}</option>
                    <option value="maintenance">{t('option_maintenance')}</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t('label_audience')}</Label>
                  <Select {...form.register("audience_type")}>
                    <option value="all">{t('option_all')}</option>
                    <option value="restaurants">{t('option_restaurants')}</option>
                  </Select>
                </div>
              </div>

              {audienceType === "restaurants" && (
                <div className="space-y-2">
                  <Label>{t('label_select_restaurants')}</Label>
                  <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1">
                    {restaurants.map((r) => (
                      <label key={r.id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded"
                          checked={form.watch("restaurant_ids")?.includes(r.id) ?? false}
                          onChange={(e) => {
                            const current = form.getValues("restaurant_ids") ?? [];
                            if (e.target.checked) {
                              form.setValue("restaurant_ids", [...current, r.id]);
                            } else {
                              form.setValue("restaurant_ids", current.filter((id) => id !== r.id));
                            }
                          }}
                        />
                        {r.name}
                      </label>
                    ))}
                    {restaurants.length === 0 && <p className="text-sm text-muted-foreground">{t('empty_no_tickets')}</p>}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_active')}</Label>
                  <div className="flex items-center gap-2 h-10">
                    <input type="checkbox" {...form.register("is_active")} className="h-4 w-4 rounded" />
                    <span className="text-sm">{form.watch("is_active") ? t('badge_active') : t('badge_inactive')}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t('label_is_pinned')}</Label>
                  <div className="flex items-center gap-2 h-10">
                    <input type="checkbox" {...form.register("is_pinned")} className="h-4 w-4 rounded" />
                    <span className="text-sm">{form.watch("is_pinned") ? t('badge_pinned') : '-'}</span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_published_at')}</Label>
                  <Input type="datetime-local" {...form.register("published_at")} />
                </div>
                <div className="space-y-2">
                  <Label>{t('label_expires_at')}</Label>
                  <Input type="datetime-local" {...form.register("expires_at")} />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{t('cancel')}</Button>
                <Button type="submit" disabled={createAnnouncement.isPending || updateAnnouncement.isPending}>
                  {(createAnnouncement.isPending || updateAnnouncement.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? t('save_changes') : t('creating')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('dialog_delete_announcement')}</DialogTitle>
              <DialogDescription>{t('confirm_delete_announcement')}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteId(null)}>{t('cancel')}</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={deleteAnnouncement.isPending}>
                {deleteAnnouncement.isPending ? t('deleting') : t('delete')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
