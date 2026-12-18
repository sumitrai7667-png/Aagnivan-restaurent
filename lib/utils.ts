import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ------------------------------------------------------------------ money -- */

/** Formats paise as an INR string, e.g. 129900 → "₹1,299". */
export function inr(paise: number, opts: { withDecimals?: boolean } = {}): string {
  const rupees = (paise ?? 0) / 100;
  const hasPaise = Math.round(paise) % 100 !== 0;
  const showDecimals = opts.withDecimals ?? hasPaise;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

/** Rupees (number) → paise integer, rounding safely. */
export function toPaise(rupees: number | string): number {
  const n = typeof rupees === "string" ? Number(rupees.replace(/[^0-9.]/g, "")) : rupees;
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function toRupees(paise: number): number {
  return Math.round(paise) / 100;
}

/* -------------------------------------------------------------- date/time -- */

export const TZ = "Asia/Kolkata";

/** Today's date in the restaurant timezone as YYYY-MM-DD. */
export function todayInTz(tz = TZ): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts;
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDateLong(isoDate: string, locale = "en-IN"): string {
  const d = new Date(isoDate + "T00:00:00Z");
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function formatTime12h(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m || 0).padStart(2, "0")} ${suffix}`;
}

/**
 * Time-of-day salutation in the restaurant timezone: "Good morning" before noon,
 * "Good afternoon" until 5pm, "Good evening" after that.
 */
export function greetingWord(tz = TZ, when: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(when),
  );
  if (!Number.isFinite(hour)) return "Hello";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Formats a stored SQLite timestamp (UTC, "YYYY-MM-DD HH:MM:SS") for humans. */
export function formatDateTime(value: string | null | undefined, tz = TZ): string {
  if (!value) return "—";
  const iso = value.includes("T") ? value : value.replace(" ", "T") + "Z";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: tz,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function minutesBetween(aHHMM: string, bHHMM: string): number {
  const [ah, am] = aHHMM.split(":").map(Number);
  const [bh, bm] = bHHMM.split(":").map(Number);
  return bh * 60 + bm - (ah * 60 + am);
}

export function addMinutesToTime(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (h * 60 + m + minutes + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/* ------------------------------------------------------------------- text -- */

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}

/** Escapes text before it is embedded in generated SQL LIKE patterns. */
export function likeEscape(s: string): string {
  return s.replace(/[\\%_]/g, (c) => "\\" + c);
}

export function normalisePhone(input: string): string {
  const digits = (input || "").replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function isValidIndianMobile(input: string): boolean {
  return /^[6-9]\d{9}$/.test(normalisePhone(input));
}

export function maskPhone(phone: string): string {
  const p = normalisePhone(phone);
  return p.length === 10 ? `+91 ${p.slice(0, 3)}•••${p.slice(-3)}` : phone;
}
