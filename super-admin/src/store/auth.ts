import { create } from "zustand";
import type { User, Restaurant } from "@/types";

interface AuthState {
  user: User | null;
  restaurant: Restaurant | null;
  permissions: string[];
  isAuthenticated: boolean;
  isLoaded: boolean;
  pendingOrderCount: number;
  setUser: (user: User | null) => void;
  setRestaurant: (restaurant: Restaurant | null) => void;
  setPermissions: (permissions: string[]) => void;
  setPendingOrderCount: (count: number) => void;
  logout: () => void;
  markLoaded: () => void;
  hasPermission: (permission: string) => boolean;
  isSuperAdmin: () => boolean;
  isOwner: () => boolean;
  isHomeProjectOwner: () => boolean;
  isDelivery: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  restaurant: null,
  permissions: [],
  isAuthenticated: false,
  isLoaded: false,
  pendingOrderCount: 0,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setRestaurant: (restaurant) => set({ restaurant }),
  setPermissions: (permissions) => set({ permissions }),
  setPendingOrderCount: (count) => set({ pendingOrderCount: count }),
  logout: () =>
    set({
      user: null,
      restaurant: null,
      permissions: [],
      isAuthenticated: false,
      pendingOrderCount: 0,
    }),
  markLoaded: () => set({ isLoaded: true }),
  hasPermission: (permission) => get().permissions.includes(permission),
  isSuperAdmin: () => {
    const user = get().user;
    if (!user) return false;
    return (
      user.roles?.some(
        (r) => r === "super-admin" || r === "super_admin",
      ) ?? false
    );
  },
  isOwner: () => {
    const user = get().user;
    if (!user) return false;
    return (
      user.roles?.some(
        (r) => r === "restaurant-owner" || r === "restaurant_owner",
      ) ?? false
    );
  },
  isHomeProjectOwner: () => {
    const user = get().user;
    if (!user) return false;
    return (
      user.roles?.some(
        (r) => r === "home-project-owner" || r === "home_project_owner",
      ) ?? false
    );
  },
  isDelivery: () => get().user?.roles?.includes("delivery") ?? false,
}));
