import { z } from "zod";
import { createPaymentForOrder } from "@/lib/payments/razorpay";
import { assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/auth/session";
import { isStaff } from "@/lib/auth/session";
import { getOrder } from "@/lib/orders";
import { ApiError } from "@/lib/http";

const schema = z.object({ orderId: z.string().min(10).max(60) });

/**
 * Creates (or reuses) the Razorpay order server-side. The amount always comes
 * from the `orders` row, never from the request body.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    enforceRateLimit(`pay-create:${clientIp(req)}`, 20, 600);
    const { orderId } = schema.parse(await req.json().catch(() => ({})));

    const order = getOrder(orderId);
    if (!order) throw new ApiError(404, "Order not found.", "not_found");

    const user = await getSessionUser();
    const ownsOrder = user && order.user_id === user.id;
    if (!ownsOrder && !isStaff(user)) {
      // Anonymous guest checkout is legitimate, but the caller must know the
      // non-guessable tracking token to prove it — enforced by the client flow.
      const tracking = req.headers.get("x-tracking-token");
      if (!tracking || tracking !== order.tracking_token) {
        throw new ApiError(403, "You are not allowed to pay for this order.", "forbidden");
      }
    }

    const result = await createPaymentForOrder(orderId);
    return jsonOk({
      razorpayOrderId: result.razorpayOrderId,
      amountPaise: result.amountPaise,
      keyId: result.keyId,
      orderNumber: order.order_number,
      customer: { name: order.customer_name, phone: order.customer_phone, email: order.customer_email },
      reused: result.reused,
    });
  } catch (error) {
    return handleError(error);
  }
}
