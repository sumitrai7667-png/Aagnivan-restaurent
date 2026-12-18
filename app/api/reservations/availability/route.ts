import { slotsForDate, totalSeats } from "@/lib/reservations";
import { getSettings } from "@/lib/settings";
import { addDays, todayInTz } from "@/lib/utils";
import { handleError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Public slot availability. Returns no seats remaining for any unconfigured day. */
export async function GET(req: Request) {
  try {
    const settings = getSettings();
    const url = new URL(req.url);
    const date = url.searchParams.get("date") || todayInTz(settings.timezone);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return jsonOk({ date, slots: [], configured: false, reason: "Choose a valid date.", maxDate: addDays(todayInTz(), settings.reservation_advance_days) });
    }

    const result = slotsForDate(date);
    return jsonOk({
      date,
      enabled: settings.reservation_enabled === 1,
      configured: result.configured,
      reason: result.reason ?? null,
      slots: result.slots,
      seats: totalSeats(),
      maxGuests: settings.reservation_max_guests,
      minDate: todayInTz(settings.timezone),
      maxDate: addDays(todayInTz(settings.timezone), settings.reservation_advance_days),
    });
  } catch (error) {
    return handleError(error);
  }
}
