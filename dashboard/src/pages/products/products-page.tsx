import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Loader2, Pencil, Trash2, ImageIcon, Filter, X } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ImageUploader } from "@/components/ui/image-uploader";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useProducts, useCategories, useCreateProduct, useUpdateProduct, useDeleteProduct } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
import { slugify, formatCurrency, getErrorMessage } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  category_id: z.coerce.number().min(1, "Category is required"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Price must be positive"),
  cost_price: z.coerce.number().min(0).optional().nullable(),
  sku: z.string().optional().nullable(),
  is_available: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  prep_time_minutes: z.coerce.number().min(0).optional().nullable(),
});

type Form = z.infer<typeof schema>;

export function ProductsPage() {
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";
  const currency = restaurant?.currency ?? "USD";
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [deleteSlug, setDeleteSlug] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [successMsg, setSuccessMsg] = useState("");

  const queryParams: Record<string, string | number> = { search: search, per_page: 50 };
  if (categoryFilter) queryParams.category_id = categoryFilter;

  const { data, isLoading } = useProducts(slug, queryParams);
  const { data: catData } = useCategories(slug, { per_page: 100 });
  const createMutation = useCreateProduct(slug);
  const updateMutation = useUpdateProduct(slug);
  const deleteMutation = useDeleteProduct(slug);

  const form = useForm<Form>({
    resolver: zodResolver(schema) as Resolver<Form>,
    defaultValues: {
      name: "", slug: "", category_id: 0, description: "", price: 0,
      cost_price: null, sku: null, is_available: true, is_featured: false, prep_time_minutes: 0,
    },
  });

  const openCreate = () => {
    setEditingSlug(null);
    setImageFile(null);
    form.reset({
      name: "", slug: "", category_id: 0, description: "", price: 0,
      cost_price: null, sku: null, is_available: true, is_featured: false, prep_time_minutes: 0,
    });
    setDialogOpen(true);
  };

  const openEdit = (p: { id: number; name: string; slug: string; category_id: number; description: string | null; price: string; cost_price: string | null; sku: string | null; is_available: boolean; is_featured: boolean; prep_time_minutes: number | null }) => {
    setEditingSlug(p.slug);
    setImageFile(null);
    form.reset({
      name: p.name, slug: p.slug, category_id: p.category_id,
      description: p.description ?? "", price: parseFloat(p.price),
      cost_price: p.cost_price ? parseFloat(p.cost_price) : null,
      sku: p.sku, is_available: p.is_available, is_featured: p.is_featured,
      prep_time_minutes: p.prep_time_minutes ?? 0,
    });
    setDialogOpen(true);
  };

  const onSubmit = async (formData: Form) => {
    if (!slug) return;
    const fd = new FormData();
    fd.append("name", formData.name);
    fd.append("slug", formData.slug);
    fd.append("category_id", String(formData.category_id));
    fd.append("price", String(formData.price));
    if (formData.description) fd.append("description", formData.description);
    if (formData.cost_price != null) fd.append("cost_price", String(formData.cost_price));
    if (formData.sku) fd.append("sku", formData.sku);
    fd.append("is_available", formData.is_available ? "1" : "0");
    fd.append("is_featured", formData.is_featured ? "1" : "0");
    if (formData.prep_time_minutes != null) fd.append("prep_time_minutes", String(formData.prep_time_minutes));
    if (imageFile) fd.append("images[]", imageFile);

    if (editingSlug) {
      await updateMutation.mutateAsync({ slug: editingSlug, data: fd });
    } else {
      await createMutation.mutateAsync(fd);
    }
    setDialogOpen(false);
    setSuccessMsg(editingSlug ? "Product updated." : "Product created.");
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const handleDelete = async () => {
    if (!slug || !deleteSlug) return;
    await deleteMutation.mutateAsync(deleteSlug);
    setDeleteSlug(null);
    setSuccessMsg("Product deleted.");
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const products = data?.data ?? [];
  const categories = catData?.data ?? [];
  const loading = createMutation.isPending || updateMutation.isPending;
  const productError = createMutation.isError
    ? getErrorMessage(createMutation.error, "Failed to create product.")
    : updateMutation.isError
      ? getErrorMessage(updateMutation.error, "Failed to update product.")
      : null;

  return (
    <AppLayout title="Products">
      <div className="space-y-6">
        {successMsg && (
          <Alert variant="success">
            <AlertDescription>{successMsg}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-3 max-w-lg">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search products..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="relative w-48">
              <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Select className="pl-9" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
              {categoryFilter && (
                <button
                  onClick={() => setCategoryFilter("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 hover:bg-muted cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12" />
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead className="hidden sm:table-cell">SKU</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-10 w-10 rounded" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    </TableRow>
                  ))
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      {search || categoryFilter ? "No products match your filters." : "No products yet. Add your first!"}
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        {p.images && p.images.length > 0 ? (
                          <img
                            src={p.images[0].url ?? `/storage/${p.images[0].path}`}
                            alt={p.name}
                            className="h-10 w-10 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded bg-muted">
                            <ImageIcon className="h-5 w-5 text-muted-foreground/50" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-muted-foreground">{p.category?.name ?? "—"}</TableCell>
                      <TableCell>{formatCurrency(parseFloat(p.price), currency)}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">{p.sku ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={p.is_available ? "success" : "secondary"}>
                          {p.is_available ? "Available" : "Unavailable"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { setDeleteSlug(p.slug); setDeleteName(p.name); }}>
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

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-h-[85vh] overflow-y-auto max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingSlug ? "Edit Product" : "Create Product"}</DialogTitle>
              <DialogDescription>{editingSlug ? "Update product details." : "Add a new product to your menu."}</DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label>Product Image</Label>
                <ImageUploader
                  currentImageUrl={editingSlug ? (products.find((p) => p.slug === editingSlug)?.images?.[0]?.url ?? null) : null}
                  onFileSelect={(f) => setImageFile(f)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input {...form.register("name")} placeholder="e.g. Margherita Pizza" onChange={(e) => {
                  form.setValue("name", e.target.value);
                  if (!editingSlug) form.setValue("slug", slugify(e.target.value));
                }} />
                {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Slug</Label>
                <Input {...form.register("slug")} placeholder="e.g. margherita-pizza" />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select {...form.register("category_id")}>
                  <option value="">Select a category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
                {form.formState.errors.category_id && <p className="text-xs text-destructive">{form.formState.errors.category_id.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea {...form.register("description")} placeholder="Optional description..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Price ({currency})</Label>
                  <Input type="number" step="0.01" {...form.register("price")} />
                  {form.formState.errors.price && <p className="text-xs text-destructive">{form.formState.errors.price.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Cost Price</Label>
                  <Input type="number" step="0.01" {...form.register("cost_price")} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>SKU</Label>
                  <Input {...form.register("sku")} placeholder="Optional" />
                </div>
                <div className="space-y-2">
                  <Label>Prep Time (min)</Label>
                  <Input type="number" {...form.register("prep_time_minutes")} />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="is_available" className="h-4 w-4 rounded" {...form.register("is_available")} />
                  <Label htmlFor="is_available" className="font-normal cursor-pointer">Available</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="is_featured" className="h-4 w-4 rounded" {...form.register("is_featured")} />
                  <Label htmlFor="is_featured" className="font-normal cursor-pointer">Featured</Label>
                </div>
              </div>
              {productError && (
                <Alert variant="destructive">
                  <AlertDescription>{productError}</AlertDescription>
                </Alert>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingSlug ? "Save Changes" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={!!deleteSlug} onOpenChange={() => setDeleteSlug(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Product</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete &quot;{deleteName}&quot;? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteSlug(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
                {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
