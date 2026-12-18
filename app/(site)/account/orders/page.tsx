import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { listCustomerOrders } from "@/lib/account";
import { STATUS_META, PAYMENT_STATUS_META, FULFILMENT_META, type OrderStatus } from "@/lib/orders";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { formatDateTime, inr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account/orders");
  const orders = listCustomerOrders(user.id, user.phone ?? "");

  return (
    <div>
      <p className="eyebrow">History</p>
      <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold uppercase tracking-tight">My orders</h1>
      <p className="mt-2 text-[13px] text-charcoal/70">
        Orders placed with this account's mobile number. Open any order to see its live status or pay an unpaid bill.
      </p>

      {orders.length ? (
        <ul className="mt-6 space-y-3">
          {orders.map((order) => (
            <li key={order.id} className="border-2 border-ink bg-white/60 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[14px] font-extrabold uppercase tracking-tight">{order.order_number}</p>
                  <p className="mt-0.5 text-[11.5px] text-ash">
                    {formatDateTime(order.placed_at)} · {FULFILMENT_META[order.fulfilment].label} · {order.item_count} item(s)
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-[15px] font-extrabold tabular-nums">{inr(order.total_paise)}</p>
                  <div className="mt-1 flex flex-wrap justify-end gap-1.5">
                    <Badge tone={STATUS_META[order.status as OrderStatus]?.tone as never}>{STATUS_META[order.status as OrderStatus]?.label}</Badge>
                    <Badge tone={PAYMENT_STATUS_META[order.payment_status]?.tone as never}>{PAYMENT_STATUS_META[order.payment_status]?.label}</Badge>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-3 border-t border-ink/10 pt-3">
                <Link href={`/order/${order.tracking_token}`} className="text-[11px] font-bold uppercase tracking-[0.1em] underline underline-offset-4">
                  Track / details
                </Link>
                {order.payment_status !== "paid" && order.status !== "cancelled" ? (
                  <Link href={`/order/${order.tracking_token}`} className="text-[11px] font-bold uppercase tracking-[0.1em] text-ember underline underline-offset-4">
                    Complete payment
                  </Link>
                ) : null}
                <Link href="/menu" className="text-[11px] font-bold uppercase tracking-[0.1em] text-ash underline underline-offset-4">
                  Order again
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6">
          <EmptyState
            title="No orders on this account"
            description="If you ordered as a guest with this mobile number, the order still appears here. Otherwise, your first order is a tap away."
            action={<ButtonLink href="/menu">Browse the menu</ButtonLink>}
          />
        </div>
      )}
    </div>
  );
}
