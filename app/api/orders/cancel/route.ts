import { z } from "zod";
import { assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { getOrderByTracking, updateOrderStatus } from "@/lib/orders";
import { ApiError } from "@/lib/http";

const schema = z.object({ orderId: z.string().min(10), trackingToken: z.string().min(16) });

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    enforceRateLimit(`order-cancel:${clientIp(req)}`, 10, 600);
    const { orderId, trackingToken } = schema.parse(await req.json().catch(() => ({})));

    const order = getOrderByTracking(trackingToken);
    if (!order || order.id !== orderId) throw new ApiError(404, "Order not found.", "not_found");
    if (!["pending", "confirmed"].includes(order.status)) {
      throw new ApiError(
        409,
        "The kitchen has already started this order, so it can no longer be cancelled online. Please call the restaurant.",
        "too_late"
      );
    }

    await updateOrderStatus({
      orderId: order.id,
      status: "cancelled",
      note: "Cancelled by the customer",
      actorLabel: "customer",
      ip: clientIp(req),
    });

    return jsonOk({ cancelled: true });
  } catch (error) {
    return handleError(error);
  }
}
