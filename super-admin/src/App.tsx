import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppProviders } from "@/providers/app-providers";
import { AppRoutes } from "@/routes";
import { useAuthStore } from "@/store/auth";
import { fetchMe } from "@/api/auth";
import "@/styles/globals.css";

function AuthInit({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const setRestaurant = useAuthStore((s) => s.setRestaurant);
  const setPermissions = useAuthStore((s) => s.setPermissions);
  const markLoaded = useAuthStore((s) => s.markLoaded);
  const isLoaded = useAuthStore((s) => s.isLoaded);

  useEffect(() => {
    if (isLoaded) return;

    if (location.pathname.startsWith("/login")) {
      markLoaded();
      return;
    }

    fetchMe()
      .then((res) => {
        const user = res.data.user;
        setUser(user);
        setRestaurant(res.data.restaurant ?? null);
        setPermissions(res.data.permissions ?? []);
      })
      .catch(() => {
        useAuthStore.getState().logout();
        if (!location.pathname.startsWith("/login")) {
          navigate("/login", { replace: true });
        }
      })
      .finally(() => {
        markLoaded();
      });
  }, [isLoaded, setUser, setRestaurant, setPermissions, markLoaded, location.pathname, navigate]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function App() {
  return (
    <AppProviders>
      <AuthInit>
        <AppRoutes />
      </AuthInit>
    </AppProviders>
  );
}

export default App;
