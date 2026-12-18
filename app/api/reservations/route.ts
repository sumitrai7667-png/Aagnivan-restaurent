import { createReservation } from "@/lib/reservations";
import { reservationSchema } from "@/lib/validation/schemas";
import { ApiError, assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/auth/session";
import { notifyReservation } from "@/lib/notifications";
import { getSettings } from "@/lib/settings";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    enforceRateLimit(`reservation:${clientIp(req)}`, 15, 600);
    const body = await req.json().catch(() => ({}));
    const input = reservationSchema.parse(body);
    const user = await getSessionUser();
    if (!getSettings().reservation_enabled) {
      throw new ApiError(503, "Table reservations are not open yet. Please call the restaurant.", "reservations_closed");
    }

    const { reservation, autoConfirmed } = createReservation({ ...input, userId: user?.id ?? null });
    await notifyReservation(reservation).catch((error) => console.error("[reservation] notify failed", error));

    return jsonOk({
      reservation: {
        id: reservation.id,
        reference: reservation.reference,
        status: reservation.status,
        date: reservation.reserved_date,
        time: reservation.reserved_time,
        guests: reservation.guests,
        tableLabel: reservation.table_id ? null : null,
      },
      autoConfirmed,
    });
  } catch (error) {
    return handleError(error);
  }
}
