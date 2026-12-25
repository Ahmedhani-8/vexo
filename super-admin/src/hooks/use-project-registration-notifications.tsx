import { useState, useEffect, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useProjectRegistrationUnreadCount } from "@/hooks/use-queries";
import { useAuthStore } from "@/store/auth";

const NOTIFIED_KEY = "prestige:notified-join-request-ids";
const SOUND_SETTING_KEY = "prestige:join-request-sound-enabled";

function readNotifiedIds(): Set<number> {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as number[]);
  } catch {
    return new Set();
  }
}

function writeNotifiedIds(ids: Set<number>) {
  try {
    const arr = Array.from(ids).slice(-200);
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(arr));
  } catch {
    // ignore
  }
}

export function isSoundEnabled(): boolean {
  try {
    const saved = localStorage.getItem(SOUND_SETTING_KEY);
    return saved === null ? true : saved === "true";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean) {
  try {
    localStorage.setItem(SOUND_SETTING_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function playJoinRequestSound(): void {
  if (!isSoundEnabled()) return;

  const AudioContextConstructor = window.AudioContext
    ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextConstructor) return;

  try {
    const context = new AudioContextConstructor();
    if (context.state === "suspended") {
      void context.resume();
    }
    const now = context.currentTime;

    // Distinct luxury chime: F5 (698.46Hz) -> A5 (880.00Hz) -> C6 (1046.50Hz) -> F6 (1396.91Hz)
    const notes = [
      { freq: 698.46, time: 0.00, dur: 0.20, vol: 0.25 },
      { freq: 880.00, time: 0.12, dur: 0.20, vol: 0.28 },
      { freq: 1046.50, time: 0.24, dur: 0.25, vol: 0.30 },
      { freq: 1396.91, time: 0.38, dur: 0.50, vol: 0.32 },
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
    }, 1500);
  } catch {
    // AudioContext blocked or not allowed yet
  }
}

export interface JoinRequestNotification {
  id: number;
  reference_code: string;
  business_name: string;
  full_name: string;
  created_at: string;
}

export function useProjectRegistrationNotifications() {
  const user = useAuthStore((s) => s.user);
  const roles = user?.roles ?? [];
  const isSuperAdmin = roles.some((r) => r === "super-admin" || r === "super_admin");

  const queryClient = useQueryClient();
  const notifiedRef = useRef<Set<number>>(new Set());
  const seededRef = useRef(false);
  const [toasts, setToasts] = useState<JoinRequestNotification[]>([]);
  const [soundActive, setSoundActiveState] = useState<boolean>(isSoundEnabled);

  useEffect(() => {
    notifiedRef.current = readNotifiedIds();
    seededRef.current = false;
  }, []);

  // Unlock audio on first user gesture
  useEffect(() => {
    const unlockAudio = () => {
      const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const dummyCtx = new AudioCtx();
        if (dummyCtx.state === "suspended") {
          void dummyCtx.resume();
        }
        setTimeout(() => void dummyCtx.close(), 100);
      }
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };

    window.addEventListener("pointerdown", unlockAudio, { once: true });
    window.addEventListener("keydown", unlockAudio, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  const toggleSound = useCallback(() => {
    setSoundActiveState((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      return next;
    });
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAllToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const { data } = useProjectRegistrationUnreadCount({
    refetchInterval: isSuperAdmin ? 8_000 : 0,
  });

  useEffect(() => {
    if (!isSuperAdmin || !data?.latest) return;

    const latest = data.latest;
    const notified = notifiedRef.current;

    // Initial seeding: avoid ringing immediately upon initial page load
    if (!seededRef.current) {
      seededRef.current = true;
      if (!notified.has(latest.id)) {
        notified.add(latest.id);
        writeNotifiedIds(notified);
      }
      return;
    }

    if (!notified.has(latest.id)) {
      notified.add(latest.id);
      writeNotifiedIds(notified);

      playJoinRequestSound();

      setToasts((prev) => [
        {
          id: latest.id,
          reference_code: latest.reference_code,
          business_name: latest.business_name,
          full_name: latest.full_name,
          created_at: latest.created_at,
        },
        ...prev.slice(0, 4),
      ]);

      void queryClient.invalidateQueries({ queryKey: ["project-registrations"] });
      void queryClient.invalidateQueries({ queryKey: ["project-registration-stats"] });
    }
  }, [data, isSuperAdmin, queryClient]);

  return {
    toasts,
    dismissToast,
    dismissAllToasts,
    soundActive,
    toggleSound,
    unreviewedCount: data?.unreviewed_count ?? 0,
    newCount: data?.new_count ?? 0,
  };
}

