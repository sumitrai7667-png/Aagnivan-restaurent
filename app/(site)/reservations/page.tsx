import type { Metadata } from "next";
import { ReservationForm } from "@/components/reservations/reservation-form";
import { getBusinessHours, getSettings, openState } from "@/lib/settings";
import { getGallery } from "@/lib/content";
import { DAY_NAMES, formatTime12h, todayInTz } from "@/lib/utils";
import { CalendarCheck, Clock, Info } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Book a table",
  description:
    "Reserve a table at Agnivaan Grill House, Barganda Chowk, Giridih. Instant confirmation when seats are available, staff review for larger parties.",
  alternates: { canonical: "/reservations" },
};

export default async function ReservationsPage() {
  const s = getSettings();
  const hours = getBusinessHours();
  const state = openState(s, hours);
  const gallery = getGallery(1);

  return (
    <section className="bg-ivory">
      <div className="shell grid gap-10 py-10 sm:py-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
        <div>
          <p className="eyebrow">Reservations</p>
          <h1 className="mt-3 display text-display-md">
            Hold the
            <br />
            table.
          </h1>
          <p className="mt-5 max-w-lg text-[14.5px] leading-relaxed text-charcoal/75">
            {s.reservation_enabled
              ? "Pick a date and time. When seats are free the booking is confirmed immediately; if your party is larger than the free seating, our team reviews it and confirms by phone."
              : "Online reservations are being configured. Call the restaurant and the team will hold a table for you."}
          </p>

          <div className="mt-8 space-y-4">
            <div className="border-2 border-ink bg-white/60 p-4">
              <p className="flex items-center gap-2 font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">
                <CalendarCheck className="h-4 w-4 text-ember" aria-hidden /> Booking rules
              </p>
              <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-charcoal/75">
                <li>· Bookings open up to {s.reservation_advance_days} days ahead.</li>
                <li>· Online bookings are for up to {s.reservation_max_guests} guests; call us for larger parties.</li>
                <li>· Slots run every {s.reservation_slot_minutes} minutes and hold the table for about {s.reservation_duration_minutes} minutes.</li>
                <li>· Requests arrive only when the party is bigger than the remaining seats — we never overbook.</li>
              </ul>
            </div>

            <div className="border-2 border-ink bg-white/60 p-4">
              <p className="flex items-center gap-2 font-display text-[12px] font-extrabold uppercase tracking-[0.12em]">
                <Clock className="h-4 w-4 text-ember" aria-hidden /> {state.label}
              </p>
              {state.known ? (
                <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[12px] text-charcoal/75">
                  {hours.map((h) => (
                    <li key={h.id} className="flex justify-between border-b border-ink/10 py-1">
                      <span>{DAY_NAMES[h.day_of_week].slice(0, 3)}</span>
                      <span className="tabular-nums text-ash">
                        {h.is_closed || !h.open_time || !h.close_time
                          ? "Closed"
                          : `${formatTime12h(h.open_time)}–${formatTime12h(h.close_time)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 flex items-start gap-2 text-[12px] leading-relaxed text-ash">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  Opening hours have not been confirmed by the restaurant yet, so online slots are closed. Please call to book.
                </p>
              )}
            </div>

            {gallery[0] ? (
              <div className="relative hidden aspect-[16/9] w-full overflow-hidden border-2 border-ink lg:block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={gallery[0].url} alt={gallery[0].caption_en || "The dining room"} className="h-full w-full object-cover" />
              </div>
            ) : null}
          </div>
        </div>

        <div className="lg:pt-16">
          <ReservationForm initialDate={todayInTz(s.timezone)} />
        </div>
      </div>
    </section>
  );
}
