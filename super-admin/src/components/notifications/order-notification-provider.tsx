import { useDirection } from "@/providers/display-provider";
import { useOrderNotifications } from "@/hooks/use-order-notifications";
import { useAnnouncementNotifications } from "@/hooks/use-announcement-notifications";
import { OrderToastList } from "./order-toast";
import { AnnouncementToastList } from "./announcement-toast";

export function OrderNotificationProvider({ children }: { children: React.ReactNode }) {
  const { isRTL, t } = useDirection();
  const { toasts: orderToasts, dismiss: dismissOrder, dismissAll: dismissAllOrders } = useOrderNotifications();
  const { toasts: announcementToasts, dismiss: dismissAnnouncement, dismissAll: dismissAllAnnouncements } = useAnnouncementNotifications();

  return (
    <>
      {children}
      <OrderToastList toasts={orderToasts} onDismiss={dismissOrder} onDismissAll={dismissAllOrders} isRTL={isRTL} t={t} />
      <AnnouncementToastList toasts={announcementToasts} onDismiss={dismissAnnouncement} onDismissAll={dismissAllAnnouncements} isRTL={isRTL} t={t} />
    </>
  );
}
