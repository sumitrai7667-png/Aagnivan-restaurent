import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, MapPin, Printer, MessageCircle } from "lucide-react";
import { requireAdminPage } from "@/lib/auth/admin";
import { can } from "@/lib/auth/session";
import { getOrder, orderHistory, orderItems, STATUS_META, PAYMENT_STATUS_META, FULFILMENT_META, type OrderStatus } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { Badge } from "@/components/ui/badge";
import { OrderAdminActions } from "@/components/admin/order-admin-actions";
import { formatDateTime, inr } from "@/lib/utils";
import { all } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdminPage("orders.view");
  const { id } = await params;
  const order = getOrder(id);
  if (!order) notFound();

  const settings = getSettings();
  const items = orderItems(order.id);
  const history = orderHistory(order.id);
  const address = JSON.parse(order.address_json || "{}") as Record<string, string>;
  const payments = all<{ id: string; provider_order_id: string; provider_payment_id: string | null; status: string; amount_paise: number; method: string; signature_verified: number; created_at: string }>(
    `SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC`,
    [order.id]
  );
  const table = order.table_id
    ? all<{ label: string }>(`SELECT label FROM dining_tables WHERE id = ?`, [order.table_id])[0]
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ash hover:text-ink">
            <ArrowLeft className="h-3 w-3" aria-hidden /> All orders
          </Link>
          <h1 className="mt-1 font-display text-[clamp(1.4rem,2.4vw,1.9rem)] font-extrabold uppercase tracking-tight">{order.order_number}</h1>
          <p className="mt-0.5 text-[11.5px] text-ash">
            {formatDateTime(order.placed_at)} · {FULFILMENT_META[order.fulfilment].label}
            {order.source === "qr" ? " · QR table order" : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={STATUS_META[order.status as OrderStatus]?.tone as never}>{STATUS_META[order.status as OrderStatus]?.label}</Badge>
          <Badge tone={PAYMENT_STATUS_META[order.payment_status]?.tone as never}>{PAYMENT_STATUS_META[order.payment_status]?.label}</Badge>
          <Link href={`/order/${order.tracking_token}`} className="border border-ink/25 bg-white px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em]">
            Customer view
          </Link>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-4">
          <section className="border-2 border-ink bg-white">
            <h2 className="border-b border-ink/10 px-4 py-2.5 font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Items</h2>
            <ul className="divide-y divide-ink/8">
              {items.map((item) => {
                const mods = JSON.parse(item.modifiers_json || "[]") as Array<{ name: string; pricePaise: number }>;
                return (
                  <li key={item.id} className="flex justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                    <div>
                      <p className="font-semibold">
                        {item.quantity} × {item.name_snapshot}
                        <span className="ml-1.5 text-[9px] uppercase tracking-[0.1em] text-ash">{item.food_type.replace("_", "-")}</span>
                      </p>
                      {mods.length ? <p className="text-[11px] text-ash">{mods.map((m) => m.name).join(" · ")}</p> : null}
                      {item.notes ? <p className="text-[11px] italic text-ash">“{item.notes}”</p> : null}
                    </div>
                    <p className="shrink-0 tabular-nums">{inr(item.line_total_paise)}</p>
                  </li>
                );
              })}
            </ul>
            <dl className="space-y-1 border-t border-ink/10 px-4 py-3 text-[12px]">
              <Row label="Item total" value={inr(order.subtotal_paise)} />
              {order.discount_paise ? <Row label={`Discount ${order.coupon_code}`} value={`− ${inr(order.discount_paise)}`} /> : null}
              {order.service_charge_paise ? <Row label="Service charge" value={inr(order.service_charge_paise)} /> : null}
              {order.packaging_paise ? <Row label="Packaging" value={inr(order.packaging_paise)} /> : null}
              {order.tax_paise ? <Row label={`${settings.tax_label} (${settings.tax_percent}%)`} value={inr(order.tax_paise)} /> : null}
              {order.delivery_fee_paise ? <Row label="Delivery fee" value={inr(order.delivery_fee_paise)} /> : null}
              <div className="flex justify-between border-t border-ink/10 pt-2 font-display text-[14px] font-extrabold">
                <dt>Total</dt>
                <dd className="tabular-nums">{inr(order.total_paise)}</dd>
              </div>
            </dl>
          </section>

          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Customer &amp; delivery</h2>
            <div className="mt-2 grid gap-3 text-[12.5px] sm:grid-cols-2">
              <div>
                <p className="font-semibold">{order.customer_name}</p>
                <p className="flex items-center gap-1.5 text-charcoal/75">
                  <Phone className="h-3 w-3 text-ember" aria-hidden />
                  <a href={`tel:${order.customer_phone}`} className="underline-offset-2 hover:underline">{order.customer_phone}</a>
                </p>
                {order.customer_email ? <p className="break-all text-[11px] text-ash">{order.customer_email}</p> : null}
                {settings.whatsapp_number ? (
                  <a
                    href={`https://wa.me/91${order.customer_phone}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ember"
                  >
                    <MessageCircle className="h-3 w-3" aria-hidden /> WhatsApp customer
                  </a>
                ) : null}
              </div>
              <div className="text-[12px] leading-relaxed text-charcoal/75">
                {order.fulfilment === "delivery" ? (
                  <>
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-ember" aria-hidden />
                      <span>
                        {address.line1}
                        {address.line2 ? `, ${address.line2}` : ""}
                        {address.landmark ? ` (${address.landmark})` : ""}
                        <br />
                        {address.city} {address.pincode}
                      </span>
                    </p>
                  </>
                ) : order.fulfilment === "dinein" ? (
                  <p>Table {table?.label ?? address.table ?? "—"}</p>
                ) : (
                  <p>Pickup at the counter{order.pickup_slot ? ` · ${order.pickup_slot}` : ""}</p>
                )}
                {order.customer_notes ? <p className="mt-2 border-t border-ink/10 pt-2 italic">“{order.customer_notes}”</p> : null}
              </div>
            </div>
          </section>

          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Payments</h2>
            {payments.length ? (
              <table className="mt-2 w-full text-left text-[11.5px]">
                <thead>
                  <tr className="border-b border-ink/10 text-[9px] uppercase tracking-[0.12em] text-ash">
                    <th className="py-1.5 font-semibold">Gateway order</th>
                    <th className="py-1.5 font-semibold">Payment id</th>
                    <th className="py-1.5 font-semibold">Status</th>
                    <th className="py-1.5 font-semibold">Signature</th>
                    <th className="py-1.5 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-ink/5 last:border-0">
                      <td className="py-1.5 font-mono text-[10px]">{p.provider_order_id}</td>
                      <td className="py-1.5 font-mono text-[10px]">{p.provider_payment_id ?? "—"}</td>
                      <td className="py-1.5 capitalize">{p.status}</td>
                      <td className="py-1.5">{p.signature_verified ? "verified" : "—"}</td>
                      <td className="py-1.5 text-right tabular-nums">{inr(p.amount_paise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-1.5 text-[11.5px] text-ash">
                No gateway payment. Method: {order.payment_method.replace(/_/g, " ")}.
              </p>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Actions</h2>
            <div className="mt-3">
              <OrderAdminActions
                orderId={order.id}
                status={order.status as OrderStatus}
                paymentStatus={order.payment_status}
                paymentMethod={order.payment_method}
                permissions={{ updateStatus: can(user, "orders.update_status"), refund: can(user, "orders.refund") }}
              />
            </div>
          </section>

          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Status log</h2>
            <ol className="mt-2 space-y-2 text-[11px]">
              {history.map((h) => (
                <li key={h.id} className="border-l-2 border-ember/40 pl-2.5">
                  <p className="font-semibold capitalize">{STATUS_META[h.status as OrderStatus]?.label ?? h.status}</p>
                  <p className="text-ash">{formatDateTime(h.created_at)}</p>
                  {h.note ? <p className="text-charcoal/70">{h.note}</p> : null}
                </li>
              ))}
            </ol>
          </section>

          <section className="border-2 border-ink bg-white p-4 text-[11px] leading-relaxed text-charcoal/70">
            <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink">Receipt</p>
            <p className="mt-1.5">
              Send the customer view link to share the live status. Printing uses the browser dialog — add a thermal printer in the
              browser settings for 80 mm paper.
            </p>
            <Link
              href="/admin/kitchen"
              className="mt-2 inline-flex items-center gap-1 border border-ink/25 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.1em]"
            >
              <Printer className="h-3 w-3" aria-hidden /> Print from the kitchen board
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-charcoal/70">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
