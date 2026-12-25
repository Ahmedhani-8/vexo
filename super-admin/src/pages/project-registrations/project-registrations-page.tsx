import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Search,
  Eye,
  Trash2,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Building2,
  User,
  MapPin,
  Mail,
  FileText,
  Clock,
  Sparkles,
  PlusCircle,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Store,
  ExternalLink,
} from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  useProjectRegistrations,
  useProjectRegistrationStats,
  useProjectRegistration,
  useUpdateProjectRegistrationStatus,
  useUpdateProjectRegistrationNotes,
  useLinkProjectRegistrationRestaurant,
  useDeleteProjectRegistration,
  useCreateRestaurant,
} from "@/hooks/use-queries";
import { formatDate } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import type { ProjectRegistration, ProjectRegistrationStatus } from "@/types";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProjectRegistrationsPage() {
  const { t, locale, timezone, isRTL: isRtl } = useDirection();
  const [searchParams, setSearchParams] = useSearchParams();

  // Filters & Pagination
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all");
  const [dateFilter, setDateFilter] = useState(searchParams.get("date") || "all");
  const [page, setPage] = useState(1);

  // Selected registration for Details modal
  const [selectedId, setSelectedId] = useState<number | null>(
    searchParams.get("id") ? Number(searchParams.get("id")) : null
  );

  // Deletion modal state
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // Create restaurant from request modal state
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [convertForm, setConvertForm] = useState({
    name: "",
    slug: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    country: "فلسطين",
    description: "",
    owner_name: "",
    owner_email: "",
    owner_password: "",
  });
  const [convertError, setConvertError] = useState<string | null>(null);
  const [convertSuccess, setConvertSuccess] = useState<string | null>(null);

  // Copy feedback state
  const [copiedType, setCopiedType] = useState<string | null>(null);

  // Internal admin notes state for currently viewed request
  const [adminNotesInput, setAdminNotesInput] = useState("");
  const [notesSavedAlert, setNotesSavedAlert] = useState(false);

  // Query parameters
  const queryParams: Record<string, string | number> = { page, per_page: 15 };
  if (search) queryParams.search = search;
  if (statusFilter !== "all") queryParams.status = statusFilter;
  if (dateFilter !== "all") queryParams.date = dateFilter;

  const { data: paginatedData, isLoading, refetch } = useProjectRegistrations(queryParams);
  const { data: stats } = useProjectRegistrationStats();
  const { data: activeRegistration } = useProjectRegistration(selectedId);

  const updateStatusMutation = useUpdateProjectRegistrationStatus();
  const updateNotesMutation = useUpdateProjectRegistrationNotes();
  const linkRestaurantMutation = useLinkProjectRegistrationRestaurant();
  const deleteMutation = useDeleteProjectRegistration();
  const createRestaurantMutation = useCreateRestaurant();

  // Keep adminNotesInput in sync when activeRegistration loads
  useEffect(() => {
    if (activeRegistration) {
      setAdminNotesInput(activeRegistration.admin_notes || "");
      setNotesSavedAlert(false);
    }
  }, [activeRegistration]);

  const handleOpenDetails = (id: number) => {
    setSelectedId(id);
    const newParams = new URLSearchParams(searchParams);
    newParams.set("id", String(id));
    setSearchParams(newParams);
  };

  const handleCloseDetails = () => {
    setSelectedId(null);
    const newParams = new URLSearchParams(searchParams);
    newParams.delete("id");
    setSearchParams(newParams);
  };

  const handleCopy = (text: string, type: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleCopyAllDetails = (item: ProjectRegistration) => {
    const text = [
      `رقم الطلب: ${item.reference_code}`,
      `اسم صاحب المشروع: ${item.full_name}`,
      `اسم المشروع: ${item.business_name}`,
      `نوع المشروع: ${item.business_type}`,
      `رقم الجوال: ${item.phone_country_code} ${item.phone}`,
      `رقم الواتساب: ${item.whatsapp_country_code} ${item.whatsapp}`,
      `المدينة: ${item.city}`,
      item.area ? `المنطقة / العنوان: ${item.area}` : null,
      item.email ? `البريد الإلكتروني: ${item.email}` : null,
      item.notes ? `ملاحظات: ${item.notes}` : null,
      `تاريخ التقديم: ${formatDate(item.created_at, locale, timezone)}`,
    ]
      .filter(Boolean)
      .join("\n");

    handleCopy(text, "all");
  };

  const handleSaveNotes = async () => {
    if (!selectedId) return;
    await updateNotesMutation.mutateAsync({ id: selectedId, notes: adminNotesInput.trim() || null });
    setNotesSavedAlert(true);
    setTimeout(() => setNotesSavedAlert(false), 2500);
  };

  const handleStatusChange = async (newStatus: ProjectRegistrationStatus) => {
    if (!selectedId) return;
    await updateStatusMutation.mutateAsync({ id: selectedId, status: newStatus });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    await deleteMutation.mutateAsync(deleteId);
    if (selectedId === deleteId) {
      handleCloseDetails();
    }
    setDeleteId(null);
  };

  // Open "Create Restaurant from Request" modal prefilled
  const openConvertToRestaurant = (item: ProjectRegistration) => {
    const cleanSlug = slugify(item.business_name) || `resto-${item.id}`;
    const defaultEmail = item.email || `${cleanSlug}@prestige-example.com`;
    setConvertForm({
      name: item.business_name,
      slug: cleanSlug,
      email: item.email || "",
      phone: `${item.phone_country_code}${item.phone}`,
      address: item.area || "",
      city: item.city || "",
      country: "فلسطين",
      description: item.notes ? `${item.business_type} - ${item.notes}` : item.business_type,
      owner_name: item.full_name,
      owner_email: defaultEmail,
      owner_password: "password123",
    });
    setConvertError(null);
    setConvertSuccess(null);
    setShowConvertModal(true);
  };

  const handleConvertRestaurant = async () => {
    if (!selectedId && !activeRegistration) return;
    setConvertError(null);
    setConvertSuccess(null);

    try {
      // 1. Create restaurant
      const created = await createRestaurantMutation.mutateAsync({
        name: convertForm.name,
        slug: convertForm.slug,
        email: convertForm.email || undefined,
        phone: convertForm.phone || undefined,
        address: convertForm.address || undefined,
        city: convertForm.city || undefined,
        country: convertForm.country || undefined,
        description: convertForm.description || undefined,
        owner_name: convertForm.owner_name,
        owner_email: convertForm.owner_email,
        owner_password: convertForm.owner_password,
      });

      // 2. Link registration to restaurant and mark approved
      const targetId = activeRegistration?.id || selectedId!;
      await linkRestaurantMutation.mutateAsync({
        id: targetId,
        restaurantId: created.id,
      });

      setConvertSuccess(isRtl ? "تم إنشاء المطعم وربطه بالطلب بنجاح!" : "Restaurant created and linked successfully!");
      setTimeout(() => {
        setShowConvertModal(false);
      }, 1500);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      if (axiosErr.response?.data?.errors) {
        const first = Object.values(axiosErr.response.data.errors)[0]?.[0];
        setConvertError(first || axiosErr.response.data.message || (isRtl ? "فشل إنشاء المطعم" : "Failed to create restaurant"));
      } else {
        setConvertError(axiosErr.response?.data?.message || (isRtl ? "فشل إنشاء المطعم، يرجى مراجعة البيانات" : "Failed to create restaurant"));
      }
    }
  };

  const getStatusBadge = (status: ProjectRegistrationStatus) => {
    switch (status) {
      case "new":
        return <Badge className="bg-blue-500/15 text-blue-500 border border-blue-500/30 font-semibold">{t("status_new")}</Badge>;
      case "under_review":
        return <Badge className="bg-amber-500/15 text-amber-500 border border-amber-500/30 font-semibold">{t("status_under_review")}</Badge>;
      case "contacted":
        return <Badge className="bg-purple-500/15 text-purple-500 border border-purple-500/30 font-semibold">{t("status_contacted")}</Badge>;
      case "approved":
        return <Badge className="bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-semibold">{t("status_approved")}</Badge>;
      case "rejected":
        return <Badge className="bg-rose-500/15 text-rose-500 border border-rose-500/30 font-semibold">{t("status_rejected")}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <AppLayout title={t("join_requests_title")}>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              <span>{t("join_requests_title")}</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {t("join_requests_subtitle")}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="rounded-xl self-start sm:self-auto gap-2"
          >
            <Clock className="h-4 w-4" />
            <span>{isRtl ? "تحديث البيانات" : "Refresh"}</span>
          </Button>
        </div>

        {/* Top 5 Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
          <Card className="rounded-2xl border bg-card/60 shadow-sm backdrop-blur-sm">
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-semibold text-muted-foreground">{t("stat_total_requests")}</p>
              <p className="text-2xl sm:text-3xl font-black mt-2 text-foreground">
                {stats?.total ?? 0}
              </p>
              <div className="mt-2 text-[11px] text-muted-foreground">
                {stats?.unreviewed ?? 0} {t("stat_unreviewed")}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-blue-500/30 bg-blue-500/5 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-blue-500">{t("stat_new_requests")}</p>
                <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
              </div>
              <p className="text-2xl sm:text-3xl font-black mt-2 text-blue-500">
                {stats?.new ?? 0}
              </p>
              <div className="mt-2 text-[11px] text-muted-foreground">
                {isRtl ? "بانتظار المراجعة" : "Awaiting review"}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-amber-500/30 bg-amber-500/5 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-semibold text-amber-500">{t("stat_under_review_requests")}</p>
              <p className="text-2xl sm:text-3xl font-black mt-2 text-amber-500">
                {stats?.under_review ?? 0}
              </p>
              <div className="mt-2 text-[11px] text-muted-foreground">
                {isRtl ? "قيد الدراسة" : "In progress"}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-semibold text-emerald-500">{t("stat_approved_requests")}</p>
              <p className="text-2xl sm:text-3xl font-black mt-2 text-emerald-500">
                {stats?.approved ?? 0}
              </p>
              <div className="mt-2 text-[11px] text-muted-foreground">
                {isRtl ? "مشاريع معتمدة" : "Converted"}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-rose-500/30 bg-rose-500/5 shadow-sm col-span-2 lg:col-span-1">
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-semibold text-rose-500">{t("stat_rejected_requests")}</p>
              <p className="text-2xl sm:text-3xl font-black mt-2 text-rose-500">
                {stats?.rejected ?? 0}
              </p>
              <div className="mt-2 text-[11px] text-muted-foreground">
                {isRtl ? "غير مناسبة" : "Declined"}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters Bar */}
        <Card className="rounded-2xl border bg-card/60 shadow-sm p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <div className="relative sm:col-span-2 lg:col-span-2">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={isRtl ? "البحث بالاسم، المشروع، الجوال، رقم الطلب..." : "Search by applicant, project, phone, code..."}
                className="ps-9 h-10 rounded-xl"
              />
            </div>

            <div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">{isRtl ? "جميع الحالات" : "All Statuses"}</option>
                <option value="new">{t("status_new")}</option>
                <option value="under_review">{t("status_under_review")}</option>
                <option value="contacted">{t("status_contacted")}</option>
                <option value="approved">{t("status_approved")}</option>
                <option value="rejected">{t("status_rejected")}</option>
              </select>
            </div>

            <div>
              <select
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">{isRtl ? "كافة التواريخ" : "All Dates"}</option>
                <option value="today">{isRtl ? "اليوم" : "Today"}</option>
                <option value="yesterday">{isRtl ? "أمس" : "Yesterday"}</option>
                <option value="week">{isRtl ? "آخر 7 أيام" : "Last 7 Days"}</option>
                <option value="month">{isRtl ? "آخر 30 يوم" : "Last 30 Days"}</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Requests Table */}
        <Card className="rounded-2xl border bg-card/60 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="font-bold">{t("request_number")}</TableHead>
                    <TableHead className="font-bold">{t("applicant_name")}</TableHead>
                    <TableHead className="font-bold">{t("business_name_label")}</TableHead>
                    <TableHead className="font-bold">{t("business_type_label")}</TableHead>
                    <TableHead className="font-bold">{t("join_request_mobile")}</TableHead>
                    <TableHead className="font-bold">{t("submission_date")}</TableHead>
                    <TableHead className="font-bold">{t("request_status")}</TableHead>
                    <TableHead className="font-bold text-center">{t("request_actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && (
                    <TableRow>
                      <TableCell colSpan={8} className="py-12 text-center text-muted-foreground">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                        <span>{isRtl ? "جاري تحميل الطلبات..." : "Loading requests..."}</span>
                      </TableCell>
                    </TableRow>
                  )}

                  {!isLoading && (paginatedData?.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="py-12 text-center text-muted-foreground">
                        <Sparkles className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                        <p className="font-bold text-base text-foreground">
                          {isRtl ? "لا توجد طلبات انضمام مطابقة" : "No join requests found"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {isRtl ? "ستظهر الطلبات الجديدة هنا فور تقديمها من صفحة تسجيل الدخول" : "New requests will appear here once submitted from the login page"}
                        </p>
                      </TableCell>
                    </TableRow>
                  )}

                  {!isLoading &&
                    (paginatedData?.data ?? []).map((item) => {
                      const isUnreviewed = !item.reviewed_at;
                      return (
                        <TableRow
                          key={item.id}
                          className={`transition-colors cursor-pointer hover:bg-muted/30 ${
                            isUnreviewed ? "bg-primary/5 font-medium" : ""
                          }`}
                          onClick={() => handleOpenDetails(item.id)}
                        >
                          <TableCell className="font-mono text-xs font-bold text-primary">
                            <div className="flex items-center gap-2">
                              {isUnreviewed && (
                                <span className="h-2 w-2 rounded-full bg-primary ring-2 ring-background animate-pulse" />
                              )}
                              <span>{item.reference_code}</span>
                            </div>
                          </TableCell>

                          <TableCell className="font-bold text-foreground">
                            {item.full_name}
                          </TableCell>

                          <TableCell>
                            <span className="font-semibold text-foreground">{item.business_name}</span>
                            <span className="block text-xs text-muted-foreground">{item.city}</span>
                          </TableCell>

                          <TableCell>
                            <Badge variant="outline" className="font-normal rounded-lg text-xs">
                              {item.business_type}
                            </Badge>
                          </TableCell>

                          <TableCell dir="ltr" className="text-xs font-mono">
                            {item.phone_country_code} {item.phone}
                          </TableCell>

                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDate(item.created_at, locale, timezone)}
                          </TableCell>

                          <TableCell>
                            {getStatusBadge(item.status)}
                          </TableCell>

                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenDetails(item.id)}
                                className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                                title={t("view_request")}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>

                              <a
                                href={item.whatsapp_url || `https://wa.me/${item.whatsapp_country_code.replace(/\D+/g, "")}${item.whatsapp.replace(/\D+/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-500 hover:bg-emerald-500/10 transition"
                                title={t("action_whatsapp")}
                              >
                                <MessageCircle className="h-4 w-4" />
                              </a>

                              <a
                                href={`tel:${item.phone_country_code}${item.phone}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-500 hover:bg-blue-500/10 transition"
                                title={t("action_call")}
                              >
                                <Phone className="h-4 w-4" />
                              </a>

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteId(item.id)}
                                className="h-8 w-8 p-0 rounded-lg text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"
                                title={t("action_delete_request")}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Pagination */}
        {paginatedData?.meta && paginatedData.meta.last_page > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {isRtl
                ? `عرض ${paginatedData.meta.from ?? 0} إلى ${paginatedData.meta.to ?? 0} من أصل ${paginatedData.meta.total} طلب`
                : `Showing ${paginatedData.meta.from ?? 0} to ${paginatedData.meta.to ?? 0} of ${paginatedData.meta.total} requests`}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-xl"
              >
                {isRtl ? "السابق" : "Previous"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= paginatedData.meta.last_page}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl"
              >
                {isRtl ? "التالي" : "Next"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Request Details Dialog */}
      <Dialog open={selectedId !== null} onOpenChange={(open) => !open && handleCloseDetails()}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-7 rounded-3xl border shadow-2xl">
          {activeRegistration ? (
            <div className="space-y-6">
              {/* Header */}
              <DialogHeader className="space-y-1 text-start border-b pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div>
                      <DialogTitle className="text-xl font-black">
                        {activeRegistration.business_name}
                      </DialogTitle>
                      <p className="text-xs font-mono text-primary font-bold">
                        {activeRegistration.reference_code}
                      </p>
                    </div>
                  </div>

                  <div>
                    {getStatusBadge(activeRegistration.status)}
                  </div>
                </div>
              </DialogHeader>

              {/* Quick Actions Strip */}
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-muted/40 border">
                <a
                  href={`tel:${activeRegistration.phone_country_code}${activeRegistration.phone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 text-xs font-bold transition"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>{t("action_call")}</span>
                </a>

                <a
                  href={activeRegistration.whatsapp_url || `https://wa.me/${activeRegistration.whatsapp_country_code.replace(/\D+/g, "")}${activeRegistration.whatsapp.replace(/\D+/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 text-xs font-bold transition"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{t("action_whatsapp")}</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleCopy(`${activeRegistration.phone_country_code} ${activeRegistration.phone}`, "phone")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background border hover:bg-muted text-xs font-semibold transition"
                >
                  {copiedType === "phone" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedType === "phone" ? t("action_copied") : t("action_copy_phone")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyAllDetails(activeRegistration)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background border hover:bg-muted text-xs font-semibold transition"
                >
                  {copiedType === "all" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedType === "all" ? t("action_copied") : t("action_copy_details")}</span>
                </button>
              </div>

              {/* 2-Column Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1 p-3 rounded-xl border bg-card/40">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <User className="h-3.5 w-3.5 text-primary" />
                    <span>{t("join_request_full_name")}</span>
                  </span>
                  <p className="font-bold text-foreground">{activeRegistration.full_name}</p>
                </div>

                <div className="space-y-1 p-3 rounded-xl border bg-card/40">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-primary" />
                    <span>{t("join_request_business_name")}</span>
                  </span>
                  <p className="font-bold text-foreground">{activeRegistration.business_name}</p>
                </div>

                <div className="space-y-1 p-3 rounded-xl border bg-card/40">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-primary" />
                    <span>{t("join_request_mobile")}</span>
                  </span>
                  <p dir="ltr" className="font-bold font-mono text-start">
                    {activeRegistration.phone_country_code} {activeRegistration.phone}
                  </p>
                </div>

                <div className="space-y-1 p-3 rounded-xl border bg-card/40">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{t("join_request_whatsapp")}</span>
                  </span>
                  <p dir="ltr" className="font-bold font-mono text-start text-emerald-600">
                    {activeRegistration.whatsapp_country_code} {activeRegistration.whatsapp}
                  </p>
                </div>

                <div className="space-y-1 p-3 rounded-xl border bg-card/40">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{t("join_request_business_type")}</span>
                  </span>
                  <p className="font-bold text-foreground">{activeRegistration.business_type}</p>
                </div>

                <div className="space-y-1 p-3 rounded-xl border bg-card/40">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{t("join_request_city")}</span>
                  </span>
                  <p className="font-bold text-foreground">{activeRegistration.city}</p>
                </div>

                <div className="space-y-1 p-3 rounded-xl border bg-card/40">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{t("join_request_area")}</span>
                  </span>
                  <p className="font-semibold text-foreground">
                    {activeRegistration.area || (isRtl ? "غير محدد" : "Not specified")}
                  </p>
                </div>

                <div className="space-y-1 p-3 rounded-xl border bg-card/40">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{t("join_request_email")}</span>
                  </span>
                  <p className="font-semibold text-foreground">
                    {activeRegistration.email || (isRtl ? "غير محدد" : "Not specified")}
                  </p>
                </div>
              </div>

              {/* Full Width Notes */}
              {activeRegistration.notes && (
                <div className="p-3.5 rounded-xl border bg-card/40 space-y-1 text-sm">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{t("join_request_notes")}</span>
                  </span>
                  <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                    {activeRegistration.notes}
                  </p>
                </div>
              )}

              {/* Date & Linked Restaurant */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground border-y py-3">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{t("submission_date")}: {formatDate(activeRegistration.created_at, locale, timezone)}</span>
                </span>

                {activeRegistration.restaurant ? (
                  <Link
                    to="/admin/restaurants"
                    className="inline-flex items-center gap-1 text-primary font-bold hover:underline"
                  >
                    <Store className="h-3.5 w-3.5" />
                    <span>{isRtl ? "المطعم المرتبط: " : "Linked Restaurant: "}{activeRegistration.restaurant.name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                ) : (
                  <span className="text-muted-foreground">
                    {isRtl ? "لم يتم ربط مطعم بعد" : "No restaurant linked yet"}
                  </span>
                )}
              </div>

              {/* Status Change Strip */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground">
                  {t("action_change_status")}
                </Label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={activeRegistration.status === "new" ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleStatusChange("new")}
                    className="rounded-xl text-xs"
                  >
                    {t("status_new")}
                  </Button>
                  <Button
                    type="button"
                    variant={activeRegistration.status === "under_review" ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleStatusChange("under_review")}
                    className="rounded-xl text-xs"
                  >
                    {t("status_under_review")}
                  </Button>
                  <Button
                    type="button"
                    variant={activeRegistration.status === "contacted" ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleStatusChange("contacted")}
                    className="rounded-xl text-xs"
                  >
                    {t("status_contacted")}
                  </Button>
                  <Button
                    type="button"
                    variant={activeRegistration.status === "approved" ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleStatusChange("approved")}
                    className="rounded-xl text-xs text-emerald-600"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 me-1" />
                    {t("status_approved")}
                  </Button>
                  <Button
                    type="button"
                    variant={activeRegistration.status === "rejected" ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleStatusChange("rejected")}
                    className="rounded-xl text-xs text-rose-600"
                  >
                    <XCircle className="h-3.5 w-3.5 me-1" />
                    {t("status_rejected")}
                  </Button>
                </div>
              </div>

              {/* Internal Admin Notes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="admin_notes" className="text-xs font-bold text-foreground">
                    {t("action_admin_notes")}
                  </Label>
                  {notesSavedAlert && (
                    <span className="text-xs font-semibold text-emerald-500 flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" />
                      {t("admin_notes_saved")}
                    </span>
                  )}
                </div>
                <Textarea
                  id="admin_notes"
                  rows={2}
                  value={adminNotesInput}
                  onChange={(e) => setAdminNotesInput(e.target.value)}
                  placeholder={isRtl ? "ملاحظات داخلية للإدارة (لا تظهر لمقدم الطلب)..." : "Internal notes for admins only..."}
                  className="rounded-xl resize-none text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSaveNotes}
                  className="rounded-xl text-xs"
                >
                  {t("save_admin_notes")}
                </Button>
              </div>

              {/* Convert to Restaurant Button */}
              <div className="pt-2 border-t flex flex-col sm:flex-row gap-2.5 justify-between">
                <Button
                  type="button"
                  onClick={() => openConvertToRestaurant(activeRegistration)}
                  className="rounded-xl font-bold gap-2 shadow-md"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>{t("action_create_restaurant")}</span>
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteId(activeRegistration.id)}
                  className="rounded-xl gap-1.5 self-start sm:self-auto"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>{t("action_delete_request")}</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Convert to Restaurant Modal */}
      <Dialog open={showConvertModal} onOpenChange={setShowConvertModal}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto p-6 rounded-3xl border shadow-2xl">
          <DialogHeader className="text-start space-y-1">
            <DialogTitle className="text-xl font-black flex items-center gap-2">
              <Store className="h-5 w-5 text-primary" />
              <span>{t("action_create_restaurant")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {isRtl
                ? "تم ملء البيانات تلقائياً من طلب الانضمام. راجعها ثم اضغط إنشاء."
                : "Fields prefilled from the join request. Review and submit."}
            </DialogDescription>
          </DialogHeader>

          {convertError && (
            <Alert variant="destructive" className="my-2 rounded-2xl">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{convertError}</AlertDescription>
            </Alert>
          )}

          {convertSuccess && (
            <Alert className="my-2 rounded-2xl border-emerald-500/30 bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>{convertSuccess}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "اسم المطعم *" : "Restaurant Name *"}</Label>
                <Input
                  value={convertForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setConvertForm((f) => ({
                      ...f,
                      name,
                      slug: f.slug === slugify(f.name) || f.slug === "" ? slugify(name) : f.slug,
                    }));
                  }}
                  className="rounded-xl h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "المعرف (Slug) *" : "Slug *"}</Label>
                <Input
                  value={convertForm.slug}
                  onChange={(e) => setConvertForm((f) => ({ ...f, slug: e.target.value }))}
                  className="rounded-xl h-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "هاتف المطعم" : "Phone"}</Label>
                <Input
                  value={convertForm.phone}
                  onChange={(e) => setConvertForm((f) => ({ ...f, phone: e.target.value }))}
                  className="rounded-xl h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isRtl ? "المدينة" : "City"}</Label>
                <Input
                  value={convertForm.city}
                  onChange={(e) => setConvertForm((f) => ({ ...f, city: e.target.value }))}
                  className="rounded-xl h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">{isRtl ? "العنوان" : "Address"}</Label>
              <Input
                value={convertForm.address}
                onChange={(e) => setConvertForm((f) => ({ ...f, address: e.target.value }))}
                className="rounded-xl h-10"
              />
            </div>

            <div className="border-t pt-3">
              <p className="text-xs font-bold text-foreground mb-3">
                {isRtl ? "حساب مالك المطعم" : "Owner Account Details"}
              </p>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{isRtl ? "اسم المالك *" : "Owner Name *"}</Label>
                  <Input
                    value={convertForm.owner_name}
                    onChange={(e) => setConvertForm((f) => ({ ...f, owner_name: e.target.value }))}
                    className="rounded-xl h-10"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">{isRtl ? "بريد المالك *" : "Owner Email *"}</Label>
                    <Input
                      type="email"
                      value={convertForm.owner_email}
                      onChange={(e) => setConvertForm((f) => ({ ...f, owner_email: e.target.value }))}
                      className="rounded-xl h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">{isRtl ? "كلمة المرور *" : "Password *"}</Label>
                    <Input
                      type="password"
                      value={convertForm.owner_password}
                      onChange={(e) => setConvertForm((f) => ({ ...f, owner_password: e.target.value }))}
                      className="rounded-xl h-10"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowConvertModal(false)}
              className="rounded-xl"
            >
              {isRtl ? "إلغاء" : "Cancel"}
            </Button>
            <Button
              type="button"
              onClick={handleConvertRestaurant}
              disabled={createRestaurantMutation.isPending || linkRestaurantMutation.isPending}
              className="rounded-xl font-bold"
            >
              {createRestaurantMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin me-2" />
                  <span>{isRtl ? "جاري الإنشاء..." : "Creating..."}</span>
                </>
              ) : (
                <span>{isRtl ? "إنشاء وتفعيل المطعم" : "Create Restaurant"}</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="max-w-md rounded-3xl border shadow-2xl p-6">
          <DialogHeader className="text-start space-y-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
              <Trash2 className="h-6 w-6" />
            </div>
            <DialogTitle className="text-lg font-bold">
              {t("delete_request_confirm_title")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {t("delete_request_confirm_desc")}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteId(null)}
              className="rounded-xl"
            >
              {isRtl ? "إلغاء" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
              className="rounded-xl font-bold"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>{t("action_delete_request")}</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
