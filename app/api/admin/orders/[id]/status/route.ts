import { requireAdminApi } from "@/lib/auth/admin";
import { assertSameOrigin, handleError, jsonOk, audit } from "@/lib/http";
import { statusUpdateSchema } from "@/lib/validation/schemas";
import { getOrder, updateOrderStatus } from "@/lib/orders";
import { ApiError } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "orders.update_status");
    const { id } = await params;
    const input = statusUpdateSchema.parse(await req.json().catch(() => ({})));

    const order = getOrder(id);
    if (!order) throw new ApiError(404, "Order not found.", "not_found");

    const updated = await updateOrderStatus({
      orderId: id,
      status: input.status,
      note: input.note,
      actorId: user.id,
      actorLabel: user.full_name,
    });

    audit({
      actorId: user.id,
      actorLabel: user.full_name,
      action: "order.status",
      entity: "orders",
      entityId: id,
      meta: { from: order.status, to: input.status, note: input.note ?? "" },
    });

    return jsonOk({ status: updated.status, paymentStatus: updated.payment_status });
  } catch (error) {
    return handleError(error);
  }
}
