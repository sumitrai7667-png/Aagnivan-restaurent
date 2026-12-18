import { z } from "zod";
import crypto from "node:crypto";
import { ApiError, assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { all, get, newId, run } from "@/lib/db";
import { tableSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdminApi(req, "tables.manage");
    const rows = all(
      `SELECT t.*, (SELECT COUNT(*) FROM reservations r WHERE r.table_id = t.id AND r.status IN ('pending','confirmed','seated')) AS active_bookings
       FROM dining_tables t ORDER BY t.label`
    );
    return jsonOk({ tables: rows });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "tables.manage");
    const input = tableSchema.parse(await req.json().catch(() => ({})));
    if (get<{ id: string }>(`SELECT id FROM dining_tables WHERE UPPER(label) = UPPER(?)`, [input.label])) {
      throw new ApiError(409, "A table with that label already exists.", "duplicate_label", { label: "Already used" });
    }
    const id = newId();
    run(
      `INSERT INTO dining_tables (id, label, seats, zone, is_active, qr_token, is_demo, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, datetime('now'))`,
      [id, input.label, input.seats, input.zone ?? "", input.isActive === false ? 0 : 1, crypto.randomUUID().replace(/-/g, "")]
    );
    audit({ actorId: user.id, actorLabel: user.full_name, action: "table.create", entity: "dining_tables", entityId: id });
    return jsonOk({ id });
  } catch (error) {
    return handleError(error);
  }
}

const patchSchema = z.object({
  id: z.string().min(10),
  label: z.string().trim().min(1).max(20).optional(),
  seats: z.coerce.number().int().min(1).max(40).optional(),
  zone: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
  regenerateToken: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "tables.manage");
    const input = patchSchema.parse(await req.json().catch(() => ({})));
    const existing = get<{ id: string }>(`SELECT id FROM dining_tables WHERE id = ?`, [input.id]);
    if (!existing) throw new ApiError(404, "Table not found.", "not_found");

    const sets: string[] = [];
    const params: unknown[] = [];
    if (input.label !== undefined) {
      if (get<{ id: string }>(`SELECT id FROM dining_tables WHERE UPPER(label) = UPPER(?) AND id <> ?`, [input.label, input.id])) {
        throw new ApiError(409, "Another table already uses that label.", "duplicate_label");
      }
      sets.push("label = ?");
      params.push(input.label);
    }
    if (input.seats !== undefined) {
      sets.push("seats = ?");
      params.push(input.seats);
    }
    if (input.zone !== undefined) {
      sets.push("zone = ?");
      params.push(input.zone);
    }
    if (input.isActive !== undefined) {
      sets.push("is_active = ?");
      params.push(input.isActive ? 1 : 0);
    }
    if (input.regenerateToken) {
      sets.push("qr_token = ?");
      params.push(crypto.randomUUID().replace(/-/g, ""));
    }
    if (!sets.length) return jsonOk({ updated: false });
    run(`UPDATE dining_tables SET ${sets.join(", ")} WHERE id = ?`, [...params, input.id]);
    audit({ actorId: user.id, actorLabel: user.full_name, action: "table.update", entity: "dining_tables", entityId: input.id, meta: input });
    return jsonOk({ updated: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "tables.manage");
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Table id is required.", "bad_request");
    const bookings = get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM reservations WHERE table_id = ? AND status IN ('pending','confirmed','seated')`,
      [id]
    )?.c ?? 0;
    if (bookings > 0) {
      run(`UPDATE dining_tables SET is_active = 0 WHERE id = ?`, [id]);
      return jsonOk({ deactivated: true, reason: "Table has live reservations, so it was deactivated instead of deleted." });
    }
    run(`DELETE FROM dining_tables WHERE id = ?`, [id]);
    audit({ actorId: user.id, actorLabel: user.full_name, action: "table.delete", entity: "dining_tables", entityId: id });
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
