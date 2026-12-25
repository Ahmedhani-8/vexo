import { useState, useMemo, useEffect } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Search,
  Loader2,
  Pencil,
  Trash2,
  QrCode,
  Download,
  CheckSquare,
  Square,
  Users,
  Armchair,
  DoorOpen,
  CircleOff,
  RefreshCw,
  Copy,
  ExternalLink,
  Check,
} from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Select } from "@/components/ui/select";
import {
  useOwnerTables as useTables,
  useCreateOwnerTable as useCreateTable,
  useUpdateOwnerTable as useUpdateTable,
  useDeleteOwnerTable as useDeleteTable,
  useGenerateOwnerQr as useGenerateQr,
  useUpdateOwnerTableStatus as useUpdateTableStatus,
  useBulkOwnerQr as useBulkQr,
} from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
import { useDirection } from "@/providers/display-provider";
import { getErrorMessage } from "@/lib/utils";

const PER_PAGE = 15;

const schema = z.object({
  table_number: z.coerce.number().min(1, "Table number is required"),
  name: z.string().optional().nullable(),
  capacity: z.coerce.number().min(1).optional().nullable(),
  zone: z.string().optional().nullable(),
  is_active: z.boolean().optional(),
});

type Form = z.infer<typeof schema>;

const STATUS_BADGE: Record<string, "success" | "warning" | "secondary"> = {
  available: "success",
  occupied: "warning",
  disabled: "secondary",
};

const STATUS_ICON: Record<string, typeof Armchair> = {
  available: DoorOpen,
  occupied: Armchair,
  disabled: CircleOff,
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function OwnerTablesPage() {
  const { t } = useDirection();
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [zoneFilter, setZoneFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [qrDialog, setQrDialog] = useState<{
    url: string;
    token: string;
    public_url: string | null;
    table_number: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    setPage(1);
    setSelectedIds(new Set());
  }, [search]);

  const { data, isLoading, refetch, isFetching } = useTables(slug, {
    search,
    page,
    per_page: PER_PAGE,
  });
  const createMutation = useCreateTable(slug);
  const updateMutation = useUpdateTable(slug);
  const deleteMutation = useDeleteTable(slug);
  const generateQr = useGenerateQr(slug);
  const updateStatus = useUpdateTableStatus(slug);
  const bulkQr = useBulkQr(slug);

  const form = useForm<Form>({
    resolver: zodResolver(schema) as Resolver<Form>,
    defaultValues: {
      table_number: 1,
      name: "",
      capacity: null,
      zone: "",
      is_active: true,
    },
  });

  const tables = useMemo(() => {
    const all = data?.data ?? [];
    let result = all;
    if (zoneFilter !== "all") {
      result = result.filter((t) => (t.zone ?? "") === zoneFilter);
    }
    if (statusFilter !== "all") {
      result = result.filter((t) => t.status === statusFilter);
    }
    return result;
  }, [data?.data, zoneFilter, statusFilter]);

  const statusCounts = useMemo(() => {
    const all = data?.data ?? [];
    return {
      available: all.filter((t) => t.status === "available").length,
      occupied: all.filter((t) => t.status === "occupied").length,
      disabled: all.filter((t) => t.status === "disabled").length,
      total: all.length,
    };
  }, [data?.data]);

  const uniqueZones = useMemo(() => {
    const all = data?.data ?? [];
    const zones = new Set<string>();
    all.forEach((t) => {
      if (t.zone) zones.add(t.zone);
    });
    return Array.from(zones).sort();
  }, [data?.data]);

  const openCreate = () => {
    setEditingId(null);
    form.reset({
      table_number: 1,
      name: "",
      capacity: null,
      zone: "",
      is_active: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (t: {
    id: number;
    table_number: number;
    name: string | null;
    capacity: number | null;
    zone: string | null;
    is_active: boolean;
  }) => {
    setEditingId(t.id);
    form.reset({
      table_number: t.table_number,
      name: t.name ?? "",
      capacity: t.capacity,
      zone: t.zone ?? "",
      is_active: t.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = async (formData: Form) => {
    if (!slug) return;
    const payload: Record<string, unknown> = {
      table_number: formData.table_number,
      name: formData.name || null,
      capacity: formData.capacity || null,
      zone: formData.zone || null,
      is_active: formData.is_active,
    };
    if (editingId) {
      await updateMutation.mutateAsync({ id: editingId, data: payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
    setDialogOpen(false);
  };

  const handleDelete = async () => {
    if (!slug || !deleteId) return;
    await deleteMutation.mutateAsync(deleteId);
    setDeleteId(null);
    if (tables.length === 1 && page > 1) {
      setPage(page - 1);
    }
  };

  const handleGenerateQr = async (id: number) => {
    if (!slug) return;
    const table = tables.find((t) => t.id === id);
    if (table?.qr_code_url) {
      if (!window.confirm("Regenerating will invalidate the existing QR code. Continue?")) return;
    }
    const result = await generateQr.mutateAsync(id);
    setQrDialog({
      url: result.qr_code_url ?? "",
      token: result.qr_token,
      public_url: result.public_url,
      table_number: result.table_number,
    });
  };

  const handleDownloadQr = async () => {
    if (!qrDialog?.url) return;
    try {
      const resp = await fetch(qrDialog.url);
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `qr-${qrDialog.token}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      window.open(qrDialog.url, "_blank");
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const handleCopyLink = async () => {
    if (!qrDialog?.public_url) return;
    try {
      await navigator.clipboard.writeText(qrDialog.public_url);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = qrDialog.public_url!;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    showToast("QR link copied successfully");
  };

  const handleOpenMenu = () => {
    if (!qrDialog?.public_url) return;
    window.open(qrDialog.public_url, "_blank");
  };

  const handleToggleStatus = async (id: number, currentStatus: string) => {
    if (!slug) return;
    const cycle: Record<string, string> = { available: "occupied", occupied: "disabled", disabled: "available" };
    const nextStatus = cycle[currentStatus] ?? "available";
    await updateStatus.mutateAsync({ id, status: nextStatus });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === tables.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(tables.map((t) => t.id)));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleBulkDownload = async () => {
    if (!slug || selectedIds.size === 0) return;
    const blob = await bulkQr.mutateAsync(Array.from(selectedIds));
    downloadBlob(blob, `${slug}-tables-qr.zip`);
  };

  const loading = createMutation.isPending || updateMutation.isPending;
  const allSelected = tables.length > 0 && selectedIds.size === tables.length;

  return (
    <AppLayout title={t('tables_title')}>
      <div className="space-y-6">
        {/* Status Summary */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Card
            className={`cursor-pointer transition-colors hover:border-primary/50 ${statusFilter === "all" ? "border-primary" : ""}`}
            onClick={() => setStatusFilter("all")}
          >
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                <Users className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">{statusCounts.total}</p>
                <p className="text-xs text-muted-foreground">{t('total')}</p>
              </div>
            </CardContent>
          </Card>
          <Card
            className={`cursor-pointer transition-colors hover:border-emerald-500/50 ${statusFilter === "available" ? "border-emerald-500" : ""}`}
            onClick={() =>
              setStatusFilter(statusFilter === "available" ? "all" : "available")
            }
          >
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
                <DoorOpen className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-600">
                  {statusCounts.available}
                </p>
                <p className="text-xs text-muted-foreground">Available</p>
              </div>
            </CardContent>
          </Card>
          <Card
            className={`cursor-pointer transition-colors hover:border-amber-500/50 ${statusFilter === "occupied" ? "border-amber-500" : ""}`}
            onClick={() =>
              setStatusFilter(statusFilter === "occupied" ? "all" : "occupied")
            }
          >
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
                <Armchair className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-600">
                  {statusCounts.occupied}
                </p>
                <p className="text-xs text-muted-foreground">Occupied</p>
              </div>
            </CardContent>
          </Card>
          <Card
            className={`cursor-pointer transition-colors hover:border-secondary/50 ${statusFilter === "disabled" ? "border-secondary" : ""}`}
            onClick={() =>
              setStatusFilter(
                statusFilter === "disabled" ? "all" : "disabled",
              )
            }
          >
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/50">
                <CircleOff className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {statusCounts.disabled}
                </p>
                <p className="text-xs text-muted-foreground">{t('disabled')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search tables..."
                className="ps-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="w-40"
            >
              <option value="all">All Zones</option>
              {uniqueZones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </Select>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => refetch()}
              disabled={isFetching}
              title="Refresh"
            >
              <RefreshCw
                className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {selectedIds.size > 0 && (
              <Button variant="outline" onClick={handleBulkDownload} disabled={bulkQr.isPending}>
                {bulkQr.isPending ? (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="me-2 h-4 w-4" />
                )}
                Download QR ({selectedIds.size})
              </Button>
            )}
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Table
            </Button>
          </div>
        </div>

        {/* Table List */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <button onClick={toggleSelectAll} className="flex items-center">
                      {allSelected ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                  </TableHead>
                  <TableHead>#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Zone</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>QR</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Skeleton className="h-4 w-4" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-8" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-24" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-16" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-8" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-5 w-20 rounded-full" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-12" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : tables.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-32 text-center text-muted-foreground"
                    >
                      {search || zoneFilter !== "all" || statusFilter !== "all"
                        ? "No tables match your filters."
                        : "No tables yet. Add your first!"}
                    </TableCell>
                  </TableRow>
                ) : (
                  tables.map((t) => {
                    const StatusIcon = STATUS_ICON[t.status] ?? Armchair;
                    return (
                      <TableRow
                        key={t.id}
                        className={
                          selectedIds.has(t.id) ? "bg-muted/50" : undefined
                        }
                      >
                        <TableCell>
                          <button
                            onClick={() => toggleSelect(t.id)}
                            className="flex items-center"
                          >
                            {selectedIds.has(t.id) ? (
                              <CheckSquare className="h-4 w-4" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>
                        </TableCell>
                        <TableCell className="font-mono font-medium">
                          {t.table_number}
                        </TableCell>
                        <TableCell>{t.name ?? "\u2014"}</TableCell>
                        <TableCell>
                          {t.zone ? (
                            <Badge variant="outline">{t.zone}</Badge>
                          ) : (
                            "\u2014"
                          )}
                        </TableCell>
                        <TableCell>{t.capacity ?? "\u2014"}</TableCell>
                        <TableCell>
                          <button
                            onClick={() => handleToggleStatus(t.id, t.status)}
                            disabled={updateStatus.isPending}
                            title="Click to toggle status"
                            className="cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Badge variant={STATUS_BADGE[t.status] ?? "secondary"}>
                              <StatusIcon className="me-1 h-3 w-3" />
                              {t.status.charAt(0).toUpperCase() + t.status.slice(1)}
                            </Badge>
                          </button>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleGenerateQr(t.id)}
                            disabled={generateQr.isPending}
                          >
                            <QrCode className="h-4 w-4" />
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEdit(t)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => setDeleteId(t.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Pagination meta={data?.meta ?? null} onPageChange={setPage} />

        {/* Create / Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Edit Table" : t('button_create_table')}
              </DialogTitle>
              <DialogDescription>
                {editingId
                  ? "Update table details."
                  : "Add a new table to your restaurant."}
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Table Number</Label>
                  <Input
                    type="number"
                    {...form.register("table_number")}
                    min={1}
                  />
                  {form.formState.errors.table_number && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.table_number.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Capacity</Label>
                  <Input
                    type="number"
                    {...form.register("capacity")}
                    min={1}
                    placeholder="Optional"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  {...form.register("name")}
                  placeholder="e.g. Window Seat"
                />
              </div>
              <div className="space-y-2">
                <Label>Zone</Label>
                <Input
                  {...form.register("zone")}
                  placeholder="e.g. Indoor, Patio, VIP"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  className="h-4 w-4 rounded"
                  {...form.register("is_active")}
                />
                <Label htmlFor="is_active" className="font-normal cursor-pointer">
                  {t('active')}
                </Label>
              </div>
              {(createMutation.isError || updateMutation.isError) && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {getErrorMessage(
                      createMutation.error ?? updateMutation.error,
                      "Failed to save.",
                    )}
                  </AlertDescription>
                </Alert>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  {t('cancel')}
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? t('save_changes') : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Table</DialogTitle>
              <DialogDescription>
                Are you sure? This will delete the table and its QR code.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteId(null)}>
                {t('cancel')}
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                )}
                {t('delete')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* QR Dialog */}
        <Dialog open={!!qrDialog} onOpenChange={() => { setQrDialog(null); setToast(null); }}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Table QR Code</DialogTitle>
              <DialogDescription>
                Table {qrDialog?.table_number ? `#${qrDialog.table_number}` : ""} — Scan or share this QR code for customer access.
              </DialogDescription>
            </DialogHeader>
            {qrDialog?.url ? (
              <div className="flex flex-col items-center gap-4 py-4">
                <img
                  src={qrDialog.url}
                  alt="QR Code"
                  className="h-48 w-48 rounded-lg border"
                />

                {qrDialog.public_url && (
                  <div className="w-full space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Customer Link</p>
                    <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2">
                      <code className="flex-1 truncate text-xs text-foreground">
                        {qrDialog.public_url}
                      </code>
                    </div>
                  </div>
                )}

                <div className="flex w-full flex-col gap-2">
                  <Button variant="outline" onClick={handleCopyLink}>
                    {toast ? <Check className="me-2 h-4 w-4 text-emerald-600" /> : <Copy className="me-2 h-4 w-4" />}
                    {toast ?? "Copy Link"}
                  </Button>
                  <Button variant="outline" onClick={handleOpenMenu}>
                    <ExternalLink className="me-2 h-4 w-4" />
                    Open Customer Menu
                  </Button>
                  <Button variant="outline" onClick={handleDownloadQr}>
                    <Download className="me-2 h-4 w-4" />
                    Download QR
                  </Button>
                </div>
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No QR code generated yet. Click the QR button on a table to
                generate one.
              </p>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
