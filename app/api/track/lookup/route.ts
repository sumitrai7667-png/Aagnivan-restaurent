import { z } from "zod";
import { get, all } from "@/lib/db";
import { ApiError, assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { normalisePhone } from "@/lib/utils";

const schema = z.object({
  reference: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(6).max(20),
});

/**
 * Verifies order or reservation ownership with order-number/reference + the phone
 * used at booking. Only then is the non-guessable tracking link returned.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    enforceRateLimit(`track:${clientIp(req)}`, 12, 600);
    const input = schema.parse(await req.json().catch(() => ({})));
    const phone = normalisePhone(input.phone);
    const ref = input.reference.trim().toUpperCase();

    const order = get<{ id: string; tracking_token: string; customer_phone: string; order_number: string }>(
      `SELECT id, tracking_token, customer_phone, order_number FROM orders WHERE UPPER(order_number) = ?`,
      [ref]
    );
    if (order && normalisePhone(order.customer_phone) === phone) {
      return jsonOk({ kind: "order" as const, trackingToken: order.tracking_token, orderNumber: order.order_number });
    }

    const reservation = get<{
      id: string;
      reference: string;
      phone: string;
      reserved_date: string;
      reserved_time: string;
      guests: number;
      status: string;
      customer_name: string;
      staff_note: string;
    }>(`SELECT id, reference, phone, reserved_date, reserved_time, guests, status, customer_name, staff_note FROM reservations WHERE UPPER(reference) = ?`, [ref]);

    if (reservation && normalisePhone(reservation.phone) === phone) {
      const tables = all<{ label: string }>(
        `SELECT t.label FROM reservation_tables rt JOIN dining_tables t ON t.id = rt.table_id WHERE rt.reservation_id = ?`,
        [reservation.id]
      );
      return jsonOk({
        kind: "reservation" as const,
        reservation: {
          reference: reservation.reference,
          name: reservation.customer_name,
          date: reservation.reserved_date,
          time: reservation.reserved_time,
          guests: reservation.guests,
          status: reservation.status,
          note: reservation.staff_note,
          tables: tables.map((t) => t.label),
        },
      });
    }

    throw new ApiError(404, "We could not find a booking with that number and mobile number.", "not_found");
  } catch (error) {
    return handleError(error);
  }
}
