import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { listCustomerReservations } from "@/lib/account";
import { RESERVATION_STATUS_META, type ReservationStatus } from "@/lib/reservations";
import { getSettings } from "@/lib/settings";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { formatDateLong, formatTime12h } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AccountReservationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account/reservations");
  const reservations = listCustomerReservations(user.id, user.phone ?? "");
  const settings = getSettings();

  return (
    <div>
      <p className="eyebrow">Bookings</p>
      <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold uppercase tracking-tight">My reservations</h1>
      <p className="mt-2 text-[13px] text-charcoal/70">
        Bookings made with this account or mobile number. To change or cancel, call the restaurant with your reference.
      </p>

      {reservations.length ? (
        <ul className="mt-6 space-y-3">
          {reservations.map((r) => (
            <li key={r.id} className="border-2 border-ink bg-white/60 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[14px] font-extrabold uppercase tracking-tight">
                    {formatDateLong(r.reserved_date)} · {formatTime12h(r.reserved_time)}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-ash">
                    {r.guests} guests · Reference {r.reference}
                    {r.table_label ? ` · Table ${r.table_label}` : ""}
                  </p>
                  {r.special_requests ? <p className="mt-1 text-[11.5px] italic text-charcoal/60">“{r.special_requests}”</p> : null}
                  {r.staff_note ? <p className="mt-1 text-[11.5px] text-charcoal/70">{r.staff_note}</p> : null}
                </div>
                <Badge tone={RESERVATION_STATUS_META[r.status as ReservationStatus]?.tone as never}>
                  {RESERVATION_STATUS_META[r.status as ReservationStatus]?.label}
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6">
          <EmptyState
            title="No reservations yet"
            description={
              settings.reservation_enabled
                ? "Book a table and it will appear here with its reference and confirmation status."
                : "Online reservations are not open yet — call the restaurant and the team will hold a table."
            }
            action={<ButtonLink href="/reservations">Book a table</ButtonLink>}
          />
        </div>
      )}

      <p className="mt-6 text-[11.5px] text-ash">
        Looking up a guest booking?{" "}
        <Link href="/track" className="underline">
          Use the reservation reference
        </Link>
        .
      </p>
    </div>
  );
}
