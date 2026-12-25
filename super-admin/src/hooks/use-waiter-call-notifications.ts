import { useEffect, useRef } from "react";
import { useOwnerWaiterCalls } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
import { playNewOrderSound } from "@/hooks/use-order-notifications";

export function useWaiterCallNotifications() {
  const slug = useAuthStore((state) => state.restaurant?.slug ?? "");
  const { data: calls = [] } = useOwnerWaiterCalls(slug);
  const previousIds = useRef<Set<number> | null>(null);

  useEffect(() => {
    const currentIds = new Set(calls.map((call) => call.id));
    if (previousIds.current !== null && calls.some((call) => !previousIds.current?.has(call.id))) {
      playNewOrderSound();
    }
    previousIds.current = currentIds;
  }, [calls]);

  return { calls, count: calls.length };
}
