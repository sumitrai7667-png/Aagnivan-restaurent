"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarCheck, Loader2, AlertCircle, Clock, Users, CheckCircle2 } from "lucide-react";
import { api, ApiClientError, useSite } from "@/components/providers/site-provider";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/field";
import { cn, formatDateLong, formatTime12h } from "@/lib/utils";

type Slot = { time: string; remainingSeats: number; available: boolean };
type Availability = {
  date: string;
  enabled: boolean;
  configured: boolean;
  reason: string | null;
  slots: Slot[];
  seats: number;
  maxGuests: number;
  minDate: string;
  maxDate: string;
};

export function ReservationForm({ initialDate }: { initialDate: string }) {
  const { config, user } = useSite();
  const [date, setDate] = React.useState(initialDate);
  const [time, setTime] = React.useState("");
  const [guests, setGuests] = React.useState(2);
  const [name, setName] = React.useState(user?.full_name ?? "");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [requests, setRequests] = React.useState("");
  const [availability, setAvailability] = React.useState<Availability | null>(null);
  const [loadingSlots, setLoadingSlots] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [result, setResult] = React.useState<{ reference: string; status: string; date: string; time: string; guests: number; autoConfirmed: boolean } | null>(null);

  React.useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setTime("");
    api<Availability>(`/api/reservations/availability?date=${date}`)
      .then((data) => {
        if (active) setAvailability(data);
      })
      .catch(() => {
        if (active) setAvailability(null);
      })
      .finally(() => active && setLoadingSlots(false));
    return () => {
      active = false;
    };
  }, [date]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setFields({});
    if (!time) {
      setFields({ time: "Choose an available time slot" });
      setError("Please choose a time slot.");
      return;
    }
    setPending(true);
    try {
      const response = await api<{
        reservation: { reference: string; status: string; date: string; time: string; guests: number };
        autoConfirmed: boolean;
      }>("/api/reservations", {
        method: "POST",
        body: { customerName: name, phone, email, date, time, guests, specialRequests: requests },
      });
      setResult({ ...response.reservation, autoConfirmed: response.autoConfirmed });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not create the reservation. Please try again.");
      setPending(false);
    }
  };

  if (result) {
    return (
      <div className="border-2 border-ink bg-white/70 p-6 shadow-brutal">
        <div className="flex items-start gap-3">
          <CheckCircle2 className={cn("mt-0.5 h-6 w-6 shrink-0", result.autoConfirmed ? "text-emerald-700" : "text-amber-600")} aria-hidden />
          <div>
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
              {result.autoConfirmed ? "Table confirmed" : "Request received"}
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-charcoal/75">
              {result.autoConfirmed
                ? "Your table is held. Show this reference at the entrance."
                : "The restaurant will review your request and confirm shortly. We will contact you on the number you gave."}
            </p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-px border border-ink/15 bg-ink/15">
          <Cell label="Reference" value={result.reference} />
          <Cell label="Guests" value={String(result.guests)} />
          <Cell label="Date" value={formatDateLong(result.date)} />
          <Cell label="Time" value={formatTime12h(result.time)} />
        </dl>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/menu" className="btn btn-primary">Look at the menu</Link>
          {config.phone ? (
            <a href={`tel:${config.phone.replace(/\s/g, "")}`} className="btn btn-outline">
              Call the restaurant
            </a>
          ) : null}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-ash">
          Need to change something? Call the restaurant and quote reference {result.reference}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="border-2 border-ink bg-white/70 p-5 shadow-brutal sm:p-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="date" required>Date</Label>
          <Input
            id="date"
            type="date"
            value={date}
            min={availability?.minDate ?? initialDate}
            max={availability?.maxDate}
            onChange={(e) => setDate(e.target.value)}
            invalid={Boolean(fields.date)}
            required
          />
          <FieldError>{fields.date}</FieldError>
        </div>
        <div>
          <Label htmlFor="guests" required>Guests</Label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              className="h-11 w-11 border-2 border-ink text-lg font-bold disabled:opacity-40"
              disabled={guests <= 1}
              aria-label="Reduce guests"
            >
              −
            </button>
            <Input
              id="guests"
              type="number"
              min={1}
              max={availability?.maxGuests ?? config.reservationMaxGuests}
              value={guests}
              onChange={(e) => setGuests(Math.max(1, Math.min(Number(e.target.value) || 1, 60)))}
              className="text-center"
              invalid={Boolean(fields.guests)}
            />
            <button
              type="button"
              onClick={() => setGuests((g) => Math.min(60, g + 1))}
              className="h-11 w-11 border-2 border-ink text-lg font-bold disabled:opacity-40"
              disabled={guests >= (availability?.maxGuests ?? config.reservationMaxGuests)}
              aria-label="Add guests"
            >
              +
            </button>
          </div>
          <FieldError>{fields.guests}</FieldError>
        </div>
      </div>

      <div className="mt-4">
        <Label htmlFor="time" required>Time</Label>
        {loadingSlots ? (
          <div className="skeleton h-11 w-full" aria-label="Loading available times" />
        ) : availability && !availability.enabled ? (
          <p className="border-2 border-amber-600 bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-900">
            Online reservations are not open at the moment. {config.phone ? `Call ${config.phone} and we will hold a table.` : "Please call the restaurant."}
          </p>
        ) : availability && !availability.configured ? (
          <p className="border-2 border-ink/20 bg-white px-3 py-2 text-[12px] leading-relaxed text-charcoal/70">
            {availability.reason ?? "This date is not open for bookings."}
          </p>
        ) : availability && availability.slots.length === 0 ? (
          <p className="border-2 border-ink/20 bg-white px-3 py-2 text-[12px] leading-relaxed text-charcoal/70">
            No slots remain for this date. Try another day or call the restaurant.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Available times">
              {availability?.slots.map((slot) => {
                const active = time === slot.time;
                const soldOut = slot.remainingSeats < guests;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={!slot.available}
                    onClick={() => setTime(slot.time)}
                    className={cn(
                      "border-2 px-1 py-2 text-center transition",
                      active ? "border-ink bg-ink text-ivory" : "border-ink/20 bg-white hover:border-ink",
                      !slot.available && "cursor-not-allowed border-ink/10 bg-ink/5 text-ash"
                    )}
                  >
                    <span className="block text-[12px] font-bold tabular-nums">{formatTime12h(slot.time)}</span>
                    <span className={cn("block text-[9px] uppercase tracking-[0.1em]", active ? "text-ivory/70" : "text-ash")}>
                      {slot.available ? (soldOut ? "on request" : `${slot.remainingSeats} seats`) : "full"}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="hint">
              Times come from the restaurant&apos;s opening hours. A slot with fewer seats than your party is accepted as a request
              for staff approval.
            </p>
          </>
        )}
        <FieldError>{fields.time}</FieldError>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="res-name" required>Name</Label>
          <Input id="res-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" invalid={Boolean(fields.customerName)} required />
          <FieldError>{fields.customerName}</FieldError>
        </div>
        <div>
          <Label htmlFor="res-phone" required>Mobile number</Label>
          <Input
            id="res-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            inputMode="numeric"
            autoComplete="tel"
            invalid={Boolean(fields.phone)}
            required
          />
          <FieldError>{fields.phone}</FieldError>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="res-email">E-mail <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
          <Input id="res-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" invalid={Boolean(fields.email)} />
          <FieldError>{fields.email}</FieldError>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="res-requests">Special requests <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
          <Textarea
            id="res-requests"
            value={requests}
            onChange={(e) => setRequests(e.target.value.slice(0, 500))}
            placeholder="Birthday, high chair, corner table, wheelchair access, allergies…"
            className="min-h-[76px]"
          />
        </div>
      </div>

      {error ? (
        <p className="mt-4 flex items-start gap-1.5 border-2 border-red-700 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" className="mt-5 w-full" disabled={pending || !availability?.enabled}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CalendarCheck className="h-4 w-4" aria-hidden />}
        Request table
      </Button>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[10.5px] text-ash">
        <Clock className="h-3 w-3" aria-hidden /> Tables are held for a short grace period after your slot.
        <Users className="h-3 w-3" aria-hidden /> Larger parties: call us directly.
      </p>
    </form>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-ivory px-3 py-2.5">
      <dt className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">{label}</dt>
      <dd className="mt-0.5 text-[13px] font-semibold text-ink">{value}</dd>
    </div>
  );
}
