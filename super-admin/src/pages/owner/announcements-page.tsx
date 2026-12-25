import { useEffect, useState } from "react";
import { Megaphone, Pin, CheckCircle, AlertCircle } from "lucide-react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useOwnerAnnouncements as useAnnouncements, useOwnerMarkAnnouncementRead as useMarkAnnouncementRead } from "@/hooks/use-queries";
import { deliveryApi } from "@/api";
import { formatDate } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";

const typeColors: Record<string, string> = {
  info: "bg-blue-100 text-blue-800",
  warning: "bg-amber-100 text-amber-800",
  maintenance: "bg-purple-100 text-purple-800",
};

export function OwnerAnnouncementsPage({ delivery = false }: { delivery?: boolean }) {
  const [page, setPage] = useState(1);
  const { t } = useDirection();
  const ownerAnnouncements = useAnnouncements({ page });
  const [deliveryData, setDeliveryData] = useState<Awaited<ReturnType<typeof deliveryApi.announcements>> | null>(null);
  const [deliveryLoading, setDeliveryLoading] = useState(delivery);
  const [deliveryError, setDeliveryError] = useState<Error | null>(null);
  useEffect(() => { if (delivery) { setDeliveryLoading(true); void deliveryApi.announcements({ page }).then(setDeliveryData).catch((reason) => setDeliveryError(reason instanceof Error ? reason : new Error("Unable to load announcements."))).finally(() => setDeliveryLoading(false)); } }, [delivery, page]);
  const data = delivery ? deliveryData : ownerAnnouncements.data;
  const isLoading = delivery ? deliveryLoading : ownerAnnouncements.isLoading;
  const isError = delivery ? deliveryError !== null : ownerAnnouncements.isError;
  const error = delivery ? deliveryError : ownerAnnouncements.error;
  const refetch = delivery ? () => { setDeliveryLoading(true); void deliveryApi.announcements({ page }).then(setDeliveryData).finally(() => setDeliveryLoading(false)); } : ownerAnnouncements.refetch;
  const markRead = useMarkAnnouncementRead();

  const handleMarkRead = async (id: number) => {
    if (delivery) await deliveryApi.markAnnouncementRead(id);
    else await markRead.mutateAsync(id);
  };

  return (
    <AppLayout title={t("announcements_title")}>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t("announcements_title")}</h2>
          <p className="text-sm text-muted-foreground">{t("announcements_subtitle")}</p>
        </div>

        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ?? t("error_load_announcements")}
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => refetch()}>{t("retry")}</Button>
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
            : (data?.data ?? []).map((a) => {
                const isRead = a.is_read;
                return (
                  <Card key={a.id} className={isRead ? "" : "border-primary/50"}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <Megaphone className="h-4 w-4 text-muted-foreground" />
                            <h3 className="font-medium">{a.title}</h3>
                            <Badge className={typeColors[a.type] ?? "bg-gray-100 text-gray-800"}>{t(`type_${a.type}` as any)}</Badge>
                            {a.is_pinned && <Badge variant="outline" className="gap-1"><Pin className="h-3 w-3" /> {t("badge_pinned")}</Badge>}
                            {!isRead && <Badge variant="default">{t("badge_unread")}</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{a.body}</p>
                          <div className="mt-2 flex gap-4 text-xs text-muted-foreground flex-wrap">
                            {a.published_at && <span>{t("label_published")} {formatDate(a.published_at)}</span>}
                            {a.expires_at && <span>{t("label_expires")} {formatDate(a.expires_at)}</span>}
                          </div>
                        </div>
                        <div className="shrink-0">
                          {!isRead && (
                            <Button variant="outline" size="sm" onClick={() => handleMarkRead(a.id)} disabled={markRead.isPending}>
                              <CheckCircle className="h-3 w-3 mr-1" />
                              {t("button_mark_read")}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
          {!isLoading && (data?.data ?? []).length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Megaphone className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-lg font-medium">{t("empty_no_announcements")}</p>
                <p className="text-sm text-muted-foreground">{t("empty_announcements_desc")}</p>
              </CardContent>
            </Card>
          )}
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
      </div>
    </AppLayout>
  );
}
