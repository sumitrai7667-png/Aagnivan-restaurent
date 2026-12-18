import { z } from "zod";
import { capturePayment, verifyPaymentSignature } from "@/lib/payments/razorpay";
import { assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonError, jsonOk } from "@/lib/http";
import { getOrder } from "@/lib/orders";

const schema = z.object({
  orderId: z.string().min(10).max(60),
  razorpayOrderId: z.string().min(5).max(80),
  razorpayPaymentId: z.string().min(5).max(80),
  razorpaySignature: z.string().min(10).max(256),
});

/**
 * Browser hand-off after Razorpay checkout. The browser's word is NOT trusted:
 * the signature is verified against our key secret before anything is recorded.
 * Webhooks remain the second, independent confirmation path.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    enforceRateLimit(`pay-verify:${clientIp(req)}`, 25, 600);
    const input = schema.parse(await req.json().catch(() => ({})));

    const order = getOrder(input.orderId);
    if (!order) return jsonError(404, "Order not found.", "not_found");
    if (order.tracking_token !== req.headers.get("x-tracking-token")) {
      return jsonError(403, "You are not allowed to verify this payment.", "forbidden");
    }

    const valid = verifyPaymentSignature({
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      signature: input.razorpaySignature,
    });
    if (!valid) {
      return jsonError(400, "Payment signature verification failed. Your order is still unpaid — we have not marked it as paid.", "signature_mismatch");
    }

    const updated = await capturePayment({
      orderId: input.orderId,
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      signature: input.razorpaySignature,
      signatureVerified: true,
    });

    return jsonOk({ paymentStatus: updated.payment_status, status: updated.status, orderNumber: updated.order_number });
  } catch (error) {
    return handleError(error);
  }
}
