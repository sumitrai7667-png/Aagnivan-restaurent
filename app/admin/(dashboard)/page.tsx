import Link from "next/link";
import { ArrowUpRight, AlertTriangle, Bell, ChefHat, TrendingUp } from "lucide-react";
import { requireAdminPage } from "@/lib/auth/admin";
import { getSettings, setupProgress } from "@/lib/settings";
import { kpis, popularItems, revenueSeries, paymentBreakdown, recentNotifications, fulfilmentBreakdown } from "@/lib/admin/stats";
import { listOrders, STATUS_META, PAYMENT_STATUS_META, type OrderStatus } from "@/lib/orders";
import { reservationCounts } from "@/lib/reservations";
import { Badge } from "@/components/ui/badge";
import { RevenueChart, MiniBars } from "@/components/admin/charts";
import { formatDateTime, greetingWord, inr, TZ } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Words that describe a role, not a person — never printed after a comma. */
const ROLE_WORDS = new Set(["restaurant", "owner", "admin", "administrator", "manager", "staff", "user", "test", "demo", "kitchen"]);

/**
 * The name to greet with: the person's first name when it is a real name,
 * otherwise the restaurant's trading name (the account may be "Restaurant Owner").
 */
function greetAs(fullName: string | null | undefined, brandName: string | null | undefined): string {
  const first = (fullName ?? "").trim().split(/\s+/)[0] ?? "";
  if (first && !ROLE_WORDS.has(first.toLowerCase())) return first;
  return (brandName ?? "").trim();
}

export default async function AdminOverviewPage() {
  const user = await requireAdminPage("orders.view");
  const settings = getSettings();
  const stats = kpis();
  const series = revenueSeries(14);
  const items = popularItems(5);
  const payments = paymentBreakdown();
  const fulfilment = fulfilmentBreakdown();
  const reservations = reservationCounts();
  const progress = setupProgress();
  const recent = listOrders({ limit: 6 }).rows;
  const notifications = recentNotifications(5);

  const greetedName = greetAs(user.full_name, settings.brand_name);
  const greeting = greetingWord(settings.timezone || TZ);

  const cards = [
    { label: "Revenue today", value: inr(stats.today.revenue), hint: `Yesterday ${inr(stats.yesterday.revenue)}` },
    { label: "Orders today", value: String(stats.today.orders), hint: `${stats.newOrders} awaiting confirmation` },
    { label: "Active orders", value: String(stats.pending), hint: "In the kitchen or on the way" },
    { label: "Unpaid orders", value: String(stats.unpaid), hint: "Collect before closing" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Dashboard · {stats.today_date}</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">
            {greeting}
            {greetedName ? `, ${greetedName}` : ""}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/orders?status=new" className="btn btn-sm border-2 border-ink bg-ink text-ivory">
            <Bell className="h-3.5 w-3.5" aria-hidden /> New orders ({stats.newOrders})
          </Link>
          <Link href="/admin/kitchen" className="btn btn-sm border-2 border-ink bg-white">
            <ChefHat className="h-3.5 w-3.5" aria-hidden /> Kitchen board
          </Link>
        </div>
      </div>

      {settings.demo_mode === 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-ember bg-ember/10 px-4 py-3">
          <p className="flex items-start gap-2 text-[12px] leading-relaxed text-charcoal">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-ember" aria-hidden />
            <span>
              <strong>Demo content is live.</strong> Sample dishes, tables and reviews are shown on the public site. Clear them before
              launch.
            </span>
          </p>
          <Link href="/admin/setup" className="btn btn-sm border-2 border-ember bg-ember text-ivory">
            Open the launch checklist
          </Link>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="border-2 border-ink bg-white p-4">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ash">{card.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">{card.value}</p>
            <p className="mt-1 text-[10.5px] text-ash">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <section className="border-2 border-ink bg-white p-4">
          <RevenueChart data={series} />
          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-ink/10 pt-3 text-center">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">Lifetime revenue</p>
              <p className="font-display text-[15px] font-extrabold tabular-nums">{inr(stats.lifetime.revenue)}</p>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">Total orders</p>
              <p className="font-display text-[15px] font-extrabold tabular-nums">{stats.lifetime.orders}</p>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">Average order</p>
              <p className="font-display text-[15px] font-extrabold tabular-nums">{inr(stats.lifetime.aov)}</p>
            </div>
          </div>
        </section>

        <section className="border-2 border-ink bg-white p-4">
          <h2 className="flex items-center gap-2 font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden /> Most ordered
          </h2>
          <div className="mt-3">
            <MiniBars rows={items.map((i) => ({ label: i.name, value: i.qty, hint: `${i.qty}×` }))} />
          </div>
          <div className="mt-4 border-t border-ink/10 pt-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">Payment mix</p>
            <ul className="mt-1.5 space-y-1 text-[11.5px]">
              {payments.length ? (
                payments.map((p) => (
                  <li key={p.payment_method} className="flex justify-between">
                    <span className="capitalize text-charcoal/75">{p.payment_method.replace(/_/g, " ")}</span>
                    <span className="tabular-nums">{p.c} · {inr(p.total)}</span>
                  </li>
                ))
              ) : (
                <li className="text-ash">No orders yet.</li>
              )}
            </ul>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <section className="border-2 border-ink bg-white">
          <header className="flex items-center justify-between border-b border-ink/10 px-4 py-2.5">
            <h2 className="font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">Latest orders</h2>
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ember">
              All orders <ArrowUpRight className="h-3 w-3" aria-hidden />
            </Link>
          </header>
          {recent.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-ink/10 text-[9px] uppercase tracking-[0.12em] text-ash">
                    <th className="px-4 py-2 font-semibold">Order</th>
                    <th className="px-2 py-2 font-semibold">Customer</th>
                    <th className="px-2 py-2 font-semibold">Type</th>
                    <th className="px-2 py-2 font-semibold">Status</th>
                    <th className="px-2 py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((order) => (
                    <tr key={order.id} className="border-b border-ink/5 last:border-0 hover:bg-ivory/60">
                      <td className="px-4 py-2">
                        <Link href={`/admin/orders/${order.id}`} className="font-semibold text-ink underline-offset-2 hover:underline">
                          {order.order_number}
                        </Link>
                        <p className="text-[10px] text-ash">{formatDateTime(order.placed_at)}</p>
                      </td>
                      <td className="px-2 py-2 text-charcoal/80">{order.customer_name}</td>
                      <td className="px-2 py-2 capitalize text-charcoal/70">{order.fulfilment}</td>
                      <td className="px-2 py-2">
                        <Badge tone={STATUS_META[order.status as OrderStatus]?.tone as never}>
                          {STATUS_META[order.status as OrderStatus]?.label}
                        </Badge>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">
                        {inr(order.total_paise)}
                        <p className="text-[10px] text-ash">{PAYMENT_STATUS_META[order.payment_status]?.label}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-4 py-6 text-[12px] text-ash">No orders yet. Once a customer orders, it appears here instantly.</p>
          )}
        </section>

        <div className="space-y-4">
          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">Reservations</h2>
            <ul className="mt-2 space-y-1.5 text-[12px]">
              <li className="flex justify-between"><span className="text-charcoal/75">Awaiting approval</span><span className="font-semibold">{reservations.pending}</span></li>
              <li className="flex justify-between"><span className="text-charcoal/75">Today</span><span className="font-semibold">{reservations.today}</span></li>
              <li className="flex justify-between"><span className="text-charcoal/75">Upcoming</span><span className="font-semibold">{reservations.upcoming}</span></li>
              <li className="flex justify-between"><span className="text-charcoal/75">Seated now</span><span className="font-semibold">{reservations.seated}</span></li>
            </ul>
            <Link href="/admin/reservations" className="mt-3 inline-block text-[10px] font-bold uppercase tracking-[0.1em] text-ember">
              Manage reservations →
            </Link>
          </section>

          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">Fulfilment mix</h2>
            <div className="mt-2">
              <MiniBars
                rows={fulfilment.map((f) => ({
                  label: f.fulfilment,
                  value: f.c,
                  hint: `${f.c} · ${inr(f.total)}`,
                }))}
              />
            </div>
          </section>

          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">Launch checklist</h2>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-2 flex-1 bg-ink/10">
                <div className="h-full bg-ember" style={{ width: `${progress.percent}%` }} />
              </div>
              <span className="text-[11px] font-bold tabular-nums">{progress.percent}%</span>
            </div>
            <p className="mt-1.5 text-[11px] text-ash">
              {progress.done} of {progress.total} required items complete.
            </p>
            <Link href="/admin/setup" className="mt-2 inline-block text-[10px] font-bold uppercase tracking-[0.1em] text-ember">
              Open checklist →
            </Link>
          </section>

          <section className="border-2 border-ink bg-white p-4">
            <h2 className="font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">Notification log</h2>
            {notifications.length ? (
              <ul className="mt-2 space-y-1 text-[10.5px]">
                {notifications.map((n) => (
                  <li key={n.id} className="flex items-center justify-between gap-2 border-b border-ink/5 pb-1 last:border-0">
                    <span className="truncate text-charcoal/75">{n.template_key}</span>
                    <span className="shrink-0 text-ash">{n.status.replace(/_/g, " ")}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[11px] text-ash">No notifications sent yet.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
