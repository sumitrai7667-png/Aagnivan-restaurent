import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdminPage } from "@/lib/auth/admin";
import { all } from "@/lib/db";
import { formatDateTime, inr, maskPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdminPage("customers.view");
  const { q } = await searchParams;

  const where: string[] = [];
  const params: unknown[] = [];
  if (q) {
    where.push(`(p.full_name LIKE ? OR p.phone LIKE ? OR p.email LIKE ?)`);
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const rows = all<{
    id: string;
    full_name: string;
    email: string | null;
    phone: string | null;
    created_at: string;
    order_count: number;
    spend: number;
    last_order: string | null;
    reservation_count: number;
  }>(
    `SELECT p.id, p.full_name, p.email, p.phone, p.created_at,
            (SELECT COUNT(*) FROM orders o WHERE o.user_id = p.id OR (o.user_id IS NULL AND o.customer_phone = p.phone)) AS order_count,
            (SELECT COALESCE(SUM(o.total_paise), 0) FROM orders o WHERE (o.user_id = p.id OR (o.user_id IS NULL AND o.customer_phone = p.phone)) AND o.status NOT IN ('cancelled','refunded')) AS spend,
            (SELECT MAX(o.placed_at) FROM orders o WHERE o.user_id = p.id OR (o.user_id IS NULL AND o.customer_phone = p.phone)) AS last_order,
            (SELECT COUNT(*) FROM reservations r WHERE r.user_id = p.id OR (r.user_id IS NULL AND r.phone = p.phone)) AS reservation_count
     FROM profiles p
     ${whereSql}
     ORDER BY last_order DESC NULLS LAST, p.created_at DESC
     LIMIT 100`,
    params
  );

  const guestOrders = all<{ customer_phone: string; customer_name: string; orders: number; spend: number; last_order: string }>(
    `SELECT customer_phone, MAX(customer_name) AS customer_name, COUNT(*) AS orders, COALESCE(SUM(total_paise),0) AS spend, MAX(placed_at) AS last_order
     FROM orders WHERE user_id IS NULL GROUP BY customer_phone ORDER BY orders DESC LIMIT 20`
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Relationships</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Customers</h1>
          <p className="mt-1 text-[11.5px] text-ash">{rows.length} registered account(s) shown · personal data is staff-only</p>
        </div>
        <form action="/admin/customers" className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ash" aria-hidden />
            <input name="q" defaultValue={q ?? ""} placeholder="Name, phone, e-mail" aria-label="Search customers" className="h-9 w-56 border-2 border-ink/25 bg-white pl-8 pr-2 text-[12px]" />
          </div>
          <button type="submit" className="h-9 border-2 border-ink bg-ink px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ivory">
            Search
          </button>
        </form>
      </div>

      <div className="overflow-x-auto border-2 border-ink bg-white">
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className="bg-ink text-ivory">
            <tr className="text-[9px] uppercase tracking-[0.12em]">
              <th className="px-3 py-2 font-semibold">Customer</th>
              <th className="px-2 py-2 font-semibold">Contact</th>
              <th className="px-2 py-2 text-right font-semibold">Orders</th>
              <th className="px-2 py-2 text-right font-semibold">Spend</th>
              <th className="px-2 py-2 text-right font-semibold">Bookings</th>
              <th className="px-3 py-2 text-right font-semibold">Last order</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-ink/8 last:border-0">
                <td className="px-3 py-2">
                  <p className="font-semibold">{c.full_name}</p>
                  <p className="text-[10px] text-ash">joined {formatDateTime(c.created_at)}</p>
                </td>
                <td className="px-2 py-2 text-[11px] text-charcoal/75">
                  {c.phone ? <span className="block">{maskPhone(c.phone)}</span> : null}
                  {c.email ? <span className="block truncate">{c.email}</span> : null}
                </td>
                <td className="px-2 py-2 text-right tabular-nums">{c.order_count}</td>
                <td className="px-2 py-2 text-right tabular-nums">{inr(c.spend)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{c.reservation_count}</td>
                <td className="px-3 py-2 text-right text-[10.5px] text-ash">{c.last_order ? formatDateTime(c.last_order) : "—"}</td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-[12px] text-ash">
                  No customer accounts yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <section className="border-2 border-ink bg-white">
        <h2 className="border-b border-ink/10 px-4 py-2 font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">
          Guest orders (no account) — top numbers
        </h2>
        <ul className="divide-y divide-ink/8">
          {guestOrders.map((g) => (
            <li key={g.customer_phone} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-[11.5px]">
              <span className="font-medium">{maskPhone(g.customer_phone)}</span>
              <span className="text-ash">{g.orders} orders · {inr(g.spend)}</span>
              <Link href={`/admin/orders?q=${g.customer_phone}`} className="text-[10px] font-bold uppercase tracking-[0.1em] text-ember">
                View orders
              </Link>
            </li>
          ))}
          {!guestOrders.length ? <li className="px-4 py-6 text-[12px] text-ash">No guest orders yet.</li> : null}
        </ul>
      </section>

      <p className="text-[10.5px] leading-relaxed text-ash">
        Phone numbers are masked in this list. Full contact details are visible only inside an individual order, where staff need them
        to deliver or call the customer.
      </p>
    </div>
  );
}
