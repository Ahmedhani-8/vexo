import { useState } from "react";
import { Search, AlertCircle, Shield, Pencil, Trash2, Loader2, MoreHorizontal, Plus } from "lucide-react";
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
import { useUsers, useAssignUserRole, useUpdateUser, useDeleteUser, useCreateDeliveryUser, useCreateHomeProject } from "@/hooks/use-queries";
import { formatDate } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import type { User } from "@/types";

const roles = ["super-admin", "restaurant-owner", "cashier", "delivery"];

export function UsersPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [assignDialog, setAssignDialog] = useState<{ userId: number; currentRole: string } | null>(null);
  const [selectedRole, setSelectedRole] = useState("");
  const [editUser, setEditUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({ name: "", email: "" });
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [createDeliveryOpen, setCreateDeliveryOpen] = useState(false);
  const [deliveryForm, setDeliveryForm] = useState({ name: "", email: "", password: "", password_confirmation: "" });
  const [deliveryError, setDeliveryError] = useState("");
  const [homeProjectOpen, setHomeProjectOpen] = useState(false);
  const [homeProjectError, setHomeProjectError] = useState("");
  const [homeProjectForm, setHomeProjectForm] = useState({
    name: "", slug: "", phone: "", city: "", address: "",
    owner_name: "", owner_email: "", owner_password: "",
  });
  const { t, timezone } = useDirection();

  const params: Record<string, string | number> = { page };
  if (search) params.search = search;
  if (roleFilter) params.role = roleFilter;

  const { data, isLoading, isError, error, refetch } = useUsers(params);
  const assignRole = useAssignUserRole();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const createDelivery = useCreateDeliveryUser();
  const createHomeProject = useCreateHomeProject();

  const handleAssign = async () => {
    if (!assignDialog || !selectedRole) return;
    await assignRole.mutateAsync({ id: assignDialog.userId, data: { role: selectedRole } });
    setAssignDialog(null);
  };

  const openEdit = (user: User) => {
    setEditUser(user);
    setEditForm({ name: user.name, email: user.email });
  };

  const handleEdit = async () => {
    if (!editUser) return;
    await updateUser.mutateAsync({ id: editUser.id, data: editForm });
    setEditUser(null);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteUser.mutateAsync(deleteId);
    setDeleteId(null);
  };

  const handleCreateDelivery = async () => {
    setDeliveryError("");
    if (!deliveryForm.name.trim() || !deliveryForm.email.trim()) {
      setDeliveryError("الاسم والبريد الإلكتروني مطلوبان.");
      return;
    }
    if (deliveryForm.password.length < 8) {
      setDeliveryError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
      return;
    }
    if (deliveryForm.password !== deliveryForm.password_confirmation) {
      setDeliveryError("تأكيد كلمة المرور غير مطابق.");
      return;
    }
    try {
      await createDelivery.mutateAsync(deliveryForm);
      setDeliveryForm({ name: "", email: "", password: "", password_confirmation: "" });
      setCreateDeliveryOpen(false);
    } catch (reason) {
      const response = (reason as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } }).response?.data;
      const validationErrors = response?.errors ? Object.values(response.errors).flat() : [];
      setDeliveryError(validationErrors[0] ?? response?.message ?? "تعذر إنشاء الحساب.");
    }
  };

  const handleCreateHomeProject = async () => {
    setHomeProjectError("");
    if (!homeProjectForm.name.trim() || !homeProjectForm.slug.trim()
      || !homeProjectForm.owner_name.trim() || !homeProjectForm.owner_email.trim()
      || homeProjectForm.owner_password.length < 6) {
      setHomeProjectError("اسم المشروع، الرابط، بيانات المالك، وكلمة مرور لا تقل عن 6 أحرف مطلوبة.");
      return;
    }
    try {
      await createHomeProject.mutateAsync(homeProjectForm);
      setHomeProjectForm({ name: "", slug: "", phone: "", city: "", address: "", owner_name: "", owner_email: "", owner_password: "" });
      setHomeProjectOpen(false);
    } catch (reason) {
      const response = (reason as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } }).response?.data;
      const validationErrors = response?.errors ? Object.values(response.errors).flat() : [];
      setHomeProjectError(validationErrors[0] ?? response?.message ?? "تعذر إنشاء حساب المطعم البيتي.");
    }
  };

  return (
    <AppLayout title="Users">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t('users_title')}</h2>
          <p className="text-sm text-muted-foreground">{t('users_subtitle')}</p>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ?? t('error_load_users')}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t('retry')}</Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('placeholder_search_users')}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
          <Select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
            <option value="">{t('filter_all_roles')}</option>
            {roles.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
          <Button onClick={() => setCreateDeliveryOpen(true)}>
            <Plus className="h-4 w-4" />
            إنشاء حساب ديليفري
          </Button>
          <Button variant="outline" onClick={() => setHomeProjectOpen(true)}>
            <Plus className="h-4 w-4" />
            إنشاء حساب مطعم بيتي
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('table_head_name')}</TableHead>
                  <TableHead>{t('label_email')}</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>{t('table_head_created')}</TableHead>
                  <TableHead className="w-[100px]">{t('table_head_actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 5 }).map((_, j) => <TableCell key={j}><Skeleton className="h-5 w-20" /></TableCell>)}
                      </TableRow>
                    ))
                  : (data?.data ?? []).map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{user.email}</TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {(user.roles ?? []).map((r) => (
                              <Badge key={r} variant={r === "super-admin" ? "default" : "secondary"}>{r}</Badge>
                            ))}
                            {(!user.roles || user.roles.length === 0) && <span className="text-muted-foreground text-sm">-</span>}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(user.created_at, "en", timezone)}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEdit(user)}>
                                <Pencil className="h-4 w-4" />
                                {t('dropdown_edit')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={user.roles?.includes("super-admin")}
                                onClick={() => {
                                  setAssignDialog({ userId: user.id, currentRole: user.roles?.[0] ?? "" });
                                  setSelectedRole(user.roles?.[0] ?? "");
                                }}
                              >
                                <Shield className="h-4 w-4" />
                                {t('dropdown_assign_role')}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                disabled={user.roles?.includes("super-admin")}
                                onClick={() => setDeleteId(user.id)}
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                                {t('dropdown_delete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                {!isLoading && (data?.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      {t('empty_no_users')}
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
              {t('showing')} {data.meta.from} {t('of')} {data.meta.to} {t('of')} {data.meta.total}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t('previous')}</Button>
              <Button variant="outline" size="sm" disabled={page >= data.meta.last_page} onClick={() => setPage((p) => p + 1)}>{t('next')}</Button>
            </div>
          </div>
        )}

        <Dialog open={assignDialog !== null} onOpenChange={(open) => !open && setAssignDialog(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('dialog_assign_role')}</DialogTitle>
              <DialogDescription>{t('dialog_assign_role_desc')}</DialogDescription>
            </DialogHeader>
            <Select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
              {roles.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAssignDialog(null)}>{t('cancel')}</Button>
              <Button onClick={handleAssign} disabled={assignRole.isPending || !selectedRole}>
                {assignRole.isPending ? t('saving') : t('save_changes')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={createDeliveryOpen} onOpenChange={setCreateDeliveryOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>إنشاء حساب ديليفري</DialogTitle>
              <DialogDescription>سيتمكن هذا الحساب من تسجيل الدخول ومشاهدة طلبات جوع آخر الليل فقط.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>الاسم</Label>
                <Input value={deliveryForm.name} onChange={(e) => setDeliveryForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>البريد الإلكتروني</Label>
                <Input type="email" value={deliveryForm.email} onChange={(e) => setDeliveryForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>كلمة المرور</Label>
                <Input type="password" value={deliveryForm.password} onChange={(e) => setDeliveryForm((f) => ({ ...f, password: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>تأكيد كلمة المرور</Label>
                <Input type="password" value={deliveryForm.password_confirmation} onChange={(e) => setDeliveryForm((f) => ({ ...f, password_confirmation: e.target.value }))} />
              </div>
              {deliveryError ? <p className="text-sm text-destructive">{deliveryError}</p> : null}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDeliveryOpen(false)}>إلغاء</Button>
              <Button onClick={() => void handleCreateDelivery()} disabled={createDelivery.isPending}>
                {createDelivery.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                إنشاء الحساب
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={homeProjectOpen} onOpenChange={setHomeProjectOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>إنشاء حساب مطعم بيتي</DialogTitle>
              <DialogDescription>ينشئ مشروعًا منزليًا مستقلًا وحساب مالكه، مع استخدام نظام الديلفري الحالي.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2 sm:grid-cols-2">
              <div className="space-y-2"><Label>اسم المشروع *</Label><Input value={homeProjectForm.name} onChange={(e) => setHomeProjectForm((f) => ({ ...f, name: e.target.value }))} /></div>
              <div className="space-y-2"><Label>الرابط المختصر *</Label><Input placeholder="home-sweets" value={homeProjectForm.slug} onChange={(e) => setHomeProjectForm((f) => ({ ...f, slug: e.target.value }))} /></div>
              <div className="space-y-2"><Label>اسم المالك *</Label><Input value={homeProjectForm.owner_name} onChange={(e) => setHomeProjectForm((f) => ({ ...f, owner_name: e.target.value }))} /></div>
              <div className="space-y-2"><Label>بريد المالك *</Label><Input type="email" value={homeProjectForm.owner_email} onChange={(e) => setHomeProjectForm((f) => ({ ...f, owner_email: e.target.value }))} /></div>
              <div className="space-y-2"><Label>كلمة مرور المالك *</Label><Input type="password" value={homeProjectForm.owner_password} onChange={(e) => setHomeProjectForm((f) => ({ ...f, owner_password: e.target.value }))} /></div>
              <div className="space-y-2"><Label>رقم التواصل</Label><Input value={homeProjectForm.phone} onChange={(e) => setHomeProjectForm((f) => ({ ...f, phone: e.target.value }))} /></div>
              <div className="space-y-2"><Label>المدينة</Label><Input value={homeProjectForm.city} onChange={(e) => setHomeProjectForm((f) => ({ ...f, city: e.target.value }))} /></div>
              <div className="space-y-2"><Label>العنوان</Label><Input value={homeProjectForm.address} onChange={(e) => setHomeProjectForm((f) => ({ ...f, address: e.target.value }))} /></div>
            </div>
            {homeProjectError && <p className="text-sm text-destructive">{homeProjectError}</p>}
            <DialogFooter>
              <Button variant="outline" onClick={() => setHomeProjectOpen(false)}>إلغاء</Button>
              <Button onClick={() => void handleCreateHomeProject()} disabled={createHomeProject.isPending}>
                {createHomeProject.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                إنشاء الحساب
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={editUser !== null} onOpenChange={(open) => !open && setEditUser(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('dialog_edit_user')}</DialogTitle>
              <DialogDescription>{t('dialog_edit_user_desc')}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>{t('table_head_name')}</Label>
                <Input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>{t('label_email')}</Label>
                <Input type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditUser(null)}>{t('cancel')}</Button>
              <Button onClick={handleEdit} disabled={updateUser.isPending}>
                {updateUser.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('save_changes')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('dialog_delete_user')}</DialogTitle>
              <DialogDescription>{t('confirm_delete_user')}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteId(null)}>{t('cancel')}</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={deleteUser.isPending}>
                {deleteUser.isPending ? t('deleting') : t('delete')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
