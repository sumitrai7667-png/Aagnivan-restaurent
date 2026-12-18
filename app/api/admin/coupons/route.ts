import { z } from "zod";
import { ApiError, assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { all, get, newId, run } from "@/lib/db";
import { couponSchema } from "@/lib/validation/schemas";
import { toPaise } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdminApi(req, "coupons.manage");
    return jsonOk({ coupons: all(`SELECT * FROM coupons ORDER BY created_at DESC`) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "coupons.manage");
    const input = couponSchema.parse(await req.json().catch(() => ({})));
    if (get<{ id: string }>(`SELECT id FROM coupons WHERE UPPER(code) = ?`, [input.code])) {
      throw new ApiError(409, "That coupon code already exists.", "duplicate_code", { code: "Already used" });
    }
    if (input.discountType === "percent" && input.discountValue > 100) {
      throw new ApiError(422, "A percentage discount cannot exceed 100%.", "invalid_value", { discountValue: "Max 100" });
    }
    const id = newId();
    run(
      `INSERT INTO coupons (id, code, description_en, description_hi, discount_type, discount_value, min_order_paise,
        max_discount_paise, starts_at, expires_at, usage_limit, usage_limit_per_phone, applies_to, is_active, is_demo, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))`,
      [
        id,
        input.code,
        input.descriptionEn ?? "",
        input.descriptionHi ?? "",
        input.discountType,
        input.discountType === "fixed" ? toPaise(input.discountValue) : Math.round(input.discountValue),
        toPaise(input.minOrderRupees ?? 0),
        input.maxDiscountRupees ? toPaise(input.maxDiscountRupees) : null,
        input.startsAt || null,
        input.expiresAt || null,
        input.usageLimit ?? null,
        input.usageLimitPerPhone ?? 1,
        input.appliesTo ?? "all",
        input.isActive ? 1 : 0,
      ]
    );
    audit({ actorId: user.id, actorLabel: user.full_name, action: "coupon.create", entity: "coupons", entityId: id, meta: { code: input.code } });
    return jsonOk({ id });
  } catch (error) {
    return handleError(error);
  }
}

const patchSchema = z.object({
  id: z.string().min(10),
  isActive: z.boolean().optional(),
  usageLimit: z.coerce.number().int().min(1).optional(),
  expiresAt: z.string().optional(),
});

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "coupons.manage");
    const input = patchSchema.parse(await req.json().catch(() => ({})));
    const sets: string[] = [];
    const params: unknown[] = [];
    if (input.isActive !== undefined) {
      sets.push("is_active = ?");
      params.push(input.isActive ? 1 : 0);
    }
    if (input.usageLimit !== undefined) {
      sets.push("usage_limit = ?");
      params.push(input.usageLimit);
    }
    if (input.expiresAt !== undefined) {
      sets.push("expires_at = ?");
      params.push(input.expiresAt || null);
    }
    if (!sets.length) return jsonOk({ updated: false });
    run(`UPDATE coupons SET ${sets.join(", ")} WHERE id = ?`, [...params, input.id]);
    return jsonOk({ updated: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "coupons.manage");
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Coupon id is required.", "bad_request");
    const used = get<{ c: number }>(`SELECT COUNT(*) AS c FROM coupon_redemptions WHERE coupon_id = ?`, [id])?.c ?? 0;
    if (used > 0) {
      run(`UPDATE coupons SET is_active = 0 WHERE id = ?`, [id]);
      return jsonOk({ deactivated: true, reason: "Coupon has redemptions, so it was disabled instead of deleted." });
    }
    run(`DELETE FROM coupons WHERE id = ?`, [id]);
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
