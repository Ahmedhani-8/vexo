import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  MoreHorizontal,
  Eye,
  Ban,
  CheckCircle,
  Trash2,
  AlertCircle,
  Pencil,
  Loader2,
  Plus,
} from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useRestaurants,
  useSuspendRestaurant,
  useActivateRestaurant,
  useDeleteRestaurant,
  useUpdateRestaurant,
  useCreateRestaurant,
} from "@/hooks/use-queries";
import { formatDate, statusColor } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import type { Restaurant } from "@/types";

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function RestaurantsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editRestaurant, setEditRestaurant] = useState<Restaurant | null>(null);
  const [editForm, setEditForm] = useState({ name: "", slug: "", email: "", phone: "", address: "", description: "" });
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    slug: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    country: "",
    description: "",
    owner_name: "",
    owner_email: "",
    owner_password: "",
  });

  const { t, timezone } = useDirection();

  const params: Record<string, string | number> = { page };
  if (search) params.search = search;
  if (statusFilter) params.status = statusFilter;

  const { data, isLoading, isError, error, refetch } = useRestaurants(params);
  const suspendMutation = useSuspendRestaurant();
  const activateMutation = useActivateRestaurant();
  const deleteMutation = useDeleteRestaurant();
  const updateMutation = useUpdateRestaurant();
  const createMutation = useCreateRestaurant();

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteMutation.mutateAsync(deleteId);
    setDeleteId(null);
  };

  const openEdit = (r: Restaurant) => {
    setEditRestaurant(r);
    setEditForm({
      name: r.name,
      slug: r.slug,
      email: r.email ?? "",
      phone: r.phone ?? "",
      address: r.address ?? "",
      description: r.description ?? "",
    });
  };

  const handleEdit = async () => {
    if (!editRestaurant) return;
    await updateMutation.mutateAsync({ id: editRestaurant.id, data: editForm });
    setEditRestaurant(null);
  };

  const [createError, setCreateError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleCreate = async () => {
    setCreateError(null);
    setFieldErrors({});
    try {
      await createMutation.mutateAsync({
        name: createForm.name,
        slug: createForm.slug,
        description: createForm.description || undefined,
        email: createForm.email || undefined,
        phone: createForm.phone || undefined,
        address: createForm.address || undefined,
        city: createForm.city || undefined,
        country: createForm.country || undefined,
        owner_name: createForm.owner_name,
        owner_email: createForm.owner_email,
        owner_password: createForm.owner_password,
      });
      setShowCreate(false);
      setCreateForm({
        name: "",
        slug: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        country: "",
        description: "",
        owner_name: "",
        owner_email: "",
        owner_password: "",
      });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string; errors?: Record<string, string[]> } } };
      if (axiosErr.response?.status === 422 && axiosErr.response.data?.errors) {
        const errors = axiosErr.response.data.errors;
        const fieldMap: Record<string, string> = {};
        for (const [key, msgs] of Object.entries(errors)) {
          fieldMap[key] = msgs[0];
        }
        setFieldErrors(fieldMap);
        setCreateError(t('error_validation_fix'));
      } else {
        setCreateError(axiosErr.response?.data?.message ?? t('error_create_restaurant'));
      }
    }
  };

  return (
    <AppLayout title="Restaurants">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('restaurants_title')}</h2>
            <p className="text-sm text-muted-foreground">{t('restaurants_subtitle')}</p>
          </div>
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t('button_create_restaurant')}
          </Button>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ?? t('error_load_restaurants')}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t('retry')}</Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('placeholder_search')}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">{t('filter_all_status')}</option>
            <option value="active">{t('status_active')}</option>
            <option value="inactive">{t('status_inactive')}</option>
            <option value="suspended">{t('status_suspended')}</option>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('table_head_restaurant')}</TableHead>
                  <TableHead>{t('table_head_owner')}</TableHead>
                  <TableHead>{t('table_head_status')}</TableHead>
                  <TableHead>{t('table_head_created')}</TableHead>
                  <TableHead className="w-[70px]">{t('table_head_actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-8" /></TableCell>
                      </TableRow>
                    ))
                  : (data?.data ?? []).map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {r.logo_url ? (
                              <img src={r.logo_url} alt="" className="h-8 w-8 rounded-lg object-cover" />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-xs font-medium">
                                {r.name.charAt(0)}
                              </div>
                            )}
                            <div>
                              <Link to={`/admin/restaurants/${r.id}`} className="text-sm font-medium hover:underline">
                                {r.name}
                              </Link>
                              <p className="text-xs text-muted-foreground">{r.slug}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{r.owner?.name ?? "-"}</TableCell>
                        <TableCell>
                          <Badge className={statusColor(r.status || (r.is_active ? "active" : "disabled"))}>
                            {r.status || (r.is_active ? "active" : "disabled")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(r.created_at, "en", timezone)}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link to={`/admin/restaurants/${r.id}`}>
                                  <Eye className="h-4 w-4" />
                                  {t('view')}
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openEdit(r)}>
                                <Pencil className="h-4 w-4" />
                                {t('edit')}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {r.is_active ? (
                                <DropdownMenuItem
                                  onClick={() => suspendMutation.mutate(r.id)}
                                  className="text-destructive"
                                >
                                  <Ban className="h-4 w-4" />
                                  {t('status_suspended')}
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onClick={() => activateMutation.mutate(r.id)}
                                  className="text-emerald-600"
                                >
                                  <CheckCircle className="h-4 w-4" />
                                  {t('active')}
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteId(r.id)}
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                                {t('delete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                {!isLoading && (data?.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      {t('empty_no_restaurants')}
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
              {t('showing')} {data.meta.from} {t('of')} {data.meta.to} {t('of')} {data.meta.total} {t('restaurants_title')}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                {t('previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.meta.last_page}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('next')}
              </Button>
            </div>
          </div>
        )}

        <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('dialog_delete_restaurant')}</DialogTitle>
              <DialogDescription>
                {t('confirm_delete_restaurant')}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteId(null)}>{t('cancel')}</Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? t('deleting') : t('delete')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={editRestaurant !== null} onOpenChange={(open) => !open && setEditRestaurant(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{t('dialog_edit_restaurant')}</DialogTitle>
              <DialogDescription>{t('dialog_edit_desc')}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>{t('label_name')}</Label>
                <Input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>{t('label_slug')}</Label>
                <Input value={editForm.slug} onChange={(e) => setEditForm((f) => ({ ...f, slug: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_email')}</Label>
                  <Input type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>{t('label_phone')}</Label>
                  <Input value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t('label_address')}</Label>
                <Input value={editForm.address} onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>{t('label_description')}</Label>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditRestaurant(null)}>{t('cancel')}</Button>
              <Button onClick={handleEdit} disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('save_changes')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={showCreate} onOpenChange={(open) => !open && setShowCreate(false)}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t('dialog_create_restaurant')}</DialogTitle>
              <DialogDescription>{t('dialog_create_desc')}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              {createError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{createError}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label>{t('label_name')} *</Label>
                <Input
                  value={createForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setCreateForm((f) => ({
                      ...f,
                      name,
                      slug: f.slug === slugify(f.name) || f.slug === "" ? slugify(name) : f.slug,
                    }));
                  }}
                  placeholder={t('placeholder_restaurant_name')}
                />
                {fieldErrors.name && <p className="text-xs text-destructive">{fieldErrors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label>{t('label_slug')} *</Label>
                <Input
                  value={createForm.slug}
                  onChange={(e) => setCreateForm((f) => ({ ...f, slug: e.target.value }))}
                  placeholder={t('placeholder_slug')}
                />
                {fieldErrors.slug && <p className="text-xs text-destructive">{fieldErrors.slug}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_email')}</Label>
                  <Input
                    type="email"
                    value={createForm.email}
                    onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="info@restaurant.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t('label_phone')}</Label>
                  <Input
                    value={createForm.phone}
                    onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+15551234567"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t('label_address')}</Label>
                <Input
                  value={createForm.address}
                  onChange={(e) => setCreateForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="123 Main Street"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_city')}</Label>
                  <Input
                    value={createForm.city}
                    onChange={(e) => setCreateForm((f) => ({ ...f, city: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t('label_country')}</Label>
                  <Input
                    value={createForm.country}
                    onChange={(e) => setCreateForm((f) => ({ ...f, country: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t('label_description')}</Label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                  className="flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  placeholder={t('placeholder_restaurant_description')}
                />
              </div>

              <div className="border-t pt-4">
                <p className="text-sm font-medium mb-3">{t('section_owner_account')}</p>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label>{t('label_owner_name')} *</Label>
                    <Input
                      value={createForm.owner_name}
                      onChange={(e) => setCreateForm((f) => ({ ...f, owner_name: e.target.value }))}
                      placeholder={t('placeholder_owner_name')}
                    />
                    {fieldErrors.owner_name && <p className="text-xs text-destructive">{fieldErrors.owner_name}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>{t('label_owner_email')} *</Label>
                    <Input
                      type="email"
                      value={createForm.owner_email}
                      onChange={(e) => setCreateForm((f) => ({ ...f, owner_email: e.target.value }))}
                      placeholder="owner@restaurant.com"
                    />
                    {fieldErrors.owner_email && <p className="text-xs text-destructive">{fieldErrors.owner_email}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>{t('label_owner_password')} *</Label>
                    <Input
                      type="password"
                      value={createForm.owner_password}
                      onChange={(e) => setCreateForm((f) => ({ ...f, owner_password: e.target.value }))}
                      placeholder={t('placeholder_owner_password')}
                    />
                    {fieldErrors.owner_password && <p className="text-xs text-destructive">{fieldErrors.owner_password}</p>}
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreate(false)}>{t('cancel')}</Button>
              <Button
                onClick={handleCreate}
                disabled={createMutation.isPending || !createForm.name || !createForm.slug || !createForm.owner_name || !createForm.owner_email || !createForm.owner_password}
              >
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('dialog_create_restaurant')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
