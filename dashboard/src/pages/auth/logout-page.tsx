import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { logout } from "@/api/auth";

export function LogoutPage() {
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function performLogout() {
      try {
        await logout();
      } catch {
        // proceed with local logout even if API fails
      } finally {
        if (!cancelled) {
          useAuthStore.getState().logout();
          navigate("/login", { replace: true });
        }
      }
    }

    performLogout();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Signing out...</p>
      </div>
    </div>
  );
}
