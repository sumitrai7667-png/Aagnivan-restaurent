import { z } from "zod";
import { all, run } from "@/lib/db";
import { assertSameOrigin, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

const schema = z.object({
  hours: z
    .array(
      z.object({
        day_of_week: z.coerce.number().int().min(0).max(6),
        is_closed: z.boolean(),
        open_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
        close_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
      })
    )
    .length(7),
});

export async function PUT(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "settings.manage");
    const input = schema.parse(await req.json().catch(() => ({})));

    for (const day of input.hours) {
      const closed = day.is_closed || !day.open_time || !day.close_time;
      run(
        `UPDATE business_hours SET is_closed = ?, open_time = ?, close_time = ? WHERE day_of_week = ?`,
        [closed ? 1 : 0, closed ? null : day.open_time, closed ? null : day.close_time, day.day_of_week]
      );
    }
    return jsonOk({ saved: true, hours: all(`SELECT * FROM business_hours ORDER BY day_of_week`) });
  } catch (error) {
    return handleError(error);
  }
}
