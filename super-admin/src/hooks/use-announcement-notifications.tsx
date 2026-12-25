import { useState, useEffect, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useOwnerAnnouncementUnreadCount } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";

const NOTIFIED_KEY_PREFIX = "tablio:notified-announcement-ids:";

function readNotifiedIds(userId: number | string): Set<number> {
  try {
    const raw = localStorage.getItem(`${NOTIFIED_KEY_PREFIX}${userId}`);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as number[]);
  } catch {
    return new Set();
  }
}

function writeNotifiedIds(userId: number | string, ids: Set<number>) {
  try {
    const arr = Array.from(ids).slice(-200);
    localStorage.setItem(`${NOTIFIED_KEY_PREFIX}${userId}`, JSON.stringify(arr));
  } catch {
    // storage full - ignore
  }
}

export interface AnnouncementNotification {
  id: number;
  title: string;
  body: string;
  type: string;
  timestamp: number;
}

export function playAnnouncementSound(): void {
  const AudioContextConstructor = window.AudioContext
    ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextConstructor) return;

  try {
    const context = new AudioContextConstructor();
    const now = context.currentTime;

    // Pleasant broadcast chime: C5 (523.25Hz) -> E5 (659.25Hz) -> G5 (783.99Hz) -> C6 (1046.5Hz)
    const notes = [
      { freq: 523.25, time: 0.0, dur: 0.18, vol: 0.2 },
      { freq: 659.25, time: 0.12, dur: 0.18, vol: 0.22 },
      { freq: 783.99, time: 0.24, dur: 0.22, vol: 0.25 },
      { freq: 1046.5, time: 0.38, dur: 0.45, vol: 0.28 },
    ];

    notes.forEach(({ freq, time, dur, vol }) => {
      const osc = context.createOscillator();
      const gain = context.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + time);

      gain.gain.setValueAtTime(0.0001, now + time);
      gain.gain.exponentialRampToValueAtTime(vol, now + time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(gain);
      gain.connect(context.destination);

      osc.start(now + time);
      osc.stop(now + time + dur + 0.05);
    });

    setTimeout(() => {
      void context.close();
    }, 1200);
  } catch {
    // AudioContext blocked by browser autoplay policy - ignore
  }
}

export function useAnnouncementNotifications() {
  const user = useAuthStore((s) => s.user);
  const userId = user?.id ?? "guest";
  const queryClient = useQueryClient();
  const notifiedRef = useRef<Set<number>>(new Set());
  const [toasts, setToasts] = useState<AnnouncementNotification[]>([]);
  const seededRef = useRef(false);

  useEffect(() => {
    notifiedRef.current = readNotifiedIds(userId);
    seededRef.current = false;
  }, [userId]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const { data } = useOwnerAnnouncementUnreadCount();

  useEffect(() => {
    const payload = data;
    if (!payload?.latest_unread || !Array.isArray(payload.latest_unread)) return;

    const unreadItems = payload.latest_unread;
    const unreadIds = unreadItems.map((a: { id: number }) => a.id);

    if (!seededRef.current) {
      seededRef.current = true;
      if (notifiedRef.current.size === 0) {
        unreadIds.forEach((id: number) => notifiedRef.current.add(id));
        writeNotifiedIds(userId, notifiedRef.current);
        return;
      }
    }

    const newAnnouncements: Array<{ id: number; title: string; body: string; type: string }> = [];
    for (const a of unreadItems) {
      if (!notifiedRef.current.has(a.id)) {
        newAnnouncements.push(a);
      }
    }

    if (newAnnouncements.length > 0) {
      for (const a of newAnnouncements) {
        notifiedRef.current.add(a.id);
      }
      writeNotifiedIds(userId, notifiedRef.current);

      queryClient.invalidateQueries({ queryKey: ["owner-announcements"] });

      const newToasts: AnnouncementNotification[] = newAnnouncements.map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        type: a.type,
        timestamp: Date.now(),
      }));

      setToasts((prev) => [...newToasts, ...prev].slice(0, 5));
      playAnnouncementSound();
    }
  }, [data, userId, queryClient]);

  return { toasts, dismiss, dismissAll };
}
