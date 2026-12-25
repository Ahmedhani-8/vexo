import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const DEFAULT_TIME_ZONE = "Asia/Gaza";

export function getEffectiveTimeZone(preferred?: string | null): string {
  const candidate = preferred?.trim();
  if (candidate && candidate !== "UTC") {
    try {
      new Intl.DateTimeFormat("en", { timeZone: candidate });
      return candidate;
    } catch {
      // fall through to default when the timezone is invalid
    }
  }
  return DEFAULT_TIME_ZONE;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string | Date, locale = "en", timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(date));
}

export function formatDateShort(date: string | Date, locale = "en", timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(date));
}

export function formatTime(date: string | Date, locale = "en", timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(date));
}

function supportYearIn(date: Date, timeZone?: string): number {
  return Number(
    new Intl.DateTimeFormat("en", { year: "numeric", timeZone: timeZone ?? DEFAULT_TIME_ZONE }).format(date)
  );
}

function supportIntlLocale(locale: string): string {
  return locale.toLowerCase().startsWith("ar") ? `${locale}-u-nu-latn` : locale;
}

function supportTimeOptions(timeZone?: string, includeYear?: boolean): Intl.DateTimeFormatOptions {
  return {
    ...(includeYear ? { year: "numeric" as const } : {}),
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: timeZone ?? DEFAULT_TIME_ZONE,
  };
}

export function formatSupportMessageTime(date: string | Date, locale = "en", timeZone?: string): string {
  const d = new Date(date);
  const includeYear = supportYearIn(d, timeZone) !== supportYearIn(new Date(), timeZone);
  return new Intl.DateTimeFormat(supportIntlLocale(locale), supportTimeOptions(timeZone, includeYear)).format(d);
}

export function formatSupportTicketDate(date: string | Date, locale = "en", timeZone?: string): string {
  return new Intl.DateTimeFormat(supportIntlLocale(locale), supportTimeOptions(timeZone, true)).format(new Date(date));
}

export function formatLocalDateTime(date: string | Date, locale = "en", timeZone?: string): string {
  return new Intl.DateTimeFormat(supportIntlLocale(locale), supportTimeOptions(timeZone, true)).format(new Date(date));
}

export function formatLocalizedDate(date: string | Date, locale = "en", timeZone?: string): string {
  return new Intl.DateTimeFormat(supportIntlLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: timeZone ?? DEFAULT_TIME_ZONE,
  }).format(new Date(date));
}

export function formatLocalizedTime(date: string | Date, locale = "en", timeZone?: string): string {
  return new Intl.DateTimeFormat(supportIntlLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: timeZone ?? DEFAULT_TIME_ZONE,
  }).format(new Date(date));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function statusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-indigo-100 text-indigo-800",
    preparing: "bg-blue-100 text-blue-800",
    ready: "bg-green-100 text-green-800",
    completed: "bg-emerald-100 text-emerald-800",
    cancelled: "bg-red-100 text-red-800",
    rejected: "bg-rose-100 text-rose-800",
    paid: "bg-emerald-100 text-emerald-800",
    failed: "bg-red-100 text-red-800",
    refunded: "bg-slate-100 text-slate-800",
    active: "bg-emerald-100 text-emerald-800",
    available: "bg-emerald-100 text-emerald-800",
    occupied: "bg-orange-100 text-orange-800",
    disabled: "bg-gray-100 text-gray-800",
    suspended: "bg-red-100 text-red-800",
    trial: "bg-purple-100 text-purple-800",
    expired: "bg-amber-100 text-amber-800",
    open: "bg-emerald-100 text-emerald-800",
    in_progress: "bg-blue-100 text-blue-800",
    waiting_for_owner: "bg-amber-100 text-amber-800",
    closed: "bg-red-100 text-red-800",
    assigned: "bg-indigo-100 text-indigo-800",
    picked_up: "bg-blue-100 text-blue-800",
    out_for_delivery: "bg-violet-100 text-violet-800",
    delivered: "bg-emerald-100 text-emerald-800",
    approved: "bg-emerald-100 text-emerald-800",
    busy: "bg-orange-100 text-orange-800",
    offline: "bg-gray-200 text-gray-700",
  };
  return colors[status] ?? "bg-gray-100 text-gray-800";
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "...";
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (error && typeof error === "object" && "response" in error) {
    const err = error as { response?: { data?: { message?: string } } };
    return err.response?.data?.message ?? fallback;
  }
  return fallback;
}

export function getErrorStatus(error: unknown): number | null {
  if (error && typeof error === "object" && "response" in error) {
    const err = error as { response?: { status?: number } };
    return err.response?.status ?? null;
  }
  return null;
}

export function formatLimit(value: number): string {
  if (value < 0) return "\u221E";
  return String(value);
}
