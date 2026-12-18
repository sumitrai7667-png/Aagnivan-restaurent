import { all, get, newId, nowIso, run, tx } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { getBusinessHours, getSettings, type Settings } from "@/lib/settings";
import { addDays, addMinutesToTime, normalisePhone, todayInTz } from "@/lib/utils";
import { notifyReservation } from "@/lib/notifications";

import { RESERVATION_STATUSES, RESERVATION_STATUS_META, type ReservationStatus } from "@/lib/shared/status";
export { RESERVATION_STATUSES, RESERVATION_STATUS_META, type ReservationStatus };

export type ReservationRow = {
  id: string;
  reference: string;
  user_id: string | null;
  customer_name: string;
  phone: string;
  email: string;
  reserved_date: string;
  reserved_time: string;
  guests: number;
  special_requests: string;
  status: ReservationStatus;
  table_id: string | null;
  staff_note: string;
  created_at: string;
  updated_at: string;
};

const HOLDING: ReservationStatus[] = ["pending", "confirmed"];

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function totalSeats(): number {
  return get<{ s: number }>(`SELECT COALESCE(SUM(seats), 0) AS s FROM dining_tables WHERE is_active = 1`)?.s ?? 0;
}

/** Seats already held by reservations that overlap [start, start+duration). */
export function bookedSeats(settings: Settings, date: string, time: string, excludeReservationId?: string): number {
  const start = minutes(time);
  const end = start + settings.reservation_duration_minutes;
  const rows = all<{ guests: number; reserved_time: string }>(
    `SELECT guests, reserved_time FROM reservations
     WHERE reserved_date = ? AND status IN ('pending','confirmed') ${excludeReservationId ? "AND id <> ?" : ""}`,
    excludeReservationId ? [date, excludeReservationId] : [date]
  );
  return rows
    .filter((r) => {
      const rs = minutes(r.reserved_time);
      return rs < end && start < rs + settings.reservation_duration_minutes;
    })
    .reduce((sum, r) => sum + r.guests, 0);
}

export type Slot = { time: string; remainingSeats: number; available: boolean };

/** Slots derive from the owner-configured opening hours â€” never invented. */
export function slotsForDate(date: string): { configured: boolean; reason?: string; slots: Slot[] } {
  const settings = getSettings();
  const hours = getBusinessHours();
  const day = new Date(date + "T00:00:00Z").getUTCDay();
  const dayHours = hours.find((h) => h.day_of_week === day);
  const closed = all<{ date: string; reason: string }>(`SELECT date, reason FROM closed_dates WHERE date = ?`, [date]);
  if (closed.length) return { configured: true, reason: closed[0].reason || "Restaurant closed on this date", slots: [] };
  if (!dayHours || dayHours.is_closed || !dayHours.open_time || !dayHours.close_time) {
    return { configured: false, reason: "Opening hours for this day have not been configured yet.", slots: [] };
  }
  const capacity = totalSeats();
  if (capacity <= 0) {
    return { configured: false, reason: "Table capacity has not been configured yet.", slots: [] };
  }

  const step = Math.max(15, settings.reservation_slot_minutes);
  const lastStart = minutes(dayHours.close_time) - settings.reservation_duration_minutes;
  const slots: Slot[] = [];
  const today = todayInTz(settings.timezone);
  const nowMinutes = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: settings.timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .format(new Date())
      .replace(":", "")
  );

  for (let m = minutes(dayHours.open_time); m <= lastStart; m += step) {
    const time = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    if (date === today && m < nowMinutes + settings.reservation_min_lead_minutes) continue;
    const used = bookedSeats(settings, date, time);
    const remaining = Math.max(0, capacity - used);
    slots.push({ time, remainingSeats: remaining, available: remaining > 0 });
  }
  return { configured: true, slots };
}

export const RESERVATION_REF_PREFIX = "AGH-R";

function newReference(): string {
  for (let i = 0; i < 10; i++) {
    const ref = `${RESERVATION_REF_PREFIX}${Math.floor(1000 + Math.random() * 9000)}${String.fromCharCode(
      65 + Math.floor(Math.random() * 26)
    )}`;
    if (!get<{ id: string }>(`SELECT id FROM reservations WHERE reference = ?`, [ref])) return ref;
  }
  return `${RESERVATION_REF_PREFIX}${Date.now().toString().slice(-6)}`;
}

export type CreateReservationInput = {
  customerName: string;
  phone: string;
  email?: string;
  date: string;
  time: string;
  guests: number;
  specialRequests?: string;
  userId?: string | null;
};

/**
 * HYBRID confirmation. Inside a write-locked transaction the remaining seating
 * capacity for the overlapping window is recalculated, so two customers can
 * never both take the last table:
 *   â€¢ enough capacity   â†’ confirmed automatically
 *   â€¢ request exceeds it â†’ pending, queued for staff approval (never overbooked)
 */
export function createReservation(input: CreateReservationInput): { reservation: ReservationRow; autoConfirmed: boolean } {
  const settings = getSettings();
  if (settings.reservation_enabled !== 1) {
    throw new ApiError(503, "Table reservations are not open yet. Please call the restaurant.", "reservations_closed");
  }

  const name = input.customerName.trim().slice(0, 120);
  const phone = normalisePhone(input.phone);
  const guests = Math.floor(Number(input.guests));
  const email = (input.email ?? "").trim().slice(0, 160);
  const today = todayInTz(settings.timezone);

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.customerName = "Enter the guest name";
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = "Enter a valid 10-digit mobile number";
  if (!Number.isFinite(guests) || guests < 1) errors.guests = "Enter the number of guests";
  if (guests > settings.reservation_max_guests) {
    errors.guests = `For more than ${settings.reservation_max_guests} guests please call the restaurant`;
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid e-mail address";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) errors.date = "Choose a date";
  if (input.date < today) errors.date = "Choose today or a later date";
  if (input.date > addDays(today, settings.reservation_advance_days)) {
    errors.date = `Bookings open ${settings.reservation_advance_days} days ahead`;
  }
  if (!/^\d{2}:\d{2}$/.test(input.time)) errors.time = "Choose a time slot";
  if (Object.keys(errors).length) throw new ApiError(422, "Please check the highlighted fields.", "validation", errors);

  if (email && !settings.email) {
    // no-op: restaurant e-mail missing is a config issue, not a customer error
  }

  return tx(() => {
    const slotInfo = slotsForDate(input.date);
    if (!slotInfo.configured) {
      throw new ApiError(409, slotInfo.reason || "Reservations are not available on this date.", "slot_unconfigured");
    }
    const slot = slotInfo.slots.find((s) => s.time === input.time);
    if (!slot) {
      console.error("[reservation] slot rejected", { date: input.date, time: input.time, offered: slotInfo.slots.map((s) => s.time) });
      throw new ApiError(409, "That time slot is outside our reservation hours.", "slot_invalid", { time: "Pick an offered slot" });
    }

    const capacity = totalSeats();
    const used = bookedSeats(settings, input.date, input.time);
    const remaining = Math.max(0, capacity - used);
    const reference = newReference();
    const id = newId();

    // Capacity is re-checked here, inside the write lock.
    const autoConfirmed = remaining >= guests;
    const status: ReservationStatus = autoConfirmed ? "confirmed" : "pending";
    const staffNote = autoConfirmed
      ? ""
      : `Needs staff review: ${guests} guests requested, ${remaining} seat(s) free at ${input.time}.`;

    run(
      `INSERT INTO reservations (id, reference, user_id, customer_name, phone, email, reserved_date, reserved_time,
        guests, special_requests, status, staff_note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        reference,
        input.userId ?? null,
        name,
        phone,
        email,
        input.date,
        input.time,
        guests,
        (input.specialRequests ?? "").slice(0, 500),
        status,
        staffNote,
        nowIso(),
        nowIso(),
      ]
    );
    run(
      `INSERT INTO reservation_status_history (id, reservation_id, status, note, created_at) VALUES (?, ?, ?, ?, ?)`,
      [newId(), id, status, autoConfirmed ? "Auto-confirmed (capacity available)" : "Awaiting staff approval", nowIso()]
    );

    // Assign seats only for automatic confirmations where the whole party fits.
    if (autoConfirmed) {
      const free = freeTables(settings, input.date, input.time, guests, id);
      if (free.length) {
        run(`UPDATE reservations SET table_id = ? WHERE id = ?`, [free[0].id, id]);
        for (const t of free) {
          run(`INSERT OR IGNORE INTO reservation_tables (reservation_id, table_id) VALUES (?, ?)`, [id, t.id]);
        }
      }
    }

    return { reservation: get<ReservationRow>(`SELECT * FROM reservations WHERE id = ?`, [id])!, autoConfirmed };
  });
}

/** Tables that are not allocated to an overlapping confirmed/pending reservation. */
export function freeTables(settings: Settings, date: string, time: string, guests: number, excludeId?: string) {
  const tables = all<{ id: string; label: string; seats: number; zone: string }>(
    `SELECT id, label, seats, zone FROM dining_tables WHERE is_active = 1 ORDER BY seats ASC, label ASC`
  );
  const taken = new Set(
    all<{ table_id: string }>(
      `SELECT rt.table_id AS table_id FROM reservation_tables rt
       JOIN reservations r ON r.id = rt.reservation_id
       WHERE r.reserved_date = ? AND r.status IN ('pending','confirmed') ${excludeId ? "AND r.id <> ?" : ""}`,
      excludeId ? [date, excludeId] : [date]
    ).map((r) => r.table_id)
  );
  const start = minutes(time);
  const overlapping = all<{ table_id: string; reserved_time: string }>(
    `SELECT rt.table_id, r.reserved_time FROM reservation_tables rt
     JOIN reservations r ON r.id = rt.reservation_id
     WHERE r.reserved_date = ? AND r.status IN ('pending','confirmed') ${excludeId ? "AND r.id <> ?" : ""}`,
    excludeId ? [date, excludeId] : [date]
  ).filter((r) => {
    const rs = minutes(r.reserved_time);
    return rs < start + settings.reservation_duration_minutes && start < rs + settings.reservation_duration_minutes;
  });
  for (const o of overlapping) taken.add(o.table_id);

  // Greedy: smallest combination of free tables that seats the party.
  const freeSorted = tables.filter((t) => !taken.has(t.id)).sort((a, b) => b.seats - a.seats);
  const chosen: typeof freeSorted = [];
  let total = 0;
  for (const t of freeSorted) {
    if (total >= guests) break;
    chosen.push(t);
    total += t.seats;
  }
  return total >= guests ? chosen : [];
}

export function getReservation(id: string) {
  return get<ReservationRow>(`SELECT * FROM reservations WHERE id = ?`, [id]);
}

export function getReservationByReference(reference: string) {
  return get<ReservationRow>(`SELECT * FROM reservations WHERE UPPER(reference) = ?`, [reference.toUpperCase()]);
}

const ALLOWED: Record<ReservationStatus, ReservationStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["seated", "completed", "cancelled", "no_show"],
  rejected: [],
  cancelled: [],
  seated: ["completed", "no_show"],
  completed: [],
  no_show: [],
};

export async function updateReservationStatus(input: {
  id: string;
  status: ReservationStatus;
  actorId?: string | null;
  note?: string;
  tableId?: string | null;
}) {
  const res = getReservation(input.id);
  if (!res) throw new ApiError(404, "Reservation not found.", "not_found");
  if (!(ALLOWED[res.status] ?? []).includes(input.status)) {
    throw new ApiError(409, `Cannot move a ${res.status} reservation to ${input.status}.`, "invalid_transition");
  }

  tx(() => {
    const settings = getSettings();
    if (input.status === "confirmed") {
      // Re-validate capacity at approval time.
      const used = bookedSeats(settings, res.reserved_date, res.reserved_time, res.id);
      if (used + res.guests > totalSeats()) {
        throw new ApiError(409, "Not enough seats to confirm this booking â€” reduce the party or choose another slot.", "over_capacity");
      }
    }
    run(`UPDATE reservations SET status = ?, staff_note = COALESCE(NULLIF(?, ''), staff_note), table_id = COALESCE(?, table_id), updated_at = ? WHERE id = ?`, [
      input.status,
      input.note ?? "",
      input.tableId ?? null,
      nowIso(),
      res.id,
    ]);
    run(`INSERT INTO reservation_status_history (id, reservation_id, status, note, changed_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [
      newId(),
      res.id,
      input.status,
      (input.note ?? "").slice(0, 300),
      input.actorId ?? null,
      nowIso(),
    ]);

    if (input.status === "confirmed" && !res.table_id && !input.tableId) {
      const free = freeTables(settings, res.reserved_date, res.reserved_time, res.guests, res.id);
      if (free.length) {
        run(`UPDATE reservations SET table_id = ? WHERE id = ?`, [free[0].id, res.id]);
        for (const t of free) {
          run(`INSERT OR IGNORE INTO reservation_tables (reservation_id, table_id) VALUES (?, ?)`, [res.id, t.id]);
        }
      }
    }
  });

  const updated = getReservation(res.id)!;
  await notifyReservation(updated);
  return updated;
}

export function listReservations(filters: { date?: string; status?: string; from?: string; q?: string; limit?: number; offset?: number } = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (filters.date) {
    where.push(`reserved_date = ?`);
    params.push(filters.date);
  }
  if (filters.from) {
    where.push(`reserved_date >= ?`);
    params.push(filters.from);
  }
  if (filters.status && filters.status !== "all") {
    if (filters.status === "upcoming") {
      where.push(`status IN ('pending','confirmed','seated') AND reserved_date >= ?`);
      params.push(todayInTz());
    } else {
      where.push(`status = ?`);
      params.push(filters.status);
    }
  }
  if (filters.q) {
    where.push(`(reference LIKE ? OR customer_name LIKE ? OR phone LIKE ?)`);
    const like = `%${filters.q}%`;
    params.push(like, like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const rows = all<ReservationRow & { table_label: string | null }>(
    `SELECT r.*, t.label AS table_label FROM reservations r
     LEFT JOIN dining_tables t ON t.id = r.table_id
     ${whereSql} ORDER BY r.reserved_date ASC, r.reserved_time ASC LIMIT ? OFFSET ?`,
    [...params, Math.min(filters.limit ?? 100, 200), Math.max(filters.offset ?? 0, 0)]
  );
  return rows;
}

export function reservationCounts() {
  const today = todayInTz();
  const row = get<{ pending: number; today: number; upcoming: number; seated: number }>(
    `SELECT
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN reserved_date = ? AND status IN ('pending','confirmed','seated') THEN 1 ELSE 0 END) AS today,
       SUM(CASE WHEN reserved_date >= ? AND status IN ('pending','confirmed') THEN 1 ELSE 0 END) AS upcoming,
       SUM(CASE WHEN status = 'seated' THEN 1 ELSE 0 END) AS seated
     FROM reservations`,
    [today, today]
  );
  return {
    pending: row?.pending ?? 0,
    today: row?.today ?? 0,
    upcoming: row?.upcoming ?? 0,
    seated: row?.seated ?? 0,
  };
}

export { addMinutesToTime };
