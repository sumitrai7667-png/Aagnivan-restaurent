import { get, newId, nowIso, run } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { normalisePhone } from "@/lib/utils";

export type Coupon = {
  id: string;
  code: string;
  description_en: string;
  description_hi: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_paise: number;
  max_discount_paise: number | null;
  starts_at: string | null;
  expires_at: string | null;
  usage_limit: number | null;
  usage_limit_per_phone: number | null;
  used_count: number;
  applies_to: "all" | "delivery" | "pickup" | "dinein";
  is_active: number;
  is_demo: number;
};

function toStamp(value: string | null): number | null {
  if (!value) return null;
  const iso = value.includes("T") ? value : value.replace(" ", "T") + "Z";
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

/**
 * Validates a coupon against the live database and returns the exact discount.
 * Throws ApiError with a customer-readable reason when it cannot be applied.
 */
export function validateCoupon(input: {
  code: string;
  subtotalPaise: number;
  fulfilment: "delivery" | "pickup" | "dinein";
  phone?: string;
  countRedemption?: boolean;
}): { coupon: Coupon; discountPaise: number } {
  const code = (input.code || "").trim().toUpperCase();
  if (!code) throw new ApiError(400, "Enter a coupon code.", "coupon_missing");
  if (code.length > 32) throw new ApiError(400, "That coupon code is not valid.", "coupon_invalid");

  const coupon = get<Coupon>(`SELECT * FROM coupons WHERE UPPER(code) = ?`, [code]);
  if (!coupon) throw new ApiError(404, "That coupon code does not exist.", "coupon_invalid");
  if (!coupon.is_active) throw new ApiError(409, "This coupon is not active right now.", "coupon_inactive");

  const now = Date.now();
  const starts = toStamp(coupon.starts_at);
  const expires = toStamp(coupon.expires_at);
  if (starts && now < starts) throw new ApiError(409, "This coupon is not active yet.", "coupon_not_started");
  if (expires && now > expires) throw new ApiError(409, "This coupon has expired.", "coupon_expired");

  if (coupon.applies_to !== "all" && coupon.applies_to !== input.fulfilment) {
    throw new ApiError(409, `This coupon is only valid for ${coupon.applies_to} orders.`, "coupon_fulfilment");
  }
  if (input.subtotalPaise < coupon.min_order_paise) {
    throw new ApiError(
      409,
      `This coupon needs a minimum order of ₹${(coupon.min_order_paise / 100).toFixed(0)}.`,
      "coupon_min_order"
    );
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    throw new ApiError(409, "This coupon has reached its usage limit.", "coupon_limit");
  }
  if (coupon.usage_limit_per_phone && input.phone) {
    const used = get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM coupon_redemptions WHERE coupon_id = ? AND phone = ?`,
      [coupon.id, normalisePhone(input.phone)]
    );
    if ((used?.c ?? 0) >= coupon.usage_limit_per_phone) {
      throw new ApiError(409, "You have already used this coupon the maximum number of times.", "coupon_phone_limit");
    }
  }

  let discount =
    coupon.discount_type === "percent"
      ? Math.round((input.subtotalPaise * coupon.discount_value) / 100)
      : coupon.discount_value;

  if (coupon.max_discount_paise !== null) discount = Math.min(discount, coupon.max_discount_paise);
  discount = Math.min(discount, input.subtotalPaise);
  if (discount <= 0) throw new ApiError(409, "This coupon does not reduce this order.", "coupon_no_effect");

  return { coupon, discountPaise: discount };
}

/** Must be called inside the order transaction so limits cannot be raced. */
export function redeemCoupon(input: { coupon: Coupon; orderId: string; phone: string; discountPaise: number }) {
  const result = run(`UPDATE coupons SET used_count = used_count + 1 WHERE id = ? AND (usage_limit IS NULL OR used_count < usage_limit)`, [
    input.coupon.id,
  ]);
  if (result.changes === 0) {
    throw new ApiError(409, "This coupon has just reached its usage limit.", "coupon_limit");
  }
  run(
    `INSERT INTO coupon_redemptions (id, coupon_id, order_id, phone, amount_paise, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [newId(), input.coupon.id, input.orderId, normalisePhone(input.phone), input.discountPaise, nowIso()]
  );
}

export function listActiveCoupons() {
  return get<{ c: number }>(`SELECT COUNT(*) AS c FROM coupons WHERE is_active = 1`)?.c ?? 0;
}
