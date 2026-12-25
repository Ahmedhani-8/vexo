import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X, Megaphone } from "lucide-react";
import type { AnnouncementNotification } from "@/hooks/use-announcement-notifications";
import type { CopyKey } from "@/providers/display-provider";

interface AnnouncementToastProps {
  toast: AnnouncementNotification;
  onDismiss: (id: number) => void;
  isRTL: boolean;
  t: (key: CopyKey) => string;
}

function AutoDismissToast({ toast, onDismiss, isRTL, t }: AnnouncementToastProps) {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 8000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const handleClick = () => {
    onDismiss(toast.id);
    navigate("/owner/announcements");
  };

  return (
    <div
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border-2 border-primary/30 bg-background p-4 shadow-xl cursor-pointer hover:border-primary transition-all duration-200"
      role="alert"
      onClick={handleClick}
      style={{
        animation: `${isRTL ? "toast-slide-in-left" : "toast-slide-in-right"} 0.3s ease-out`,
      }}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Megaphone className="h-5 w-5 animate-bounce" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            {t("notification_new_announcement")}
          </span>
        </div>
        <p className="mt-0.5 text-sm font-semibold truncate text-foreground">
          {toast.title}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
          {toast.body}
        </p>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(toast.id);
        }}
        className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export interface AnnouncementToastListProps {
  toasts: AnnouncementNotification[];
  onDismiss: (id: number) => void;
  onDismissAll: () => void;
  isRTL: boolean;
  t: (key: CopyKey) => string;
}

export function AnnouncementToastList({ toasts, onDismiss, onDismissAll, isRTL, t }: AnnouncementToastListProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Announcement notifications"
      className={`fixed top-4 z-[110] flex flex-col gap-2 ${
        isRTL ? "start-4" : "end-4"
      }`}
    >
      {toasts.length > 1 && (
        <button
          onClick={onDismissAll}
          className="self-end text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          {t("notification_dismiss_all")}
        </button>
      )}
      {toasts.map((toast) => (
        <AutoDismissToast key={toast.id} toast={toast} onDismiss={onDismiss} isRTL={isRTL} t={t} />
      ))}
    </div>
  );
}

