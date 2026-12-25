import { useState, useEffect, useRef } from "react";
import { Plus, MessageSquare, AlertCircle, Send } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/store/auth";
import {
  useOwnerSupportTickets,
  useOwnerSupportTicket,
  useCreateOwnerSupportTicket,
  useReplyOwnerSupportTicket,
  useCloseOwnerSupportTicket,
} from "@/hooks/use-queries";
import { formatSupportMessageTime, formatSupportTicketDate, getEffectiveTimeZone, statusColor } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const priorityColors: Record<string, string> = {
  low: "bg-blue-100 text-blue-800",
  normal: "bg-gray-100 text-gray-800",
  high: "bg-orange-100 text-orange-800",
  urgent: "bg-red-100 text-red-800",
};

const ticketSchema = z.object({
  subject: z.string().min(1, "Subject is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().default("other"),
  priority: z.string().default("normal"),
});

type TicketForm = z.infer<typeof ticketSchema>;

export function OwnerSupportPage() {
  const restaurant = useAuthStore((s) => s.restaurant);
  const restaurantSlug = restaurant?.slug ?? "";
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const { t, locale } = useDirection();
  const timezone = getEffectiveTimeZone(restaurant?.timezone);
  const replyEndRef = useRef<HTMLDivElement>(null);

  const params: Record<string, string | number> = { page };
  if (statusFilter) params.status = statusFilter;
  if (searchQuery) params.search = searchQuery;

  const { data, isLoading, isError, error, refetch } = useOwnerSupportTickets(restaurantSlug, params);
  const { data: ticketDetail } = useOwnerSupportTicket(restaurantSlug, selectedTicketId ?? 0);
  const createTicket = useCreateOwnerSupportTicket(restaurantSlug);
  const replyTicket = useReplyOwnerSupportTicket(restaurantSlug);
  const closeTicket = useCloseOwnerSupportTicket(restaurantSlug);

  const form = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema) as never,
    defaultValues: { subject: "", description: "", category: "other", priority: "normal" },
  });

  useEffect(() => {
    if (replyEndRef.current) {
      replyEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [ticketDetail?.replies?.length]);

  const onCreate = async (formData: TicketForm) => {
    await createTicket.mutateAsync(formData);
    setCreateOpen(false);
    form.reset();
  };

  const onReply = async () => {
    if (!selectedTicketId || !replyMessage.trim()) return;
    await replyTicket.mutateAsync({ id: selectedTicketId, message: replyMessage.trim() });
    setReplyMessage("");
  };

  const onCloseTicket = async () => {
    if (!selectedTicketId) return;
    await closeTicket.mutateAsync(selectedTicketId);
    setSelectedTicketId(null);
  };

  const tickets = data?.data ?? [];
  const isClosed = ticketDetail?.status === "closed";

  return (
    <AppLayout title={t("nav_support")}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t("support_title")}</h2>
            <p className="text-sm text-muted-foreground">{t("support_subtitle")}</p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t("button_create_ticket")}
          </Button>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {getErrorMessage(error, t("error_load_tickets"))}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t("retry")}</Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            placeholder={`${t("ticket_number")}...`}
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="sm:w-64"
          />
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">{t("filter_all_status")}</option>
            <option value="open">{t("status_open")}</option>
            <option value="in_progress">{t("status_in_progress")}</option>
            <option value="waiting_for_owner">{t("status_waiting_for_owner")}</option>
            <option value="resolved">{t("status_resolved")}</option>
            <option value="closed">{t("status_closed")}</option>
          </Select>
        </div>

        <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div className="max-h-[600px] overflow-y-auto">
                {isLoading ? (
                  <div className="space-y-2 p-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full rounded-lg" />
                    ))}
                  </div>
                ) : tickets.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <MessageSquare className="h-12 w-12 text-muted-foreground/40" />
                    <p className="mt-3 text-sm font-medium">{t("empty_no_tickets")}</p>
                  </div>
                ) : (
                  tickets.map((ticket) => (
                    <button
                      key={ticket.id}
                      onClick={() => setSelectedTicketId(ticket.id)}
                      className={`w-full text-left border-b p-4 transition-colors hover:bg-muted/50 cursor-pointer ${
                        selectedTicketId === ticket.id ? "bg-muted/50" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono text-muted-foreground">{ticket.ticket_number}</span>
                            <Badge className={priorityColors[ticket.priority] ?? "bg-gray-100 text-gray-800"}>{t(`priority_${ticket.priority}` as any)}</Badge>
                          </div>
                          <p className="mt-1 truncate text-sm font-medium">{ticket.subject}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground whitespace-nowrap">
                            {formatSupportTicketDate(ticket.created_at, locale, timezone)}
                          </p>
                        </div>
                        <Badge className={statusColor(ticket.status)}>{t(`status_${ticket.status}` as any)}</Badge>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              {selectedTicketId && ticketDetail ? (
                <div className="flex h-[600px] flex-col">
                  <div className="border-b p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm text-muted-foreground">{ticketDetail.ticket_number}</span>
                          <Badge className={statusColor(ticketDetail.status)}>{t(`status_${ticketDetail.status}` as any)}</Badge>
                          <Badge className={priorityColors[ticketDetail.priority]}>{t(`priority_${ticketDetail.priority}` as any)}</Badge>
                        </div>
                        <h3 className="mt-1 text-lg font-semibold">{ticketDetail.subject}</h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t("category_label")}: {t(`category_${ticketDetail.category}` as any)} &middot; {formatSupportTicketDate(ticketDetail.created_at, locale, timezone)}
                        </p>
                      </div>
                      {!isClosed && (
                        <Button variant="outline" size="sm" onClick={onCloseTicket} disabled={closeTicket.isPending}>
                          {t("button_close_ticket")}
                        </Button>
                      )}
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{ticketDetail.description}</p>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {(ticketDetail.replies ?? []).map((reply) => {
                      const isOwner = !reply.is_staff_reply;
                      return (
                        <div key={reply.id} className={`flex gap-3 ${isOwner ? "flex-row-reverse" : ""}`}>
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarFallback className={`text-xs font-medium ${isOwner ? "bg-primary text-primary-foreground" : "bg-destructive/10 text-destructive"}`}>
                              {reply.user?.name?.charAt(0)?.toUpperCase() ?? "?"}
                            </AvatarFallback>
                          </Avatar>
                          <div className={`max-w-[75%] rounded-xl px-4 py-3 ${isOwner ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-medium">{reply.user?.name ?? "Unknown"}</span>
                              <Badge variant="outline" className={`text-[10px] ${isOwner ? "border-primary-foreground/30 text-primary-foreground" : ""}`}>
                                {isOwner ? t("sender_owner") : t("sender_admin")}
                              </Badge>
                            </div>
                            <p className="whitespace-pre-wrap text-sm">{reply.message}</p>
                            <p className={`mt-1 text-[10px] whitespace-nowrap ${isOwner ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                              {formatSupportMessageTime(reply.created_at, locale, timezone)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={replyEndRef} />
                  </div>

                  {!isClosed && (
                    <div className="border-t p-4">
                      <div className="flex gap-2">
                        <Textarea
                          value={replyMessage}
                          onChange={(e) => setReplyMessage(e.target.value)}
                          placeholder={t("label_reply_placeholder")}
                          className="min-h-[60px] resize-none"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              onReply();
                            }
                          }}
                        />
                        <Button
                          size="icon"
                          onClick={onReply}
                          disabled={!replyMessage.trim() || replyTicket.isPending}
                          className="shrink-0"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-[600px] flex-col items-center justify-center text-center">
                  <MessageSquare className="h-16 w-16 text-muted-foreground/20" />
                  <p className="mt-4 text-sm text-muted-foreground">
                    {tickets.length === 0 ? t("empty_no_tickets") : "Select a ticket to view"}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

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

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{t("dialog_create_ticket")}</DialogTitle>
              <DialogDescription>{t("dialog_create_ticket_desc_owner")}</DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onCreate)} className="space-y-4">
              <div className="space-y-2">
                <Label>{t("label_subject")} *</Label>
                <Input {...form.register("subject")} placeholder={t("placeholder_ticket_subject")} />
                {form.formState.errors.subject && <p className="text-xs text-destructive">{form.formState.errors.subject.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>{t("label_description")} *</Label>
                <Textarea {...form.register("description")} placeholder={t("placeholder_describe_issue")} />
                {form.formState.errors.description && <p className="text-xs text-destructive">{form.formState.errors.description.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("category_label")}</Label>
                  <Select {...form.register("category")}>
                    <option value="technical">{t("category_technical")}</option>
                    <option value="billing">{t("category_billing")}</option>
                    <option value="account">{t("category_account")}</option>
                    <option value="orders">{t("category_orders")}</option>
                    <option value="menu">{t("category_menu")}</option>
                    <option value="other">{t("category_other")}</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t("label_priority")}</Label>
                  <Select {...form.register("priority")}>
                    <option value="low">{t("priority_low")}</option>
                    <option value="normal">{t("priority_medium")}</option>
                    <option value="high">{t("priority_high")}</option>
                    <option value="urgent">{t("priority_urgent")}</option>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>{t("cancel")}</Button>
                <Button type="submit" disabled={createTicket.isPending}>
                  {createTicket.isPending ? t("creating") : t("button_create_ticket")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "response" in error) {
    const err = error as { response?: { data?: { message?: string } } };
    return err.response?.data?.message ?? fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}
