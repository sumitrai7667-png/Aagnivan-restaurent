import { capturePayment, recordWebhook, verifyWebhookSignature } from "@/lib/payments/razorpay";
import { getOrderByNumber } from "@/lib/orders";
import { handleError, jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Razorpay webhook. Server-to-server: no CSRF token, no cookies. The signature is
 * verified against RAZORPAY_WEBHOOK_SECRET over the RAW body before anything is
 * trusted, and every event id is stored once (UNIQUE) for replay protection.
 */
export async function POST(req: Request) {
  try {
    const raw = await req.text();
    const signature = req.headers.get("x-razorpay-signature");
    const valid = verifyWebhookSignature(raw, signature);

    let payload: any;
    try {
      payload = JSON.parse(raw);
    } catch {
      return jsonError(400, "Invalid JSON payload.", "invalid_payload");
    }

    const eventType = String(payload?.event ?? "unknown");
    const eventId = String(payload?.id ?? req.headers.get("x-razorpay-event-id") ?? "");
    if (!eventId) return jsonError(400, "Missing event id.", "missing_event_id");

    if (!valid) {
      recordWebhook({ eventId, eventType, signatureValid: false, payload });
      return jsonError(401, "Webhook signature verification failed.", "invalid_signature");
    }

    const { duplicate } = recordWebhook({ eventId, eventType, signatureValid: true, payload });
    if (duplicate) return jsonOk({ duplicate: true });

    const entity = payload?.payload?.payment?.entity ?? {};
    const notes = entity?.notes ?? {};
    const orderIdFromNotes = notes?.order_id as string | undefined;
    const orderNumberFromNotes = notes?.order_number as string | undefined;

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const razorpayOrderId = entity?.order_id ?? payload?.payload?.order?.entity?.id;
      const razorpayPaymentId = entity?.id;
      const order = orderIdFromNotes
        ? { id: orderIdFromNotes }
        : orderNumberFromNotes
          ? getOrderByNumber(orderNumberFromNotes)
          : undefined;

      if (order && razorpayOrderId && razorpayPaymentId) {
        await capturePayment({
          orderId: order.id,
          razorpayOrderId,
          razorpayPaymentId,
          signatureVerified: true,
          method: entity?.method ?? "",
          raw: payload,
        });
      }
    }

    if (eventType === "payment.failed") {
      // Nothing is marked paid; the failed attempt is visible in the payments table.
      console.warn("[razorpay] payment failed", entity?.id, entity?.error_description);
    }

    return jsonOk({ received: true });
  } catch (error) {
    return handleError(error);
  }
}
