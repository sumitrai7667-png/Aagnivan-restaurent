import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/admin";
import { listOrders, STATUS_META, PAYMENT_STATUS_META, type OrderStatus } from "@/lib/orders";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, inr, todayInTz } from "@/lib/utils";
import { Search } from "lucide-react";

export const dynamic = "force-dynamic";

const RANGES = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "all", label: "All time" },
];

const STATUSES = ["all", "new", "active", "pending", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled", "refund_requested", "refunded"];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; range?: string; payment?: string; fulfilment?: string; q?: string; from?: string; to?: string }>;
}) {
  await requireAdminPage("orders.view");
  const params = await searchParams;
  const today = todayInTz();

  const range = params.range ?? "7d";
  let from: string | undefined;
  let to: string | undefined;
  if (range === "today") {
    from = today;
    to = today;
  } else if (range === "yesterday") {
    const d = new Date(today + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 1);
    from = d.toISOString().slice(0, 10);
    to = from;
  } else if (range === "7d") {
    const d = new Date(today + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 6);
    from = d.toISOString().slice(0, 10);
    to = today;
  } else if (range === "30d") {
    const d = new Date(today + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 29);
    from = d.toISOString().slice(0, 10);
    to = today;
  } else if (params.from || params.to) {
    from = params.from;
    to = params.to;
  }

  const { rows, total } = listOrders({
    status: params.status ?? "all",
    paymentStatus: params.payment ?? "all",
    fulfilment: params.fulfilment ?? "all",
    from,
    to,
    q: params.q,
    limit: 100,
  });

  const qs = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = { status: params.status, range, payment: params.payment, fulfilment: params.fulfilment, q: params.q, ...overrides };
    for (const [k, v] of Object.entries(merged)) if (v && v !== "all") next.set(k, v);
    return `?${next.toString()}`;
  };

  const sum = rows.reduce((acc, r) => acc + (r.status === "cancelled" || r.status === "refunded" ? 0 : r.total_paise), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Operations</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Orders</h1>
          <p className="mt-1 text-[11.5px] text-ash">
            {total} order(s) · {inr(sum)} in this view · {rows.length} shown
          </p>
        </div>
        <form action="/admin/orders" className="flex items-center gap-2">
          <input type="hidden" name="range" value={range} />
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ash" aria-hidden />
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Order no, name, phone"
              aria-label="Search orders"
              className="h-9 w-56 border-2 border-ink/25 bg-white pl-8 pr-2 text-[12px]"
            />
          </div>
          <button type="submit" className="h-9 border-2 border-ink bg-ink px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ivory">
            Search
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {RANGES.map((r) => (
          <Link
            key={r.key}
            href={qs({ range: r.key })}
            className={`border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
              range === r.key ? "border-ink bg-ink text-ivory" : "border-ink/20 bg-white text-charcoal hover:border-ink"
            }`}
          >
            {r.label}
          </Link>
        ))}
        <span className="mx-1 w-px self-stretch bg-ink/15" aria-hidden />
        <form action="/admin/orders" className="flex items-center gap-1.5">
          <input type="hidden" name="range" value="custom" />
          <input type="date" name="from" defaultValue={params.from ?? ""} aria-label="From date" className="h-8 border border-ink/25 bg-white px-1.5 text-[11px]" />
          <input type="date" name="to" defaultValue={params.to ?? ""} aria-label="To date" className="h-8 border border-ink/25 bg-white px-1.5 text-[11px]" />
          <button type="submit" className="h-8 border border-ink/30 bg-white px-2 text-[10px] font-bold uppercase">
            Apply
          </button>
        </form>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={qs({ status: s })}
            className={`shrink-0 border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
              (params.status ?? "all") === s ? "border-ember bg-ember text-ivory" : "border-ink/20 bg-white text-charcoal hover:border-ink"
            }`}
          >
            {s === "all" ? "All statuses" : STATUS_META[s as OrderStatus]?.label ?? s}
          </Link>
        ))}
        <span className="mx-1 w-px self-stretch bg-ink/15" aria-hidden />
        {[
          { key: "fulfilment", options: [["all", "All types"], ["delivery", "Delivery"], ["pickup", "Pickup"], ["dinein", "Dine-in"]], current: params.fulfilment ?? "all" },
          { key: "payment", options: [["all", "Any payment"], ["paid", "Paid"], ["unpaid", "Unpaid"], ["pending", "Pending"], ["refund_pending", "Refund pending"]], current: params.payment ?? "all" },
        ].map((group) => (
          <div key={group.key} className="flex shrink-0 gap-1">
            {group.options.map(([value, label]) => (
              <Link
                key={value}
                href={qs({ [group.key]: value })}
                className={`border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                  group.current === value ? "border-ink bg-ink text-ivory" : "border-ink/20 bg-white text-charcoal hover:border-ink"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>

      <div className="overflow-x-auto border-2 border-ink bg-white">
        <table className="w-full min-w-[820px] text-left text-[12px]">
          <thead className="bg-ink text-ivory">
            <tr className="text-[9px] uppercase tracking-[0.12em]">
              <th className="px-3 py-2 font-semibold">Order</th>
              <th className="px-2 py-2 font-semibold">Customer</th>
              <th className="px-2 py-2 font-semibold">Type</th>
              <th className="px-2 py-2 font-semibold">Status</th>
              <th className="px-2 py-2 font-semibold">Payment</th>
              <th className="px-2 py-2 text-right font-semibold">Total</th>
              <th className="px-3 py-2 text-right font-semibold">Placed</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((order) => (
              <tr key={order.id} className="border-b border-ink/8 last:border-0 hover:bg-ivory/70">
                <td className="px-3 py-2">
                  <Link href={`/admin/orders/${order.id}`} className="font-semibold underline-offset-2 hover:underline">
                    {order.order_number}
                  </Link>
                  {order.source === "qr" ? <span className="ml-1.5 border border-gold/60 bg-gold/15 px-1 text-[8px] uppercase tracking-[0.1em]">QR</span> : null}
                  {order.status === "pending" ? <span className="ml-1.5 bg-ember px-1 text-[8px] font-bold uppercase text-ivory">new</span> : null}
                </td>
                <td className="px-2 py-2">
                  <p className="text-charcoal">{order.customer_name}</p>
                  <p className="text-[10px] text-ash">{order.customer_phone}</p>
                </td>
                <td className="px-2 py-2 capitalize text-charcoal/70">{order.fulfilment}</td>
                <td className="px-2 py-2">
                  <Badge tone={STATUS_META[order.status as OrderStatus]?.tone as never}>{STATUS_META[order.status as OrderStatus]?.label}</Badge>
                </td>
                <td className="px-2 py-2">
                  <Badge tone={PAYMENT_STATUS_META[order.payment_status]?.tone as never}>{PAYMENT_STATUS_META[order.payment_status]?.label}</Badge>
                  <p className="mt-0.5 text-[9px] uppercase text-ash">{order.payment_method.replace(/_/g, " ")}</p>
                </td>
                <td className="px-2 py-2 text-right tabular-nums">{inr(order.total_paise)}</td>
                <td className="px-3 py-2 text-right text-[10.5px] text-ash">{formatDateTime(order.placed_at)}</td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-[12px] text-ash">
                  No orders match these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
