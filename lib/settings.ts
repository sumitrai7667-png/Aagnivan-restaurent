import { cache } from "react";
import { all, get, run, nowIso } from "@/lib/db";
import { TZ, todayInTz } from "@/lib/utils";

export type Settings = {
  id: number;
  legal_name: string;
  brand_name: string;
  cuisine_label: string;
  tagline_en: string;
  tagline_hi: string;
  hero_headline_en: string;
  hero_headline_hi: string;
  hero_sub_en: string;
  hero_sub_hi: string;
  about_en: string;
  about_hi: string;
  phone_primary: string;
  phone_secondary: string;
  whatsapp_number: string;
  email: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  maps_url: string;
  maps_embed_url: string;
  latitude: number | null;
  longitude: number | null;
  instagram_url: string;
  facebook_url: string;
  google_review_url: string;
  logo_url: string;
  hero_image_url: string;
  about_image_url: string;
  currency: string;
  timezone: string;
  tax_percent: number;
  tax_label: string;
  service_charge_percent: number;
  packaging_charge_paise: number;
  default_delivery_fee_paise: number;
  min_order_paise: number;
  delivery_enabled: number;
  pickup_enabled: number;
  dinein_enabled: number;
  cod_enabled: number;
  online_payment_enabled: number;
  is_accepting_orders: number;
  reservation_enabled: number;
  reservation_slot_minutes: number;
  reservation_duration_minutes: number;
  reservation_max_guests: number;
  reservation_advance_days: number;
  reservation_min_lead_minutes: number;
  notify_email: string;
  notify_whatsapp: string;
  alert_on_new_order: number;
  demo_mode: number;
  setup_complete: number;
  seo_title_en: string;
  seo_title_hi: string;
  seo_description_en: string;
  seo_description_hi: string;
  ga_measurement_id: string;
  updated_at: string;
};

export type BusinessHour = {
  id: string;
  day_of_week: number;
  open_time: string | null;
  close_time: string | null;
  is_closed: number;
};

const FALLBACK: Settings = {
  id: 1,
  legal_name: "",
  brand_name: "Agnivaan Grill House",
  cuisine_label: "",
  tagline_en: "",
  tagline_hi: "",
  hero_headline_en: "WHERE FIRE MEETS FLAVOUR.",
  hero_headline_hi: "जहाँ आग और स्वाद मिलते हैं।",
  hero_sub_en: "",
  hero_sub_hi: "",
  about_en: "",
  about_hi: "",
  phone_primary: "",
  phone_secondary: "",
  whatsapp_number: "",
  email: "",
  address_line1: "Barganda Chowk, Power House Road",
  address_line2: "Near SSVM",
  city: "Giridih",
  state: "Jharkhand",
  pincode: "815301",
  maps_url: "",
  maps_embed_url: "",
  latitude: null,
  longitude: null,
  instagram_url: "",
  facebook_url: "",
  google_review_url: "",
  logo_url: "",
  hero_image_url: "",
  about_image_url: "",
  currency: "INR",
  timezone: TZ,
  tax_percent: 0,
  tax_label: "GST",
  service_charge_percent: 0,
  packaging_charge_paise: 0,
  default_delivery_fee_paise: 0,
  min_order_paise: 0,
  delivery_enabled: 0,
  pickup_enabled: 1,
  dinein_enabled: 0,
  cod_enabled: 0,
  online_payment_enabled: 0,
  is_accepting_orders: 1,
  reservation_enabled: 0,
  reservation_slot_minutes: 60,
  reservation_duration_minutes: 90,
  reservation_max_guests: 12,
  reservation_advance_days: 30,
  reservation_min_lead_minutes: 60,
  notify_email: "",
  notify_whatsapp: "",
  alert_on_new_order: 1,
  demo_mode: 1,
  setup_complete: 0,
  seo_title_en: "",
  seo_title_hi: "",
  seo_description_en: "",
  seo_description_hi: "",
  ga_measurement_id: "",
  updated_at: "",
};

export const getSettings = cache((): Settings => {
  const row = get<Settings>("SELECT * FROM restaurant_settings WHERE id = 1");
  return row ? { ...FALLBACK, ...row } : FALLBACK;
});

export const getBusinessHours = cache((): BusinessHour[] => {
  return all<BusinessHour>("SELECT * FROM business_hours ORDER BY day_of_week ASC");
});

export function updateSettings(patch: Partial<Record<keyof Settings, unknown>>) {
  const allowed = new Set(Object.keys(FALLBACK));
  const entries = Object.entries(patch).filter(([k]) => allowed.has(k) && k !== "id" && k !== "updated_at");
  if (!entries.length) return;
  const sets = entries.map(([k]) => `${k} = ?`).join(", ");
  run(`UPDATE restaurant_settings SET ${sets}, updated_at = ? WHERE id = 1`, [
    ...entries.map(([, v]) => (typeof v === "boolean" ? (v ? 1 : 0) : v)),
    nowIso(),
  ]);
}

export function fullAddress(s: Settings): string {
  return [s.address_line1, s.address_line2, `${s.city} ${s.pincode}`.trim(), s.state]
    .map((p) => (p || "").trim())
    .filter(Boolean)
    .join(", ");
}

export function hasVerifiedContact(s: Settings): boolean {
  return Boolean(s.phone_primary);
}

/** Payment gateway is only "available" when the owner supplied keys AND enabled it. */
export function onlinePaymentsAvailable(s: Settings): boolean {
  return Boolean(
    s.online_payment_enabled &&
      process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET
  );
}

export type OpenState = {
  known: boolean;
  open: boolean;
  todayHours: BusinessHour | null;
  label: string;
};

/** Never guesses: if hours are not configured, `known` is false. */
const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function openState(s: Settings, hours: BusinessHour[], now = new Date()): OpenState {
  const tz = s.timezone || TZ;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const rawHour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minutePart = parts.find((p) => p.type === "minute")?.value ?? "00";
  const dayIndex = WEEKDAY_INDEX[weekday] ?? 0;

  const todayHours = hours.find((h) => h.day_of_week === dayIndex) ?? null;
  const closedToday = all<{ date: string }>("SELECT date FROM closed_dates WHERE date = ?", [todayInTz(tz)]).length > 0;
  if (closedToday) {
    return { known: true, open: false, todayHours, label: "Closed today" };
  }
  if (!todayHours || todayHours.is_closed || !todayHours.open_time || !todayHours.close_time) {
    return { known: false, open: false, todayHours, label: "Hours to be confirmed" };
  }
  // Intl can report midnight as "24" — normalise before comparing.
  const hour = rawHour === "24" ? "00" : rawHour.padStart(2, "0");
  const current = `${hour}:${minutePart}`;
  // Overnight service windows (e.g. 18:00 → 01:00) are supported.
  const open = todayHours.close_time > todayHours.open_time
    ? current >= todayHours.open_time && current < todayHours.close_time
    : current >= todayHours.open_time || current < todayHours.close_time;
  return {
    known: true,
    open,
    todayHours,
    label: open ? "Open now" : "Closed now",
  };
}

export type SetupTask = {
  key: string;
  label_en: string;
  label_hi: string;
  category: string;
  is_done: number;
  is_required: number;
};

/**
 * Derives the onboarding checklist from live data, so it can never claim a task
 * is complete when the underlying configuration is still missing.
 */
export function setupChecklist(): Array<SetupTask & { complete: boolean }> {
  const s = getSettings();
  const tasks = all<SetupTask>("SELECT * FROM setup_tasks ORDER BY category, key");
  const menuCount = get<{ c: number }>(
    "SELECT COUNT(*) AS c FROM menu_items WHERE is_archived = 0 AND is_demo = 0"
  )?.c ?? 0;
  const photoCount = get<{ c: number }>("SELECT COUNT(*) AS c FROM gallery_images WHERE is_demo = 0")?.c ?? 0;
  const tableCount = get<{ c: number }>("SELECT COUNT(*) AS c FROM dining_tables WHERE is_active = 1")?.c ?? 0;
  const demoCount =
    get<{ c: number }>("SELECT COUNT(*) AS c FROM menu_items WHERE is_demo = 1")?.c ?? 0;
  const hoursConfigured = get<{ c: number }>(
    "SELECT COUNT(*) AS c FROM business_hours WHERE is_closed = 0"
  )?.c ?? 0;
  const zoneCount = get<{ c: number }>(
    "SELECT COUNT(*) AS c FROM delivery_zones WHERE is_active = 1"
  )?.c ?? 0;

  const complete: Record<string, boolean> = {
    business_identity: Boolean(s.legal_name && s.brand_name),
    contact_phone: Boolean(s.phone_primary),
    whatsapp: Boolean(s.whatsapp_number),
    email: Boolean(s.email),
    address: Boolean(s.address_line1 && s.pincode),
    opening_hours: hoursConfigured >= 7,
    logo: Boolean(s.logo_url),
    menu_items: menuCount >= 8,
    menu_photos: photoCount >= 3,
    taxes: s.tax_percent > 0,
    delivery: s.delivery_enabled === 1 && zoneCount > 0,
    tables: tableCount > 0,
    reservations: s.reservation_enabled === 1,
    payments: onlinePaymentsAvailable(s),
    notifications: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.EMAIL_API_KEY),
    demo_purge: demoCount === 0,
    go_live: s.demo_mode === 0 && s.setup_complete === 1,
  };

  return tasks.map((t) => ({ ...t, complete: Boolean(complete[t.key]) }));
}

export function setupProgress() {
  const s = getSettings();
  const items = setupChecklist();
  const required = items.filter((i) => i.is_required);
  const done = required.filter((i) => i.complete).length;
  return { items, total: required.length, done, percent: required.length ? Math.round((done / required.length) * 100) : 0, settings: s };
}

/** Client-safe subset — never contains secrets or internal flags an attacker can abuse. */
export function publicConfig(s: Settings) {
  return {
    brandName: s.brand_name,
    cuisineLabel: s.cuisine_label,
    phone: s.phone_primary,
    whatsapp: s.whatsapp_number,
    email: s.email,
    address: fullAddress(s),
    mapsUrl: s.maps_url,
    taxPercent: s.tax_percent,
    taxLabel: s.tax_label,
    packagingChargePaise: s.packaging_charge_paise,
    minOrderPaise: s.min_order_paise,
    deliveryEnabled: s.delivery_enabled === 1,
    pickupEnabled: s.pickup_enabled === 1,
    dineinEnabled: s.dinein_enabled === 1,
    codEnabled: s.cod_enabled === 1,
    onlinePaymentEnabled: onlinePaymentsAvailable(s),
    acceptingOrders: s.is_accepting_orders === 1,
    reservationsEnabled: s.reservation_enabled === 1,
    reservationMaxGuests: s.reservation_max_guests,
    reservationAdvanceDays: s.reservation_advance_days,
    demoMode: s.demo_mode === 1,
    timezone: s.timezone,
  };
}

export type PublicConfig = ReturnType<typeof publicConfig>;
