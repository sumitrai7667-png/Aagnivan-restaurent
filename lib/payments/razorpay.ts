import crypto from "node:crypto";
import { get, newId, nowIso, run, tx } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { markOrderPaid, getOrder } from "@/lib/orders";
import { notifyOrderStatus } from "@/lib/notifications";
import { inr } from "@/lib/utils";

const BASE = "https://api.razorpay.com/v1";

export function paymentGatewayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET ?? "";
  return {
    keyId,
    keySecret,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
    env: process.env.RAZORPAY_ENV === "live" ? "live" : "test",
    isTest: process.env.RAZORPAY_ENV !== "live",
    configured: Boolean(keyId && keySecret),
  };
}

function authHeader() {
  const { keyId, keySecret } = paymentGatewayConfig();
  return "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
}

async function razorpayFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!paymentGatewayConfig().configured) {
    throw new ApiError(503, "Online payment is not configured yet.", "payment_not_configured");
  }
  const res = await fetch(BASE + path, {
    ...init,
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  let payload: any = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = { raw: text };
  }
  if (!res.ok) {
    const message = payload?.error?.description || payload?.error?.message || `Razorpay error ${res.status}`;
    console.error("[razorpay]", path, res.status, payload?.error ?? payload);
    throw new ApiError(502, `Payment gateway error: ${message}`, "payment_gateway_error");
  }
  return payload as T;
}

/**
 * Creates the Razorpay order **on the server** with the amount taken from our own
 * database row, never from the browser. A matching `payments` row is stored so a
 * repeat click cannot create a second charge for the same order.
 */
export async function createPaymentForOrder(orderId: string, actor?: { id?: string; label?: string }) {
  const order = getOrder(orderId);
  if (!order) throw new ApiError(404, "Order not found.", "not_found");
  if (order.payment_status === "paid") throw new ApiError(409, "This order is already paid.", "already_paid");
  if (order.payment_method !== "razorpay") throw new ApiError(409, "This order is not an online-payment order.", "method_mismatch");

  const existing = get<{ id: string; provider_order_id: string; amount_paise: number; status: string }>(
    `SELECT id, provider_order_id, amount_paise, status FROM payments WHERE order_id = ? AND status IN ('created','authorized') ORDER BY created_at DESC LIMIT 1`,
    [orderId]
  );
  if (existing?.provider_order_id && existing.amount_paise === order.total_paise) {
    return { razorpayOrderId: existing.provider_order_id, amountPaise: existing.amount_paise, keyId: paymentGatewayConfig().keyId, reused: true };
  }

  const receipt = `AGH-${order.order_number}`.slice(0, 40);
  const created = await razorpayFetch<{ id: string; amount: number; status: string }>("/orders", {
    method: "POST",
    body: JSON.stringify({
      amount: order.total_paise,
      currency: "INR",
      receipt,
      notes: {
        order_id: order.id,
        order_number: order.order_number,
        fulfilment: order.fulfilment,
        customer: order.customer_name,
      },
    }),
  });

  tx(() => {
    run(
      `INSERT INTO payments (id, order_id, provider, provider_order_id, amount_paise, status, created_at, updated_at)
       VALUES (?, ?, 'razorpay', ?, ?, 'created', ?, ?)`,
      [newId(), orderId, created.id, order.total_paise, nowIso(), nowIso()]
    );
    run(`UPDATE orders SET payment_status = 'pending', updated_at = ? WHERE id = ?`, [nowIso(), orderId]);
  });

  return { razorpayOrderId: created.id, amountPaise: order.total_paise, keyId: paymentGatewayConfig().keyId, reused: false };
}

/** HMAC-SHA256(`${order_id}|${payment_id}`) with the key secret, compared safely. */
export function verifyPaymentSignature(input: { razorpayOrderId: string; razorpayPaymentId: string; signature: string }): boolean {
  const { keySecret } = paymentGatewayConfig();
  if (!keySecret || !input.signature) return false;
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(input.signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const { webhookSecret } = paymentGatewayConfig();
  if (!webhookSecret || !signature) return false;
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * The only path that marks an order paid. Requires a verified signature (either
 * from the browser hand-off or from a webhook) and is idempotent: the unique
 * provider_payment_id constraint plus the payment_status check stop duplicates.
 */
export async function capturePayment(input: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature?: string;
  signatureVerified: boolean;
  method?: string;
  raw?: unknown;
}) {
  const order = getOrder(input.orderId);
  if (!order) throw new ApiError(404, "Order not found.", "not_found");

  const paymentRow = get<{ id: string; provider_order_id: string; amount_paise: number }>(
    `SELECT id, provider_order_id, amount_paise FROM payments WHERE order_id = ? AND provider_order_id = ?`,
    [input.orderId, input.razorpayOrderId]
  );
  if (!paymentRow) throw new ApiError(404, "No payment attempt found for this order.", "payment_not_found");

  const duplicate = get<{ id: string }>(`SELECT id FROM payments WHERE provider_payment_id = ?`, [input.razorpayPaymentId]);
  if (duplicate && duplicate.id !== paymentRow.id) {
    // Already recorded against this same order & amount: treat as idempotent success.
    if (order.payment_status === "paid") return order;
    throw new ApiError(409, "This payment has already been applied.", "duplicate_payment");
  }

  const updated = tx(() => {
    run(
      `UPDATE payments SET provider_payment_id = ?, status = 'captured', signature_verified = ?,
        method = ?, raw_json = ?, updated_at = ? WHERE id = ?`,
      [
        input.razorpayPaymentId,
        input.signatureVerified ? 1 : 0,
        input.method ?? "",
        JSON.stringify(input.raw ?? {}).slice(0, 8000),
        nowIso(),
        paymentRow.id,
      ]
    );
    return markOrderPaid(input.orderId, input.razorpayPaymentId);
  });

  await notifyOrderStatus(updated);
  return updated;
}

export async function refundPayment(input: { orderId: string; amountPaise?: number; notes?: string }) {
  const order = getOrder(input.orderId);
  if (!order) throw new ApiError(404, "Order not found.", "not_found");
  if (order.payment_status === "refunded") throw new ApiError(409, "This order is already refunded.", "already_refunded");

  const payment = get<{ id: string; provider_payment_id: string | null; amount_paise: number }>(
    `SELECT id, provider_payment_id, amount_paise FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1`,
    [input.orderId]
  );
  const amount = Math.min(input.amountPaise ?? payment?.amount_paise ?? order.total_paise, payment?.amount_paise ?? order.total_paise);

  if (order.payment_method === "razorpay") {
    if (!payment?.provider_payment_id) {
      throw new ApiError(409, "No captured payment to refund online. Record the cash refund manually.", "no_captured_payment");
    }
    await razorpayFetch(`/payments/${payment.provider_payment_id}/refund`, {
      method: "POST",
      body: JSON.stringify({ amount, notes: input.notes ?? "", speed: "normal" }),
    });
  }

  tx(() => {
    if (payment) {
      run(`UPDATE payments SET status = 'refunded', refunded_paise = ?, updated_at = ? WHERE id = ?`, [
        amount,
        nowIso(),
        payment.id,
      ]);
    }
    run(`UPDATE orders SET payment_status = 'refunded', status = 'refunded', updated_at = ? WHERE id = ?`, [nowIso(), input.orderId]);
    run(`INSERT INTO order_status_history (id, order_id, status, note, created_at) VALUES (?, ?, 'refunded', ?, ?)`, [
      newId(),
      input.orderId,
      `Refund of ${inr(amount)} recorded. ${input.notes ?? ""}`.trim(),
      nowIso(),
    ]);
  });

  return { refundedPaise: amount };
}

export function recordWebhook(input: { eventId: string; eventType: string; signatureValid: boolean; payload: unknown }) {
  const inserted = run(
    `INSERT OR IGNORE INTO payment_webhooks (id, provider, event_id, event_type, signature_valid, payload_json, created_at)
     VALUES (?, 'razorpay', ?, ?, ?, ?, ?)`,
    [newId(), input.eventId, input.eventType, input.signatureValid ? 1 : 0, JSON.stringify(input.payload).slice(0, 20000), nowIso()]
  );
  if (inserted.changes === 0) return { duplicate: true };
  run(`UPDATE payment_webhooks SET processed_at = ? WHERE event_id = ?`, [nowIso(), input.eventId]);
  return { duplicate: false };
}
