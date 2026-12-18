import { afterOrderPlaced, createOrder } from "@/lib/orders";
import { createOrderSchema } from "@/lib/validation/schemas";
import { assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/auth/session";
import { getSettings, onlinePaymentsAvailable } from "@/lib/settings";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    enforceRateLimit(`order:${clientIp(req)}`, 8, 600);
    const body = await req.json().catch(() => ({}));
    const input = createOrderSchema.parse(body);
    const user = await getSessionUser();
    const settings = getSettings();

    const { order } = createOrder({
      ...input,
      userId: user?.id ?? null,
      source: input.fulfilment === "dinein" ? "qr" : "web",
    });

    // Notifications are best-effort and never block the order response.
    await afterOrderPlaced(order).catch((error) => console.error("[orders] notify failed", error));

    return jsonOk({
      order: {
        id: order.id,
        order_number: order.order_number,
        tracking_token: order.tracking_token,
        total_paise: order.total_paise,
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        status: order.status,
        fulfilment: order.fulfilment,
      },
      requiresPayment: order.payment_method === "razorpay" && onlinePaymentsAvailable(settings),
    });
  } catch (error) {
    return handleError(error);
  }
}
