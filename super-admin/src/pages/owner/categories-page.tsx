import { useState, useEffect } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Loader2, Pencil, Trash2, Image as ImageIcon } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ImageUploader } from "@/components/ui/image-uploader";
import { Pagination } from "@/components/ui/pagination";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useOwnerCategories as useCategories, useCreateOwnerCategory as useCreateCategory, useUpdateOwnerCategory as useUpdateCategory, useDeleteOwnerCategory as useDeleteCategory } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
import { useDirection } from "@/providers/display-provider";
import { slugify, getErrorMessage } from "@/lib/utils";

const PER_PAGE = 15;

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  sort_order: z.coerce.number().min(0).optional(),
  is_active: z.boolean().optional(),
});

type Form = z.infer<typeof schema>;

export function OwnerCategoriesPage() {
  const { t } = useDirection();
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    setPage(1);
  }, [search]);

  const { data, isLoading } = useCategories(slug, { search, page, per_page: PER_PAGE });
  const createMutation = useCreateCategory(slug);
  const updateMutation = useUpdateCategory(slug);
  const deleteMutation = useDeleteCategory(slug);

  const form = useForm<Form>({
    resolver: zodResolver(schema) as Resolver<Form>,
    defaultValues: { name: "", slug: "", sort_order: 0, is_active: true },
  });

  const openCreate = () => {
    setEditingId(null);
    setImageFile(null);
    setRemoveImage(false);
    form.reset({ name: "", slug: "", sort_order: 0, is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (cat: { id: number; name: string; slug: string; sort_order: number; is_active: boolean }) => {
    setEditingId(cat.id);
    setImageFile(null);
    setRemoveImage(false);
    form.reset({ name: cat.name, slug: cat.slug, sort_order: cat.sort_order, is_active: cat.is_active });
    setDialogOpen(true);
  };

  const onSubmit = async (formData: Form) => {
    if (!slug) return;
    const fd = new FormData();
    fd.append("name", formData.name);
    fd.append("slug", formData.slug);
    if (formData.sort_order != null) fd.append("sort_order", String(formData.sort_order));
    fd.append("is_active", formData.is_active ? "1" : "0");
    if (imageFile) fd.append("image", imageFile);
    if (removeImage) fd.append("image_path", "");

    if (editingId) {
      await updateMutation.mutateAsync({ id: editingId, data: fd });
    } else {
      await createMutation.mutateAsync(fd);
    }
    setDialogOpen(false);
    setSuccessMsg(editingId ? t('success_category_updated') : t('success_category_created'));
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const handleDelete = async () => {
    if (!slug || !deleteId) return;
    await deleteMutation.mutateAsync(deleteId);
    setDeleteId(null);
    setSuccessMsg(t('success_category_deleted'));
    setTimeout(() => setSuccessMsg(""), 3000);
    if (categories.length === 1 && page > 1) {
      setPage(page - 1);
    }
  };

  const categories = data?.data ?? [];
  const loading = createMutation.isPending || updateMutation.isPending;
  const catError = createMutation.isError
    ? getErrorMessage(createMutation.error, t('error_create_category'))
    : updateMutation.isError
      ? getErrorMessage(updateMutation.error, t('error_update_category'))
      : null;

  return (
    <AppLayout title={t('categories_title')}>
      <div className="space-y-6">
        {successMsg && (
          <Alert variant="success">
            <AlertDescription>{successMsg}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t('search_categories')} className="ps-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t('button_add_category')}
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12" />
                  <TableHead>{t('table_name')}</TableHead>
                  <TableHead>{t('table_sort')}</TableHead>
                  <TableHead>{t('table_status')}</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-10 w-10 rounded" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    </TableRow>
                  ))
                ) : categories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      {search ? t('empty_no_categories_search') : t('empty_no_categories_yet')}
                    </TableCell>
                  </TableRow>
                ) : (
                  categories.map((cat) => (
                    <TableRow key={cat.id}>
                      <TableCell>
                        {cat.image_url ? (
                          <img src={cat.image_url} alt={cat.name} className="h-10 w-10 rounded object-cover" />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded bg-muted">
                            <ImageIcon className="h-5 w-5 text-muted-foreground/50" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{cat.name}</TableCell>
                      <TableCell className="font-semibold text-brand-600">{cat.sort_order}</TableCell>
                      <TableCell>
                        <Badge variant={cat.is_active ? "success" : "secondary"}>
                          {cat.is_active ? t('active') : t('inactive')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(cat)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { setDeleteId(cat.id); setDeleteName(cat.name); }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Pagination meta={data?.meta ?? null} onPageChange={setPage} />

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? t('edit_category') : t('button_create_category')}</DialogTitle>
              <DialogDescription>
                {editingId ? t('update_category_desc') : t('add_category_desc')}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('label_image')}</Label>
                <ImageUploader
                  currentImageUrl={editingId ? (data?.data.find((c) => c.id === editingId)?.image_url ?? null) : null}
                  onFileSelect={(f) => { setImageFile(f); setRemoveImage(!f && editingId ? true : false); }}
                  onRemove={() => setRemoveImage(true)}
                  disabled={loading}
                />
                {(imageFile || (editingId && data?.data.find((c) => c.id === editingId)?.image_url)) && (
                  <button
                    type="button"
                    onClick={() => { setImageFile(null); setRemoveImage(true); }}
                    className="text-xs text-destructive hover:underline cursor-pointer"
                  >
                    {t('button_remove_image')}
                  </button>
                )}
              </div>
              <div className="space-y-2">
                <Label>{t('label_name')}</Label>
                <Input
                  {...form.register("name")}
                  placeholder={t('placeholder_category_name')}
                  onChange={(e) => {
                    form.setValue("name", e.target.value);
                    if (!editingId) {
                      form.setValue("slug", slugify(e.target.value));
                    }
                  }}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>{t('label_slug')}</Label>
                <Input {...form.register("slug")} placeholder={t('placeholder_slug')} />
                {form.formState.errors.slug && (
                  <p className="text-xs text-destructive">{form.formState.errors.slug.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>{t('label_sort_order')}</Label>
                <Input type="number" {...form.register("sort_order")} min={0} />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="is_active" className="h-4 w-4 rounded" {...form.register("is_active")} />
                <Label htmlFor="is_active" className="font-normal cursor-pointer">{t('active')}</Label>
              </div>
              {catError && (
                <Alert variant="destructive">
                  <AlertDescription>{catError}</AlertDescription>
                </Alert>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{t('cancel')}</Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? t('save_changes') : t('confirm')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('delete_category')}</DialogTitle>
              <DialogDescription>
                {t('delete_category_desc').replace('{name}', deleteName)}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteId(null)}>{t('cancel')}</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
                {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('delete')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
