import { requireAdminPage } from "@/lib/auth/admin";
import { couponPerformance, customerGrowth, fulfilmentBreakdown, kpis, popularItems, reservationTrend, revenueSeries, paymentBreakdown } from "@/lib/admin/stats";
import { RevenueChart, MiniBars } from "@/components/admin/charts";
import { inr, formatDateLong } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  await requireAdminPage("analytics.view");
  const stats = kpis();
  const series30 = revenueSeries(30);
  const items = popularItems(10);
  const fulfilment = fulfilmentBreakdown();
  const payments = paymentBreakdown();
  const coupons = couponPerformance();
  const growth = customerGrowth(30);
  const reservations = reservationTrend(14);

  const totalRevenue = series30.reduce((s, d) => s + d.revenue, 0);
  const totalOrders = series30.reduce((s, d) => s + d.orders, 0);
  const aov = totalOrders ? Math.round(totalRevenue / totalOrders) : 0;
  const bestDay = [...series30].sort((a, b) => b.revenue - a.revenue)[0];
  const repeatRate = growth.total ? Math.round((growth.repeat / growth.total) * 100) : 0;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Reports · all figures come from the database</p>
        <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Analytics</h1>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Revenue · 30 days", value: inr(totalRevenue) },
          { label: "Orders · 30 days", value: String(totalOrders) },
          { label: "Average order value", value: inr(aov) },
          { label: "Repeat customer rate", value: `${repeatRate}%` },
        ].map((card) => (
          <div key={card.label} className="border-2 border-ink bg-white p-4">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ash">{card.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      <section className="border-2 border-ink bg-white p-4">
        <RevenueChart data={series30} />
        <p className="mt-2 text-[10.5px] text-ash">
          Best day in this window: {bestDay ? `${formatDateLong(bestDay.date)} · ${inr(bestDay.revenue)}` : "no sales yet"}.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="border-2 border-ink bg-white p-4">
          <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Top dishes</h2>
          <div className="mt-3">
            <MiniBars rows={items.map((i) => ({ label: i.name, value: i.qty, hint: `${i.qty}× · ${inr(i.revenue)}` }))} />
          </div>
        </section>

        <section className="border-2 border-ink bg-white p-4">
          <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Fulfilment &amp; payments</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">By service</p>
              <MiniBars rows={fulfilment.map((f) => ({ label: f.fulfilment, value: f.c, hint: `${f.c}` }))} />
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">By method</p>
              <MiniBars rows={payments.map((p) => ({ label: p.payment_method.replace(/_/g, " "), value: p.c, hint: `${p.c}` }))} />
            </div>
          </div>
        </section>

        <section className="border-2 border-ink bg-white p-4">
          <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Coupon performance</h2>
          {coupons.length ? (
            <table className="mt-2 w-full text-left text-[11.5px]">
              <thead>
                <tr className="text-[9px] uppercase tracking-[0.12em] text-ash">
                  <th className="py-1 font-semibold">Code</th>
                  <th className="py-1 text-right font-semibold">Uses</th>
                  <th className="py-1 text-right font-semibold">Discount given</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.code} className="border-t border-ink/8">
                    <td className="py-1 font-mono">{c.code}</td>
                    <td className="py-1 text-right tabular-nums">{c.uses}</td>
                    <td className="py-1 text-right tabular-nums">{inr(c.discount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-2 text-[11.5px] text-ash">No coupons yet.</p>
          )}
        </section>

        <section className="border-2 border-ink bg-white p-4">
          <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Reservations · 14 days</h2>
          {reservations.length ? (
            <MiniBars rows={reservations.map((r) => ({ label: r.d, value: r.c, hint: `${r.guests} guests` }))} />
          ) : (
            <p className="mt-2 text-[11.5px] text-ash">No reservations in this window.</p>
          )}
          <p className="mt-3 text-[10.5px] leading-relaxed text-ash">
            Customer accounts: {growth.total} total · {growth.repeat} customers have ordered more than once. No personal data is shown
            in analytics.
          </p>
        </section>
      </div>

      <section className="border-2 border-ink bg-white p-4">
        <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">Lifetime summary</h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-4">
          <Metric label="Revenue" value={inr(stats.lifetime.revenue)} />
          <Metric label="Orders" value={String(stats.lifetime.orders)} />
          <Metric label="Cancelled" value={String(stats.cancelled)} />
          <Metric label="Completed" value={String(stats.completed)} />
        </div>
        <p className="mt-3 text-[10.5px] text-ash">
          Cancelled and refunded orders are excluded from revenue so the numbers match what the restaurant actually collected.
        </p>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-ink/15 px-3 py-2">
      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">{label}</p>
      <p className="font-display text-[15px] font-extrabold tabular-nums">{value}</p>
    </div>
  );
}
