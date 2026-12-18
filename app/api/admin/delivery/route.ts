import { z } from "zod";
import { ApiError, assertSameOrigin, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { all, get, newId, run } from "@/lib/db";
import { deliveryZoneSchema } from "@/lib/validation/schemas";
import { toPaise } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdminApi(req, "delivery.manage");
    return jsonOk({ zones: all(`SELECT * FROM delivery_zones ORDER BY name`) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "delivery.manage");
    const input = deliveryZoneSchema.parse(await req.json().catch(() => ({})));
    const id = newId();
    run(
      `INSERT INTO delivery_zones (id, name, pincode_prefix, charge_paise, min_order_paise, eta_minutes, is_active, is_demo, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))`,
      [
        id,
        input.name,
        input.pincodePrefix ?? "",
        toPaise(input.chargeRupees),
        toPaise(input.minOrderRupees ?? 0),
        input.etaMinutes ?? 40,
        input.isActive === false ? 0 : 1,
      ]
    );
    return jsonOk({ id });
  } catch (error) {
    return handleError(error);
  }
}

const patchSchema = z.object({
  id: z.string().min(10),
  name: z.string().trim().min(2).max(80).optional(),
  chargeRupees: z.coerce.number().min(0).max(5000).optional(),
  minOrderRupees: z.coerce.number().min(0).max(100000).optional(),
  etaMinutes: z.coerce.number().int().min(5).max(240).optional(),
  pincodePrefix: z.string().trim().max(6).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "delivery.manage");
    const input = patchSchema.parse(await req.json().catch(() => ({})));
    const map: Record<string, string> = {
      name: "name",
      etaMinutes: "eta_minutes",
      pincodePrefix: "pincode_prefix",
      isActive: "is_active",
    };
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const [key, column] of Object.entries(map)) {
      const value = (input as Record<string, unknown>)[key];
      if (value === undefined) continue;
      sets.push(`${column} = ?`);
      params.push(typeof value === "boolean" ? (value ? 1 : 0) : value);
    }
    if (input.chargeRupees !== undefined) {
      sets.push("charge_paise = ?");
      params.push(toPaise(input.chargeRupees));
    }
    if (input.minOrderRupees !== undefined) {
      sets.push("min_order_paise = ?");
      params.push(toPaise(input.minOrderRupees));
    }
    if (!sets.length) return jsonOk({ updated: false });
    run(`UPDATE delivery_zones SET ${sets.join(", ")} WHERE id = ?`, [...params, input.id]);
    return jsonOk({ updated: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "delivery.manage");
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Zone id is required.", "bad_request");
    const used = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE delivery_zone_id = ?`, [id])?.c ?? 0;
    if (used > 0) {
      run(`UPDATE delivery_zones SET is_active = 0 WHERE id = ?`, [id]);
      return jsonOk({ deactivated: true, reason: "Zone has past orders, so it was deactivated instead of deleted." });
    }
    run(`DELETE FROM delivery_zones WHERE id = ?`, [id]);
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
