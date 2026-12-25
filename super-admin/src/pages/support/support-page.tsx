import { Fragment, useState } from "react";
import { Plus, AlertCircle, CheckCircle, XCircle, ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useSupportTickets,
  useSupportTicket,
  useCreateTicket,
  useResolveTicket,
  useCloseTicket,
  useReplyTicket,
  useRestaurants,
} from "@/hooks/use-queries";
import { formatSupportMessageTime, formatSupportTicketDate, statusColor } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const ticketSchema = z.object({
  subject: z.string().min(1, "Subject is required"),
  description: z.string().min(1, "Description is required"),
  priority: z.string().min(1, "Priority is required"),
  restaurant_id: z.coerce.number().min(1, "Restaurant is required"),
});

type TicketForm = z.infer<typeof ticketSchema>;

const priorityColors: Record<string, string> = {
  low: "bg-blue-100 text-blue-800",
  normal: "bg-gray-100 text-gray-800",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-orange-100 text-orange-800",
  urgent: "bg-red-100 text-red-800",
};

export function SupportPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const { t, timezone, locale } = useDirection();

  const params: Record<string, string | number> = { page };
  if (statusFilter) params.status = statusFilter;
  if (priorityFilter) params.priority = priorityFilter;

  const { data, isLoading, isError, error, refetch } = useSupportTickets(params);
  const createTicket = useCreateTicket();
  const resolveTicket = useResolveTicket();
  const closeTicket = useCloseTicket();
  const replyTicket = useReplyTicket();
  const { data: restaurantsData } = useRestaurants({ per_page: 100 });
  const restaurants = restaurantsData?.data ?? [];
  const { data: detailTicket } = useSupportTicket(detailId ?? 0);

  const form = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema) as never,
    defaultValues: { subject: "", description: "", priority: "normal", restaurant_id: 0 },
  });

  const onCreate = async (formData: TicketForm) => {
    await createTicket.mutateAsync(formData);
    setCreateOpen(false);
    form.reset();
  };

  const onReply = async () => {
    if (!detailId || !replyMessage.trim()) return;
    await replyTicket.mutateAsync({ id: detailId, message: replyMessage.trim() });
    setReplyMessage("");
  };

  return (
    <AppLayout title="Support">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('support_title')}</h2>
            <p className="text-sm text-muted-foreground">{t('support_subtitle')}</p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t('button_create_ticket')}
          </Button>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ?? t('error_load_tickets')}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t('retry')}</Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">{t('filter_all_status')}</option>
            <option value="open">{t('status_open')}</option>
            <option value="in_progress">{t('status_in_progress')}</option>
            <option value="resolved">{t('status_resolved')}</option>
            <option value="closed">{t('status_closed')}</option>
          </Select>
          <Select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}>
            <option value="">{t('filter_all_priority')}</option>
            <option value="low">{t('priority_low')}</option>
            <option value="normal">{t('priority_normal')}</option>
            <option value="medium">{t('priority_medium')}</option>
            <option value="high">{t('priority_high')}</option>
            <option value="urgent">{t('priority_urgent')}</option>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]"></TableHead>
                  <TableHead>{t('table_head_subject')}</TableHead>
                  <TableHead>{t('table_head_restaurant')}</TableHead>
                  <TableHead>{t('table_head_priority')}</TableHead>
                  <TableHead>{t('table_head_status')}</TableHead>
                  <TableHead>{t('table_head_created')}</TableHead>
                  <TableHead>{t('table_head_last_reply')}</TableHead>
                  <TableHead className="w-[120px]">{t('table_head_actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 8 }).map((_, j) => <TableCell key={j}><Skeleton className="h-5 w-20" /></TableCell>)}
                      </TableRow>
                    ))
                  : (data?.data ?? []).map((ticket) => (
                      <Fragment key={ticket.id}>
                        <TableRow>
                          <TableCell>
                            <button
                              onClick={() => setDetailId(detailId === ticket.id ? null : ticket.id)}
                              className="cursor-pointer"
                            >
                              {detailId === ticket.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </button>
                          </TableCell>
                          <TableCell className="font-medium">{ticket.subject}</TableCell>
                          <TableCell className="text-sm">{ticket.restaurant?.name ?? `#${ticket.restaurant_id}`}</TableCell>
                          <TableCell>
                            <Badge className={priorityColors[ticket.priority] ?? "bg-gray-100 text-gray-800"}>
                              {t(`priority_${ticket.priority}` as any)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={statusColor(ticket.status)}>{t(`status_${ticket.status}` as any)}</Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{formatSupportTicketDate(ticket.created_at, locale, timezone)}</TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {ticket.last_reply_at ? formatSupportTicketDate(ticket.last_reply_at, locale, timezone) : "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {ticket.status !== "resolved" && ticket.status !== "closed" && (
                                <Button variant="outline" size="sm" onClick={() => resolveTicket.mutate(ticket.id)}>
                                  <CheckCircle className="h-3 w-3" />
                                </Button>
                              )}
                              {ticket.status !== "closed" && (
                                <Button variant="outline" size="sm" className="text-destructive" onClick={() => closeTicket.mutate(ticket.id)}>
                                  <XCircle className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                        {detailId === ticket.id && (
                          <TableRow key={`${ticket.id}-detail`}>
                            <TableCell colSpan={8} className="bg-muted/30 p-4">
                              {detailTicket ? (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                      <p className="font-medium mb-1">{t('label_description')}:</p>
                                      <p className="text-muted-foreground whitespace-pre-wrap">{detailTicket.description}</p>
                                    </div>
                                    <div className="space-y-2">
                                      <div>
                                        <span className="font-medium">{t('label_status')}: </span>
                                        <Badge className={statusColor(detailTicket.status)}>{t(`status_${detailTicket.status}` as any)}</Badge>
                                      </div>
                                      <div>
                                        <span className="font-medium">{t('label_priority')}: </span>
                                        <Badge className={priorityColors[detailTicket.priority]}>{t(`priority_${detailTicket.priority}` as any)}</Badge>
                                      </div>
                                      {detailTicket.resolved_at && (
                                        <div>
                                          <span className="font-medium">{t('label_resolved_at')}: </span>
                                           <span className="text-muted-foreground whitespace-nowrap">{formatSupportTicketDate(detailTicket.resolved_at, locale, timezone)}</span>
                                        </div>
                                      )}
                                      {detailTicket.closed_at && (
                                        <div>
                                          <span className="font-medium">{t('label_closed_at')}: </span>
                                           <span className="text-muted-foreground whitespace-nowrap">{formatSupportTicketDate(detailTicket.closed_at, locale, timezone)}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="border-t pt-4">
                                    <p className="font-medium mb-3 flex items-center gap-2">
                                      <MessageSquare className="h-4 w-4" />
                                      {t('label_replies')} ({detailTicket.replies?.length ?? 0})
                                    </p>
                                    {detailTicket.replies && detailTicket.replies.length > 0 ? (
                                      <div className="space-y-3 max-h-60 overflow-y-auto">
                                        {detailTicket.replies.map((reply) => (
                                          <div key={reply.id} className={`rounded-lg p-3 text-sm ${reply.is_staff_reply ? 'bg-primary/10 ml-6' : 'bg-muted mr-6'}`}>
                                            <div className="flex items-center gap-2 mb-1">
                                              <span className="font-medium">{reply.user?.name ?? 'Unknown'}</span>
                                              {reply.is_staff_reply && <Badge variant="secondary" className="text-xs">Staff</Badge>}
                                               <span className="text-xs text-muted-foreground whitespace-nowrap">{formatSupportMessageTime(reply.created_at, locale, timezone)}</span>
                                            </div>
                                            <p className="whitespace-pre-wrap">{reply.message}</p>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-sm text-muted-foreground">{t('label_no_replies')}</p>
                                    )}

                                    {detailTicket.status !== "closed" && detailTicket.status !== "resolved" && (
                                      <div className="flex gap-2 mt-3">
                                        <Input
                                          value={replyMessage}
                                          onChange={(e) => setReplyMessage(e.target.value)}
                                          placeholder={t('label_reply_placeholder')}
                                          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onReply(); } }}
                                        />
                                        <Button size="sm" onClick={onReply} disabled={!replyMessage.trim() || replyTicket.isPending}>
                                          {t('button_reply')}
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <Skeleton className="h-20 w-full" />
                              )}
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    ))}
                {!isLoading && (data?.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      {t('empty_no_tickets')}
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

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{t('dialog_create_ticket')}</DialogTitle>
              <DialogDescription>{t('dialog_create_ticket_desc')}</DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onCreate)} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('label_subject')} *</Label>
                <Input {...form.register("subject")} placeholder={t('placeholder_ticket_subject')} />
                {form.formState.errors.subject && <p className="text-xs text-destructive">{form.formState.errors.subject.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>{t('label_description')} *</Label>
                <Textarea {...form.register("description")} placeholder={t('placeholder_describe_issue')} />
                {form.formState.errors.description && <p className="text-xs text-destructive">{form.formState.errors.description.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('label_priority')} *</Label>
                  <Select {...form.register("priority")}>
                    <option value="low">{t('priority_low')}</option>
                    <option value="normal">{t('priority_normal')}</option>
                    <option value="medium">{t('priority_medium')}</option>
                    <option value="high">{t('priority_high')}</option>
                    <option value="urgent">{t('priority_urgent')}</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t('label_restaurant')} *</Label>
                  <Select {...form.register("restaurant_id")}>
                    <option value="0">{t('label_restaurant')}</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </Select>
                  {form.formState.errors.restaurant_id && <p className="text-xs text-destructive">{form.formState.errors.restaurant_id.message}</p>}
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>{t('cancel')}</Button>
                <Button type="submit" disabled={createTicket.isPending}>
                  {createTicket.isPending ? t('creating') : t('button_create_ticket')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
