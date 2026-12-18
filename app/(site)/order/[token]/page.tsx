import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Circle, Clock, MapPin, Phone, Receipt, Bike, Store, UtensilsCrossed, AlertTriangle } from "lucide-react";
import { getOrderByTracking, orderHistory, orderItems, STATUS_META, PAYMENT_STATUS_META, FULFILMENT_META, type OrderStatus } from "@/lib/orders";
import { getSettings, onlinePaymentsAvailable } from "@/lib/settings";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { OrderActions } from "@/components/orders/order-actions";
import { formatDateTime, inr, maskPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order status", robots: { index: false, follow: false } };

const TIMELINE: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "completed"];

export default async function OrderStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ new?: string; paid?: string }>;
}) {
  const { token } = await params;
  const { new: isNew, paid } = await searchParams;
  const order = getOrderByTracking(token);
  if (!order) notFound();

  const items = orderItems(order.id);
  const history = orderHistory(order.id);
  const settings = getSettings();
  const address = JSON.parse(order.address_json || "{}") as Record<string, string>;
  const meta = STATUS_META[order.status];
  const payment = PAYMENT_STATUS_META[order.payment_status] ?? { label: order.payment_status, tone: "amber" };

  const isDinein = order.fulfilment === "dinein";
  const steps = isDinein ? (["pending", "confirmed", "preparing", "ready", "completed"] as OrderStatus[]) : TIMELINE;
  const currentIndex =
    order.status === "out_for_delivery" ? 3 : order.status === "cancelled" ? -1 : Math.max(0, steps.indexOf(order.status as OrderStatus));

  const canPay =
    order.payment_method === "razorpay" && order.payment_status !== "paid" && !["cancelled", "refunded"].includes(order.status) && onlinePaymentsAvailable(settings);
  const canCancel = ["pending", "confirmed"].includes(order.status);

  return (
    <section className="bg-ivory">
      <div className="shell py-10 sm:py-14">
        {isNew || paid ? (
          <div className="mb-6 flex items-start gap-3 border-2 border-emerald-700 bg-emerald-50 px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden />
            <div>
              <p className="font-display text-[14px] font-extrabold uppercase tracking-tight text-emerald-900">
                {paid ? "Payment received — order confirmed" : "Order placed"}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-900/80">
                Keep this page — it is your live order status. We have also sent the details to the contact you provided where
                notifications are enabled.
              </p>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Order {order.order_number}</p>
            <h1 className="mt-2 display text-display-sm">{meta.label}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-charcoal/70">
              <Badge tone={payment.tone as never}>{payment.label}</Badge>
              <span>{FULFILMENT_META[order.fulfilment].label}</span>
              <span aria-hidden>·</span>
              <span>Placed {formatDateTime(order.placed_at)}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/menu" variant="outline" size="sm">
              Order again
            </ButtonLink>
            {settings.phone_primary ? (
              <ButtonLink href={`tel:${settings.phone_primary.replace(/\s/g, "")}`} variant="dark" size="sm">
                <Phone className="h-3.5 w-3.5" aria-hidden /> Call restaurant
              </ButtonLink>
            ) : null}
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-6">
            {/* timeline */}
            <div className="border-2 border-ink bg-white/60 p-5">
              <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Progress</h2>
              {order.status === "cancelled" ? (
                <p className="mt-4 flex items-start gap-2 border-2 border-red-700 bg-red-50 px-3 py-2 text-[12.5px] leading-relaxed text-red-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>
                    This order was cancelled. {order.cancellation_reason || ""}
                    {order.payment_status === "refund_pending" ? " A refund is being processed by the restaurant." : ""}
                  </span>
                </p>
              ) : (
                <ol className="mt-4 space-y-0">
                  {steps.map((step, i) => {
                    const done = i <= currentIndex;
                    const active = i === currentIndex;
                    const label =
                      step === "ready" && order.fulfilment === "delivery"
                        ? "Ready for dispatch"
                        : step === "ready" && isDinein
                          ? "Served / served soon"
                          : STATUS_META[step].label;
                    return (
                      <li key={step} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          {done ? (
                            <CheckCircle2 className={`h-5 w-5 ${active ? "text-ember" : "text-emerald-700"}`} aria-hidden />
                          ) : (
                            <Circle className="h-5 w-5 text-ink/20" aria-hidden />
                          )}
                          {i < steps.length - 1 ? <span className={`my-0.5 h-6 w-px ${done ? "bg-emerald-700/40" : "bg-ink/10"}`} aria-hidden /> : null}
                        </div>
                        <div className="pb-1">
                          <p className={`text-[13px] font-bold ${done ? "text-ink" : "text-ash"}`}>{label}</p>
                          {active ? <p className="text-[11.5px] text-ember">Current status</p> : null}
                        </div>
                      </li>
                    );
                  })}
                  {order.status === "out_for_delivery" ? (
                    <li className="flex gap-3">
                      <Bike className="h-5 w-5 text-ember" aria-hidden />
                      <p className="text-[13px] font-bold text-ink">Out for delivery</p>
                    </li>
                  ) : null}
                </ol>
              )}

              <div className="mt-4 flex flex-wrap gap-3 border-t border-ink/10 pt-4">
                <OrderActions
                  orderId={order.id}
                  trackingToken={order.tracking_token}
                  orderNumber={order.order_number}
                  amountPaise={order.total_paise}
                  canPay={canPay}
                  canCancel={canCancel}
                  customerName={order.customer_name}
                  customerPhone={order.customer_phone}
                  customerEmail={order.customer_email}
                />
              </div>
              {!canPay && order.payment_method === "razorpay" && order.payment_status !== "paid" && !onlinePaymentsAvailable(settings) ? (
                <p className="mt-2 text-[11.5px] text-ash">
                  Online payment is currently unavailable. Please call the restaurant to settle this order.
                </p>
              ) : null}
            </div>

            {/* items */}
            <div className="border-2 border-ink bg-white/60 p-5">
              <h2 className="flex items-center gap-2 font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">
                <Receipt className="h-4 w-4" aria-hidden /> Your order
              </h2>
              <ul className="mt-4 divide-y divide-ink/10">
                {items.map((item) => {
                  const mods = JSON.parse(item.modifiers_json || "[]") as Array<{ name: string }>;
                  return (
                    <li key={item.id} className="flex justify-between gap-3 py-2.5 text-[13px]">
                      <div>
                        <p className="font-semibold text-ink">
                          {item.quantity} × {item.name_snapshot}
                        </p>
                        {mods.length ? <p className="text-[11.5px] text-ash">{mods.map((m) => m.name).join(" · ")}</p> : null}
                        {item.notes ? <p className="text-[11.5px] italic text-ash">“{item.notes}”</p> : null}
                      </div>
                      <p className="shrink-0 tabular-nums text-charcoal/80">{inr(item.line_total_paise)}</p>
                    </li>
                  );
                })}
              </ul>
              <dl className="mt-3 space-y-1.5 border-t-2 border-ink/10 pt-3 text-[12.5px]">
                <Line label="Item total" value={inr(order.subtotal_paise)} />
                {order.discount_paise > 0 ? <Line label={`Discount${order.coupon_code ? ` (${order.coupon_code})` : ""}`} value={`− ${inr(order.discount_paise)}`} /> : null}
                {order.service_charge_paise > 0 ? <Line label="Service charge" value={inr(order.service_charge_paise)} /> : null}
                {order.packaging_paise > 0 ? <Line label="Packaging" value={inr(order.packaging_paise)} /> : null}
                {order.tax_paise > 0 ? <Line label={`${settings.tax_label} (${settings.tax_percent}%)`} value={inr(order.tax_paise)} /> : null}
                {order.delivery_fee_paise > 0 ? <Line label="Delivery fee" value={inr(order.delivery_fee_paise)} /> : null}
                <div className="flex justify-between border-t border-ink/10 pt-2 font-display text-[15px] font-extrabold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{inr(order.total_paise)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="space-y-6">
            <div className="border-2 border-ink bg-white/60 p-5">
              <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">
                {order.fulfilment === "delivery" ? "Delivering to" : order.fulfilment === "pickup" ? "Pickup at" : "Table order"}
              </h2>
              <div className="mt-3 space-y-1.5 text-[12.5px] leading-relaxed text-charcoal/80">
                {order.fulfilment === "delivery" ? (
                  <>
                    <p className="font-semibold text-ink">{order.customer_name}</p>
                    <p>{address.line1}</p>
                    {address.line2 ? <p>{address.line2}</p> : null}
                    {address.landmark ? <p className="text-ash">{address.landmark}</p> : null}
                    <p>
                      {address.city} {address.pincode}
                    </p>
                  </>
                ) : order.fulfilment === "pickup" ? (
                  <>
                    <p className="font-semibold text-ink">{settings.brand_name}</p>
                    <p>{[settings.address_line1, settings.address_line2].filter(Boolean).join(", ")}</p>
                    <p>
                      {settings.city} {settings.pincode}
                    </p>
                    <p className="text-ash">Show your order number at the counter.</p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold text-ink">Table {address.table ?? "—"}</p>
                    <p className="text-ash">Food will be served at your table. Pay at the table when you finish.</p>
                  </>
                )}
                <p className="pt-2 text-ash">
                  {order.customer_name} · {maskPhone(order.customer_phone)}
                </p>
                {order.customer_notes ? <p className="border-t border-ink/10 pt-2 italic">“{order.customer_notes}”</p> : null}
              </div>
              {order.fulfilment === "delivery" && settings.maps_url ? (
                <a href={settings.maps_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ember">
                  <MapPin className="h-3.5 w-3.5" aria-hidden /> Restaurant location
                </a>
              ) : null}
            </div>

            <div className="border-2 border-ink bg-white/60 p-5">
              <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Updates</h2>
              <ol className="mt-3 space-y-2.5">
                {history.map((h) => (
                  <li key={h.id} className="flex gap-2.5 text-[12px]">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ash" aria-hidden />
                    <div>
                      <p className="font-semibold text-ink">{STATUS_META[h.status as OrderStatus]?.label ?? h.status}</p>
                      <p className="text-ash">{formatDateTime(h.created_at)}</p>
                      {h.note ? <p className="text-charcoal/70">{h.note}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border-2 border-ink/15 bg-white/40 p-5 text-[11.5px] leading-relaxed text-charcoal/70">
              <p className="font-bold uppercase tracking-[0.1em] text-ink">Need help?</p>
              <p className="mt-1.5">
                Quote order <strong>{order.order_number}</strong>.{" "}
                {settings.phone_primary ? (
                  <a href={`tel:${settings.phone_primary.replace(/\s/g, "")}`} className="underline">
                    Call {settings.phone_primary}
                  </a>
                ) : (
                  "Call the restaurant"
                )}
                . See our{" "}
                <Link href="/refund-policy" className="underline">
                  refund policy
                </Link>
                .
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-ash">
                {order.fulfilment === "delivery" ? <Bike className="h-3.5 w-3.5" aria-hidden /> : order.fulfilment === "pickup" ? <Store className="h-3.5 w-3.5" aria-hidden /> : <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden />}
                Saved tracking link: keep this page bookmarked — it works without signing in.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-charcoal/70">{label}</dt>
      <dd className="tabular-nums text-ink">{value}</dd>
    </div>
  );
}
