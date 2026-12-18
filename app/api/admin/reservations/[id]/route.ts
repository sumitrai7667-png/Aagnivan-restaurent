import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { updateReservationStatus, type ReservationStatus } from "@/lib/reservations";

const schema = z.object({
  status: z.enum(["confirmed", "rejected", "cancelled", "seated", "completed", "no_show"]),
  note: z.string().max(300).optional(),
  tableId: z.string().max(60).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "reservations.manage");
    const { id } = await params;
    const input = schema.parse(await req.json().catch(() => ({})));

    const updated = await updateReservationStatus({
      id,
      status: input.status as ReservationStatus,
      note: input.note,
      actorId: user.id,
      tableId: input.tableId ?? null,
    });

    audit({
      actorId: user.id,
      actorLabel: user.full_name,
      action: "reservation.status",
      entity: "reservations",
      entityId: id,
      meta: { status: input.status, note: input.note ?? "" },
    });

    return jsonOk({ id: updated.id, status: updated.status, tableId: updated.table_id });
  } catch (error) {
    return handleError(error);
  }
}
