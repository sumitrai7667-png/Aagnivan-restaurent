import { z } from "zod";
import { all, get, newId, nowIso, run, tx } from "@/lib/db";
import { ApiError, assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/auth/session";
import { addressSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, "Please sign in to manage addresses.", "unauthenticated");
  return user;
}

export async function GET() {
  try {
    const user = await requireUser();
    const rows = all(`SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`, [user.id]);
    return jsonOk({ addresses: rows });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    enforceRateLimit(`address:${clientIp(req)}`, 20, 600);
    const input = addressSchema.parse(await req.json().catch(() => ({})));
    const count = get<{ c: number }>(`SELECT COUNT(*) AS c FROM customer_addresses WHERE user_id = ?`, [user.id])?.c ?? 0;
    if (count >= 10) throw new ApiError(409, "You can save up to 10 addresses. Delete one first.", "address_limit");

    const id = newId();
    tx(() => {
      if (input.isDefault || count === 0) {
        run(`UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?`, [user.id]);
      }
      run(
        `INSERT INTO customer_addresses (id, user_id, label, recipient_name, phone, line1, line2, city, pincode, is_default, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          user.id,
          (input.label || "Home").slice(0, 40),
          input.recipientName,
          input.phone,
          input.line1,
          input.line2 ?? "",
          input.city,
          input.pincode,
          input.isDefault || count === 0 ? 1 : 0,
          nowIso(),
        ]
      );
    });
    return jsonOk({ id });
  } catch (error) {
    return handleError(error);
  }
}

const patchSchema = addressSchema.partial().extend({ id: z.string().min(10) });

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const input = patchSchema.parse(await req.json().catch(() => ({})));
    const existing = get<{ id: string }>(`SELECT id FROM customer_addresses WHERE id = ? AND user_id = ?`, [input.id, user.id]);
    if (!existing) throw new ApiError(404, "Address not found.", "not_found");

    tx(() => {
      if (input.isDefault) run(`UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?`, [user.id]);
      const map: Record<string, string> = {
        label: "label",
        recipientName: "recipient_name",
        phone: "phone",
        line1: "line1",
        line2: "line2",
        city: "city",
        pincode: "pincode",
        isDefault: "is_default",
      };
      const entries = Object.entries(input).filter(([k]) => k !== "id" && map[k] !== undefined);
      if (!entries.length) return;
      run(
        `UPDATE customer_addresses SET ${entries.map(([k]) => `${map[k]} = ?`).join(", ")} WHERE id = ? AND user_id = ?`,
        [...entries.map(([, v]) => (typeof v === "boolean" ? (v ? 1 : 0) : v)), input.id, user.id]
      );
    });
    return jsonOk({ updated: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Address id is required.", "bad_request");
    const result = run(`DELETE FROM customer_addresses WHERE id = ? AND user_id = ?`, [id, user.id]);
    if (result.changes === 0) throw new ApiError(404, "Address not found.", "not_found");
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
