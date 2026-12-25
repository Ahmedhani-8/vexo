import { Link } from "react-router-dom";
import { BellRing, Volume2, VolumeX, X, ArrowRight, ArrowLeft } from "lucide-react";
import { useDirection } from "@/providers/display-provider";
import type { JoinRequestNotification } from "@/hooks/use-project-registration-notifications";

interface Props {
  toasts: JoinRequestNotification[];
  onDismiss: (id: number) => void;
  soundActive: boolean;
  onToggleSound: () => void;
}

export function JoinRequestToastContainer({ toasts, onDismiss, soundActive, onToggleSound }: Props) {
  const { isRTL: isRtl, t } = useDirection();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 end-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-primary/30 bg-card/95 p-4 shadow-2xl backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-4 duration-300"
          role="alert"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-sm">
            <BellRing className="h-5 w-5 animate-bounce" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-primary tracking-wide">
                {t("join_request_new_alert")}
              </span>
              <span className="text-[11px] font-mono text-muted-foreground">
                {toast.reference_code}
              </span>
            </div>

            <p className="mt-1 text-sm font-bold text-foreground truncate">
              {toast.business_name}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {toast.full_name}
            </p>

            <div className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2">
              <Link
                to={`/admin/project-registrations?id=${toast.id}`}
                onClick={() => onDismiss(toast.id)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
              >
                <span>{t("view_request")}</span>
                {isRtl ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
              </Link>

              <button
                type="button"
                onClick={onToggleSound}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition"
                title={soundActive ? t("mute_notifications") : t("unmute_notifications")}
              >
                {soundActive ? <Volume2 className="h-3.5 w-3.5 text-primary" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-muted-foreground hover:text-foreground transition p-1 rounded-md"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
