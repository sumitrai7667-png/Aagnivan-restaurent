import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/admin";
import { can } from "@/lib/auth/session";
import { listReservations, reservationCounts, totalSeats } from "@/lib/reservations";
import { getSettings } from "@/lib/settings";
import { ReservationTable, type AdminReservation } from "@/components/admin/reservation-table";
import { todayInTz, addDays } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; status?: string; q?: string }>;
}) {
  const user = await requireAdminPage("reservations.view");
  const params = await searchParams;
  const settings = getSettings();
  const today = todayInTz(settings.timezone);

  const filter = params.status ?? "upcoming";
  const rows = listReservations({
    date: params.date || undefined,
    status: filter,
    q: params.q,
    limit: 150,
  });
  const counts = reservationCounts();
  const seats = totalSeats();

  const mapped: AdminReservation[] = rows.map((r) => ({
    id: r.id,
    reference: r.reference,
    customer_name: r.customer_name,
    phone: r.phone,
    email: r.email,
    reserved_date: r.reserved_date,
    reserved_time: r.reserved_time,
    guests: r.guests,
    special_requests: r.special_requests,
    status: r.status,
    staff_note: r.staff_note,
    table_label: (r as unknown as { table_label: string | null }).table_label,
  }));

  const tabs = [
    { key: "upcoming", label: `Upcoming (${counts.upcoming})` },
    { key: "pending", label: `Awaiting approval (${counts.pending})` },
    { key: "confirmed", label: "Confirmed" },
    { key: "seated", label: "Seated" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
    { key: "rejected", label: "Rejected" },
    { key: "all", label: "All" },
  ];

  const configure = !settings.reservation_enabled;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Front desk</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Reservations</h1>
          <p className="mt-1 text-[11.5px] text-ash">
            {counts.today} today · {counts.pending} awaiting approval · {seats} seats across active tables
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/tables" className="border-2 border-ink/30 bg-white px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em]">
            Manage tables
          </Link>
          <Link href="/admin/settings" className="border-2 border-ink bg-ink px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-ivory">
            Reservation settings
          </Link>
        </div>
      </div>

      {configure ? (
        <div className="border-2 border-amber-600 bg-amber-50 px-4 py-3 text-[12px] leading-relaxed text-amber-900">
          <strong>Online reservations are switched off.</strong> Enable them in Admin → Settings → Reservations, and set opening hours
          plus at least one active table with seats, or customers will not see any slots.
        </div>
      ) : null}
      {!settings.reservation_enabled || seats === 0 ? null : null}

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin/reservations?status=${tab.key}${params.date ? `&date=${params.date}` : ""}`}
            className={`border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
              filter === tab.key ? "border-ember bg-ember text-ivory" : "border-ink/20 bg-white text-charcoal hover:border-ink"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <form action="/admin/reservations" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="status" value={filter} />
        <div>
          <label htmlFor="rq" className="mb-1 block text-[9px] font-bold uppercase tracking-[0.12em] text-ash">
            Search guest
          </label>
          <input id="rq" name="q" defaultValue={params.q ?? ""} placeholder="Name, phone, reference" className="h-9 w-52 border-2 border-ink/25 bg-white px-2 text-[12px]" />
        </div>
        <div>
          <label htmlFor="rd" className="mb-1 block text-[9px] font-bold uppercase tracking-[0.12em] text-ash">
            Exact date
          </label>
          <input id="rd" type="date" name="date" defaultValue={params.date ?? ""} className="h-9 border-2 border-ink/25 bg-white px-2 text-[12px]" />
        </div>
        <button type="submit" className="h-9 border-2 border-ink bg-ink px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ivory">
          Filter
        </button>
        <Link href={`/admin/reservations?status=${filter}&date=${today}`} className="h-9 border-2 border-ink/25 bg-white px-3 text-[10px] font-bold uppercase leading-[2rem] tracking-[0.1em]">
          Today
        </Link>
        <Link href={`/admin/reservations?status=${filter}&date=${addDays(today, 1)}`} className="h-9 border-2 border-ink/25 bg-white px-3 text-[10px] font-bold uppercase leading-[2rem] tracking-[0.1em]">
          Tomorrow
        </Link>
      </form>

      <ReservationTable rows={mapped} canManage={can(user, "reservations.manage")} />
    </div>
  );
}
