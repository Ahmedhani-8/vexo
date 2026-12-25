import { useEffect } from "react";
import { X, ShoppingBag } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { OrderNotification } from "@/hooks/use-order-notifications";
import type { CopyKey } from "@/providers/display-provider";

interface OrderToastProps {
  toast: OrderNotification;
  onDismiss: (id: number) => void;
  isRTL: boolean;
  t: (key: CopyKey) => string;
}

function AutoDismissToast({ toast, onDismiss, isRTL, t }: OrderToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 6000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-background p-4 shadow-lg"
      role="alert"
      style={{
        animation: `${isRTL ? "toast-slide-in-left" : "toast-slide-in-right"} 0.3s ease-out`,
      }}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
        <ShoppingBag className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">{t('notification_new_order')}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {toast.orderNumber}
          {toast.table && ` · ${t('notification_table')} ${toast.table}`}
          {toast.customerName && ` · ${toast.customerName}`}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {toast.itemCount} {t('notification_items')} · {formatCurrency(parseFloat(toast.total))}
        </p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export interface OrderToastListProps {
  toasts: OrderNotification[];
  onDismiss: (id: number) => void;
  onDismissAll: () => void;
  isRTL: boolean;
  t: (key: CopyKey) => string;
}

export function OrderToastList({ toasts, onDismiss, onDismissAll, isRTL, t }: OrderToastListProps) {
  if (toasts.length === 0) return null;

  return (
    <>
      <div
        aria-live="polite"
        aria-label="Order notifications"
        className={`fixed top-4 z-[100] flex flex-col gap-2 ${
          isRTL ? "start-4" : "end-4"
        }`}
      >
        {toasts.length > 1 && (
          <button
            onClick={onDismissAll}
            className="self-end text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {t('notification_dismiss_all')}
          </button>
        )}
        {toasts.map((toast) => (
          <AutoDismissToast key={toast.id} toast={toast} onDismiss={onDismiss} isRTL={isRTL} t={t} />
        ))}
      </div>
    </>
  );
}
