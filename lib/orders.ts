import { all, get, newId, nowIso, run, tx } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { computeTotals, priceCart, resolveDeliveryZone, type CartLineInput } from "@/lib/pricing";
import { redeemCoupon, validateCoupon } from "@/lib/coupons";
import { getSettings, onlinePaymentsAvailable, type Settings } from "@/lib/settings";
import { normalisePhone, todayInTz } from "@/lib/utils";
import { notifyOrderStatus, notifyStaffOfNewOrder } from "@/lib/notifications";
import { canTransition, type OrderStatus } from "@/lib/shared/status";

// Single source of truth lives in lib/shared/status.ts (browser-safe); the
// server re-exports it so domain code and pages keep one import path.
export {
  ORDER_STATUSES,
  STATUS_FLOW,
  STATUS_META,
  PAYMENT_STATUS_META,
  FULFILMENT_META,
  canTransition,
  type OrderStatus,
} from "@/lib/shared/status";

export type OrderRow = {
  id: string;
  order_number: string;
  tracking_token: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  fulfilment: "delivery" | "pickup" | "dinein";
  status: OrderStatus;
  payment_status: string;
  payment_method: string;
  delivery_zone_id: string | null;
  table_id: string | null;
  pickup_slot: string | null;
  address_json: string;
  customer_notes: string;
  subtotal_paise: number;
  discount_paise: number;
  tax_paise: number;
  service_charge_paise: number;
  delivery_fee_paise: number;
  packaging_paise: number;
  total_paise: number;
  coupon_code: string;
  cancellation_reason: string;
  source: string;
  placed_at: string;
  updated_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  name_snapshot: string;
  food_type: string;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
  modifiers_json: string;
  notes: string;
};

export type CreateOrderInput = {
  cart: CartLineInput[];
  fulfilment: "delivery" | "pickup" | "dinein";
  customer: { name: string; phone: string; email?: string };
  address?: { line1: string; line2?: string; city: string; pincode: string; landmark?: string };
  tableToken?: string;
  pickupSlot?: string;
  paymentMethod: "razorpay" | "cod" | "pay_at_restaurant" | "pay_at_pickup";
  couponCode?: string;
  notes?: string;
  userId?: string | null;
  source?: "web" | "qr" | "admin" | "phone";
  locale?: "en" | "hi";
};

function assertOrderingOpen(settings: Settings) {
  if (settings.is_accepting_orders !== 1) {
    throw new ApiError(503, "Online ordering is paused right now. Please call the restaurant to order.", "orders_paused");
  }
}

function nextOrderNumber(): string {
  const day = todayInTz().replace(/-/g, "").slice(2);
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = `AGH${day}-${Math.floor(1000 + Math.random() * 9000)}`;
    const exists = get<{ id: string }>(`SELECT id FROM orders WHERE order_number = ?`, [candidate]);
    if (!exists) return candidate;
  }
  return `AGH${day}-${Date.now().toString().slice(-6)}`;
}

/**
 * Creates an order. Every price is recomputed from the database inside a single
 * write-locked transaction, so neither a tampered browser nor two simultaneous
 * coupon redemptions can produce a wrong bill.
 */
export function createOrder(input: CreateOrderInput): { order: OrderRow } {
  const settings = getSettings();
  assertOrderingOpen(settings);

  const phone = normalisePhone(input.customer.phone);
  const name = input.customer.name.trim().slice(0, 120);
  const email = (input.customer.email ?? "").trim().slice(0, 160);
  if (name.length < 2) throw new ApiError(422, "Please enter the customer name.", "invalid_name", { name: "Enter the name" });
  if (!/^[6-9]\d{9}$/.test(phone)) {
    throw new ApiError(422, "Enter a valid 10-digit Indian mobile number.", "invalid_phone", { phone: "Enter a valid 10-digit mobile number" });
  }

  if (input.fulfilment === "delivery" && settings.delivery_enabled !== 1) {
    throw new ApiError(409, "Home delivery is not available right now.", "delivery_disabled");
  }
  if (input.fulfilment === "pickup" && settings.pickup_enabled !== 1) {
    throw new ApiError(409, "Pickup is not available right now.", "pickup_disabled");
  }
  if (input.fulfilment === "dinein" && settings.dinein_enabled !== 1) {
    throw new ApiError(409, "QR table ordering is not available right now.", "dinein_disabled");
  }

  const { items, subtotalPaise } = priceCart(input.cart);

  /* ------------------------------------------------------------ fulfilment */
  let tableId: string | null = null;
  let zoneId: string | null = null;
  let deliveryFee = 0;
  let addressJson: Record<string, string> = {};

  if (input.fulfilment === "dinein") {
    const token = (input.tableToken ?? "").trim();
    if (!token) throw new ApiError(400, "Scan the QR code on your table to order.", "table_required");
    const table = get<{ id: string; label: string; is_active: number }>(
      `SELECT id, label, is_active FROM dining_tables WHERE qr_token = ?`,
      [token]
    );
    if (!table || !table.is_active) {
      throw new ApiError(404, "This table QR code is not valid. Please ask a member of staff.", "table_invalid");
    }
    tableId = table.id;
    addressJson = { table: table.label };
  }

  if (input.fulfilment === "delivery") {
    const a = input.address;
    if (!a || !a.line1?.trim() || !a.city?.trim() || !/^\d{6}$/.test(a.pincode ?? "")) {
      throw new ApiError(422, "Enter a complete delivery address.", "invalid_address", {
        line1: "Address is required",
        pincode: "Enter a 6-digit PIN code",
      });
    }
    const zone = resolveDeliveryZone(a.pincode);
    if (!zone) {
      throw new ApiError(
        409,
        "Sorry, we do not deliver to this PIN code yet. Please choose pickup or call the restaurant.",
        "outside_delivery_area"
      );
    }
    if (subtotalPaise < Math.max(settings.min_order_paise, zone.min_order_paise)) {
      const min = Math.max(settings.min_order_paise, zone.min_order_paise);
      throw new ApiError(409, `Minimum order for delivery is ₹${(min / 100).toFixed(0)}.`, "min_order", {
        form: `Add ₹${((min - subtotalPaise) / 100).toFixed(0)} more to place a delivery order`,
      });
    }
    zoneId = zone.id;
    deliveryFee = zone.charge_paise;
    addressJson = {
      line1: a.line1.trim().slice(0, 200),
      line2: (a.line2 ?? "").trim().slice(0, 200),
      city: a.city.trim().slice(0, 80),
      pincode: a.pincode,
      landmark: (a.landmark ?? "").trim().slice(0, 120),
    };
  }

  /* -------------------------------------------------------------- payment */
  const method = input.paymentMethod;
  if (method === "razorpay" && !onlinePaymentsAvailable(settings)) {
    throw new ApiError(409, "Online payment is not available yet. Please choose another payment method.", "payment_unavailable");
  }
  if (method === "cod") {
    if (input.fulfilment !== "delivery") throw new ApiError(400, "Cash on delivery applies to delivery orders only.", "invalid_payment_method");
    if (settings.cod_enabled !== 1) throw new ApiError(409, "Cash on delivery is not available.", "cod_disabled");
  }
  if (method === "pay_at_restaurant" && input.fulfilment !== "dinein") {
    throw new ApiError(400, "Pay at the restaurant applies to dine-in orders.", "invalid_payment_method");
  }
  if (method === "pay_at_pickup" && input.fulfilment !== "pickup") {
    throw new ApiError(400, "Pay at pickup applies to pickup orders.", "invalid_payment_method");
  }

  return tx(() => {
    let discount = 0;
    let couponId: string | null = null;
    let couponCode = "";
    if (input.couponCode && input.couponCode.trim()) {
      const { coupon, discountPaise } = validateCoupon({
        code: input.couponCode,
        subtotalPaise,
        fulfilment: input.fulfilment,
        phone,
      });
      discount = discountPaise;
      couponId = coupon.id;
      couponCode = coupon.code;
    }

    const totals = computeTotals(
      { subtotalPaise, discountPaise: discount, fulfilment: input.fulfilment, deliveryFeePaise: deliveryFee },
      settings
    );

    const orderId = newId();
    const trackingToken = newId().replace(/-/g, "") + newId().replace(/-/g, "").slice(0, 8);
    const orderNumber = nextOrderNumber();

    run(
      `INSERT INTO orders (id, order_number, tracking_token, user_id, customer_name, customer_phone, customer_email,
        fulfilment, status, payment_status, payment_method, delivery_zone_id, table_id, pickup_slot, address_json,
        customer_notes, subtotal_paise, discount_paise, tax_paise, service_charge_paise, delivery_fee_paise,
        packaging_paise, total_paise, coupon_id, coupon_code, source, placed_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        orderNumber,
        trackingToken,
        input.userId ?? null,
        name,
        phone,
        email,
        input.fulfilment,
        method === "razorpay" ? "pending" : "unpaid",
        method,
        zoneId,
        tableId,
        input.pickupSlot ?? null,
        JSON.stringify(addressJson),
        (input.notes ?? "").slice(0, 500),
        totals.subtotalPaise,
        totals.discountPaise,
        totals.taxPaise,
        totals.serviceChargePaise,
        totals.deliveryFeePaise,
        totals.packagingPaise,
        totals.totalPaise,
        couponId,
        couponCode,
        input.source ?? (input.fulfilment === "dinein" ? "qr" : "web"),
        nowIso(),
        nowIso(),
      ]
    );

    for (const item of items) {
      run(
        `INSERT INTO order_items (id, order_id, menu_item_id, name_snapshot, food_type, unit_price_paise,
           quantity, line_total_paise, modifiers_json, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newId(),
          orderId,
          item.menuItemId,
          item.name,
          item.foodType,
          item.unitPricePaise,
          item.quantity,
          item.lineTotalPaise,
          JSON.stringify(item.modifiers),
          item.notes,
        ]
      );
    }

    run(`INSERT INTO order_status_history (id, order_id, status, note, created_at) VALUES (?, ?, 'pending', ?, ?)`, [
      newId(),
      orderId,
      "Order placed by customer",
      nowIso(),
    ]);

    if (couponId) {
      redeemCoupon({ coupon: { id: couponId } as never, orderId, phone, discountPaise: discount });
    }

    const order = get<OrderRow>(`SELECT * FROM orders WHERE id = ?`, [orderId])!;
    return { order };
  });
}

export function getOrder(orderId: string): OrderRow | undefined {
  return get<OrderRow>(`SELECT * FROM orders WHERE id = ?`, [orderId]);
}

export function getOrderByTracking(token: string): OrderRow | undefined {
  if (!token || token.length < 16) return undefined;
  return get<OrderRow>(`SELECT * FROM orders WHERE tracking_token = ?`, [token]);
}

export function getOrderByNumber(number: string): OrderRow | undefined {
  return get<OrderRow>(`SELECT * FROM orders WHERE order_number = ?`, [number]);
}

export function orderItems(orderId: string): OrderItemRow[] {
  return all<OrderItemRow>(`SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid ASC`, [orderId]);
}

export function orderHistory(orderId: string) {
  return all<{ id: string; status: string; note: string; created_at: string }>(
    `SELECT id, status, note, created_at FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC`,
    [orderId]
  );
}

export type OrderFilters = {
  status?: string;
  paymentStatus?: string;
  fulfilment?: string;
  from?: string;
  to?: string;
  q?: string;
  limit?: number;
  offset?: number;
};

export function listOrders(filters: OrderFilters = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (filters.status && filters.status !== "all") {
    if (filters.status === "active") {
      where.push(`status IN ('pending','confirmed','accepted','preparing','ready','out_for_delivery')`);
    } else if (filters.status === "new") {
      where.push(`status = 'pending'`);
    } else {
      where.push(`status = ?`);
      params.push(filters.status);
    }
  }
  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    where.push(`payment_status = ?`);
    params.push(filters.paymentStatus);
  }
  if (filters.fulfilment && filters.fulfilment !== "all") {
    where.push(`fulfilment = ?`);
    params.push(filters.fulfilment);
  }
  if (filters.from) {
    where.push(`placed_at >= ?`);
    params.push(filters.from + " 00:00:00");
  }
  if (filters.to) {
    where.push(`placed_at <= ?`);
    params.push(filters.to + " 23:59:59");
  }
  if (filters.q) {
    where.push(`(order_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)`);
    const like = `%${filters.q}%`;
    params.push(like, like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);
  const offset = Math.max(filters.offset ?? 0, 0);
  const rows = all<OrderRow>(`SELECT * FROM orders ${whereSql} ORDER BY placed_at DESC LIMIT ? OFFSET ?`, [
    ...params,
    limit,
    offset,
  ]);
  const total = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders ${whereSql}`, params)?.c ?? 0;
  return { rows, total };
}

export async function updateOrderStatus(input: {
  orderId: string;
  status: OrderStatus;
  actorId?: string | null;
  actorLabel?: string;
  note?: string;
  ip?: string;
  locale?: "en" | "hi";
}) {
  const order = getOrder(input.orderId);
  if (!order) throw new ApiError(404, "Order not found.", "not_found");
  if (!canTransition(order.status, input.status)) {
    const meta = (await import("@/lib/shared/status")).STATUS_META;
    throw new ApiError(
      409,
      `An order in "${meta[order.status].label}" cannot be moved to "${meta[input.status].label}".`,
      "invalid_transition"
    );
  }
  if (input.status === "completed" && order.payment_method === "razorpay" && order.payment_status !== "paid") {
    throw new ApiError(409, "This order is not paid yet — verify the payment before completing it.", "unpaid");
  }

  tx(() => {
    const patch: string[] = ["status = ?", "updated_at = ?"];
    const params: unknown[] = [input.status, nowIso()];
    if (input.status === "cancelled") {
      patch.push("cancellation_reason = ?");
      params.push((input.note ?? "Cancelled by the restaurant").slice(0, 300));
      if (order.payment_status === "paid") {
        patch.push("payment_status = 'refund_pending'");
      }
    }
    if (input.status === "completed" && order.payment_method !== "razorpay") {
      patch.push("payment_status = 'paid'");
    }
    run(`UPDATE orders SET ${patch.join(", ")} WHERE id = ?`, [...params, order.id]);
    run(`INSERT INTO order_status_history (id, order_id, status, note, changed_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [
      newId(),
      order.id,
      input.status,
      (input.note ?? "").slice(0, 300),
      input.actorId ?? null,
      nowIso(),
    ]);
  });

  const updated = getOrder(order.id)!;
  await notifyOrderStatus(updated);
  return updated;
}

/** Called after a payment is captured — never trusts the browser. */
export function markOrderPaid(orderId: string, providerPaymentId: string) {
  const order = getOrder(orderId);
  if (!order) throw new ApiError(404, "Order not found.", "not_found");
  if (order.payment_status === "paid") return order; // idempotent
  tx(() => {
    run(`UPDATE orders SET payment_status = 'paid', updated_at = ? WHERE id = ?`, [nowIso(), orderId]);
    run(
      `INSERT INTO order_status_history (id, order_id, status, note, created_at) VALUES (?, ?, ?, ?, ?)`,
      [newId(), orderId, order.status, `Payment captured (${providerPaymentId})`, nowIso()]
    );
  });
  return getOrder(orderId)!;
}

export async function afterOrderPlaced(order: OrderRow, locale: "en" | "hi" = "en") {
  await notifyOrderStatus({ ...order, cancellation_reason: "" });
  await notifyStaffOfNewOrder(order);
}

export function activeOrderCount() {
  return (
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM orders WHERE status IN ('pending','confirmed','accepted','preparing','ready','out_for_delivery')`
    )?.c ?? 0
  );
}
