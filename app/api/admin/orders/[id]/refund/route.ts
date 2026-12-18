import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { ApiError, assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { getOrder } from "@/lib/orders";
import { refundPayment } from "@/lib/payments/razorpay";

const schema = z.object({
  amountPaise: z.coerce.number().int().min(1).optional(),
  note: z.string().max(300).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "orders.refund");
    const { id } = await params;
    const input = schema.parse(await req.json().catch(() => ({})));

    const order = getOrder(id);
    if (!order) throw new ApiError(404, "Order not found.", "not_found");
    if (order.payment_status !== "paid" && order.payment_status !== "refund_pending") {
      throw new ApiError(409, "Only a paid order can be refunded.", "not_paid");
    }

    const result = await refundPayment({ orderId: id, amountPaise: input.amountPaise, notes: input.note });
    audit({
      actorId: user.id,
      actorLabel: user.full_name,
      action: "order.refund",
      entity: "orders",
      entityId: id,
      meta: { amount: result.refundedPaise, note: input.note ?? "" },
    });
    return jsonOk({ refundedPaise: result.refundedPaise });
  } catch (error) {
    return handleError(error);
  }
}
