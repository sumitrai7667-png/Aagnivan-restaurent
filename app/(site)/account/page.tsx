import Link from "next/link";
import { ArrowRight, ShoppingBag, CalendarCheck, MapPin } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { accountStats, listAddresses, listCustomerOrders, listCustomerReservations } from "@/lib/account";
import { STATUS_META, PAYMENT_STATUS_META, type OrderStatus } from "@/lib/orders";
import { RESERVATION_STATUS_META, type ReservationStatus } from "@/lib/reservations";
import { Badge } from "@/components/ui/badge";
import { formatDateLong, formatDateTime, formatTime12h, inr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AccountOverviewPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  const phone = user.phone ?? "";
  const stats = accountStats(user.id, phone);
  const orders = listCustomerOrders(user.id, phone, 3);
  const reservations = listCustomerReservations(user.id, phone).slice(0, 2);
  const addresses = listAddresses(user.id);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 display text-display-sm">Hello, {user.full_name.split(" ")[0]}</h1>
        <p className="mt-2 text-[13.5px] text-charcoal/70">
          Your orders, bookings and saved addresses live here. Nothing is charged automatically.
        </p>
      </div>

      <div className="grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-3">
        <Stat label="Orders placed" value={String(stats.orderCount)} />
        <Stat label="Lifetime spend" value={inr(stats.lifetimePaise)} />
        <Stat label="Reservations" value={String(stats.reservationCount)} />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Recent orders</h2>
          <Link href="/account/orders" className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.1em] text-ember">
            All orders <ArrowRight className="h-3 w-3" aria-hidden />
          </Link>
        </div>
        {orders.length ? (
          <ul className="mt-3 divide-y divide-ink/10 border-2 border-ink bg-white/60">
            {orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-display text-[13.5px] font-extrabold uppercase tracking-tight">{order.order_number}</p>
                  <p className="mt-0.5 text-[11.5px] text-ash">
                    {formatDateTime(order.placed_at)} · {order.item_count} item(s) · {inr(order.total_paise)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={STATUS_META[order.status as OrderStatus]?.tone as never}>{STATUS_META[order.status as OrderStatus]?.label}</Badge>
                  <Badge tone={PAYMENT_STATUS_META[order.payment_status]?.tone as never}>{PAYMENT_STATUS_META[order.payment_status]?.label}</Badge>
                  <Link href={`/order/${order.tracking_token}`} className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink underline underline-offset-4">
                    View
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 border-2 border-ink/15 bg-white/50 p-6 text-center">
            <ShoppingBag className="mx-auto h-6 w-6 text-ash" aria-hidden />
            <p className="mt-2 text-[13px] font-semibold">No orders yet</p>
            <Link href="/menu" className="mt-2 inline-block text-[11px] font-bold uppercase tracking-[0.1em] text-ember underline">
              Explore the menu
            </Link>
          </div>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Reservations</h2>
            <Link href="/account/reservations" className="text-[11px] font-bold uppercase tracking-[0.1em] text-ember">
              All
            </Link>
          </div>
          {reservations.length ? (
            <ul className="mt-3 space-y-2">
              {reservations.map((r) => (
                <li key={r.id} className="border-2 border-ink bg-white/60 p-3">
                  <p className="flex items-center justify-between gap-2 text-[12.5px] font-semibold">
                    <span>
                      {formatDateLong(r.reserved_date)} · {formatTime12h(r.reserved_time)}
                    </span>
                    <Badge tone={RESERVATION_STATUS_META[r.status as ReservationStatus]?.tone as never}>
                      {RESERVATION_STATUS_META[r.status as ReservationStatus]?.label}
                    </Badge>
                  </p>
                  <p className="mt-1 text-[11.5px] text-ash">
                    {r.guests} guests · {r.reference}
                    {r.table_label ? ` · Table ${r.table_label}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 border-2 border-ink/15 bg-white/50 p-5 text-center">
              <CalendarCheck className="mx-auto h-5 w-5 text-ash" aria-hidden />
              <p className="mt-1.5 text-[12.5px] text-charcoal/70">No reservations yet.</p>
              <Link href="/reservations" className="mt-1.5 inline-block text-[11px] font-bold uppercase tracking-[0.1em] text-ember underline">
                Book a table
              </Link>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Saved addresses</h2>
            <Link href="/account/addresses" className="text-[11px] font-bold uppercase tracking-[0.1em] text-ember">
              Manage
            </Link>
          </div>
          {addresses.length ? (
            <ul className="mt-3 space-y-2">
              {addresses.slice(0, 2).map((a) => (
                <li key={a.id} className="border-2 border-ink bg-white/60 p-3 text-[12px] leading-relaxed">
                  <p className="font-semibold">{a.label}{a.is_default ? " · default" : ""}</p>
                  <p className="text-charcoal/70">
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}, {a.city} {a.pincode}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 border-2 border-ink/15 bg-white/50 p-5 text-center">
              <MapPin className="mx-auto h-5 w-5 text-ash" aria-hidden />
              <p className="mt-1.5 text-[12.5px] text-charcoal/70">No saved addresses.</p>
              <Link href="/account/addresses" className="mt-1.5 inline-block text-[11px] font-bold uppercase tracking-[0.1em] text-ember underline">
                Add one
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-ivory px-4 py-4">
      <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ash">{label}</p>
      <p className="mt-1 font-display text-xl font-extrabold tabular-nums">{value}</p>
    </div>
  );
}
