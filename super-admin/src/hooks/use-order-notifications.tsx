import { useState, useEffect, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useOwnerCashierOrders } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";
import type { Order } from "@/types";

const NOTIFIED_KEY_PREFIX = "tablio:notified-order-ids:";
let sharedAudioContext: AudioContext | null = null;

function readNotifiedIds(slug: string): Set<number> {
  try {
    const raw = localStorage.getItem(`${NOTIFIED_KEY_PREFIX}${slug}`);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as number[]);
  } catch {
    return new Set();
  }
}

function writeNotifiedIds(slug: string, ids: Set<number>) {
  try {
    const arr = Array.from(ids).slice(-200);
    localStorage.setItem(`${NOTIFIED_KEY_PREFIX}${slug}`, JSON.stringify(arr));
  } catch {
    // storage full - ignore
  }
}

export interface OrderNotification {
  id: number;
  orderNumber: string;
  customerName: string | null;
  total: string;
  table: string;
  itemCount: number;
  timestamp: number;
}

export function playNewOrderSound(): void {
  const AudioContextConstructor = window.AudioContext
    ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextConstructor) return;

  try {
    sharedAudioContext ??= new AudioContextConstructor();
    const context = sharedAudioContext;
    void context.resume().then(() => {
      const now = context.currentTime;
      const tones = [
        { freq: 880, start: 0, dur: 0.22, vol: 0.28 },
        { freq: 1320, start: 0.16, dur: 0.38, vol: 0.32 },
      ];

      tones.forEach(({ freq, start, dur, vol }) => {
        const osc = context.createOscillator();
        const gain = context.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.05);
      });
    }).catch(() => undefined);
  } catch {
    // AudioContext blocked by browser policy - ignore
  }
}

export function unlockNewOrderSound(): void {
  const AudioContextConstructor = window.AudioContext
    ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return;

  try {
    sharedAudioContext ??= new AudioContextConstructor();
    void sharedAudioContext.resume();
  } catch {
    // The browser may still require an explicit audio permission.
  }
}

export function useOrderNotifications() {
  const restaurant = useAuthStore((s) => s.restaurant);
  const slug = restaurant?.slug ?? "";
  const queryClient = useQueryClient();
  const notifiedRef = useRef<Set<number>>(new Set());
  const [toasts, setToasts] = useState<OrderNotification[]>([]);
  const seededRef = useRef(false);

  useEffect(() => {
    notifiedRef.current = readNotifiedIds(slug);
    seededRef.current = false;
  }, [slug]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const { data } = useOwnerCashierOrders(slug, { page: 1, per_page: 20 });

  useEffect(() => {
    if (!data?.data) return;

    const currentIds = data.data.map((o) => o.id);

    if (!seededRef.current) {
      seededRef.current = true;
      if (notifiedRef.current.size === 0) {
          currentIds.forEach((id) => notifiedRef.current.add(id));
          writeNotifiedIds(slug, notifiedRef.current);
        return;
      }
    }

    const newOrders: Order[] = [];
    for (const order of data.data) {
      if (!notifiedRef.current.has(order.id)) {
        newOrders.push(order);
      }
    }

    if (newOrders.length > 0) {
      for (const order of newOrders) {
        notifiedRef.current.add(order.id);
      }
      writeNotifiedIds(slug, notifiedRef.current);

      queryClient.invalidateQueries({ queryKey: ["owner-cashier-orders", slug] });
      queryClient.invalidateQueries({ queryKey: ["restaurant-dashboard", slug] });
      queryClient.invalidateQueries({ queryKey: ["owner-order-status-counts", slug] });
      queryClient.invalidateQueries({ queryKey: ["owner-tables", slug] });

      const newToasts: OrderNotification[] = newOrders.map((order) => ({
        id: order.id,
        orderNumber: order.order_number,
        customerName: order.customer_name,
        total: order.total,
        table: order.table?.table_number != null ? `#${order.table.table_number}` : "",
        itemCount: order.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0,
        timestamp: Date.now(),
      }));

      setToasts((prev) => [...newToasts, ...prev].slice(0, 5));
      playNewOrderSound();
    }
  }, [data, slug, queryClient]);

  return { toasts, dismiss, dismissAll };
}
