"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Search, AlertCircle } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/field";
import { formatDateLong, formatTime12h } from "@/lib/utils";

type LookupResult =
  | { kind: "order"; trackingToken: string; orderNumber: string }
  | {
      kind: "reservation";
      reservation: {
        reference: string;
        name: string;
        date: string;
        time: string;
        guests: number;
        status: string;
        note: string;
        tables: string[];
      };
    };

const STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for staff approval",
  confirmed: "Confirmed",
  rejected: "Not available",
  cancelled: "Cancelled",
  seated: "Seated",
  completed: "Completed",
  no_show: "No show",
};

export function TrackForm() {
  const router = useRouter();
  const [reference, setReference] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [reservation, setReservation] = React.useState<Extract<LookupResult, { kind: "reservation" }>["reservation"] | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setFields({});
    setReservation(null);
    setPending(true);
    try {
      const result = await api<LookupResult>("/api/track/lookup", { method: "POST", body: { reference, phone } });
      if (result.kind === "order") {
        router.push(`/order/${result.trackingToken}`);
        return;
      }
      setReservation(result.reservation);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not look that up. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="border-2 border-ink bg-white/70 p-5 shadow-brutal sm:p-6" noValidate>
        <div className="space-y-4">
          <div>
            <Label htmlFor="reference" required>Order number or reservation reference</Label>
            <Input
              id="reference"
              value={reference}
              onChange={(e) => setReference(e.target.value.toUpperCase())}
              placeholder="AGH261212-4821 or AGH-R4821K"
              autoComplete="off"
              invalid={Boolean(fields.reference)}
              required
            />
            <FieldError>{fields.reference}</FieldError>
          </div>
          <div>
            <Label htmlFor="track-phone" required>Mobile number used on the booking</Label>
            <Input
              id="track-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              autoComplete="tel"
              placeholder="10-digit number"
              invalid={Boolean(fields.phone)}
              required
            />
            <FieldError>{fields.phone}</FieldError>
          </div>
        </div>

        {error ? (
          <p className="mt-4 flex items-start gap-1.5 border-2 border-red-700 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-800" role="alert">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
          </p>
        ) : null}

        <Button type="submit" variant="primary" className="mt-5 w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
          Find my booking
        </Button>
      </form>

      {reservation ? (
        <div className="border-2 border-ink bg-white/70 p-5">
          <p className="eyebrow">Reservation {reservation.reference}</p>
          <h2 className="mt-1 font-display text-xl font-extrabold uppercase tracking-tight">
            {STATUS_LABEL[reservation.status] ?? reservation.status}
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-px border border-ink/15 bg-ink/15 text-[12.5px]">
            <div className="bg-ivory px-3 py-2">
              <dt className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">Guest</dt>
              <dd className="font-semibold">{reservation.name}</dd>
            </div>
            <div className="bg-ivory px-3 py-2">
              <dt className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">Party</dt>
              <dd className="font-semibold">{reservation.guests} guests</dd>
            </div>
            <div className="bg-ivory px-3 py-2">
              <dt className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">Date</dt>
              <dd className="font-semibold">{formatDateLong(reservation.date)}</dd>
            </div>
            <div className="bg-ivory px-3 py-2">
              <dt className="text-[9px] font-bold uppercase tracking-[0.14em] text-ash">Time</dt>
              <dd className="font-semibold">{formatTime12h(reservation.time)}</dd>
            </div>
          </dl>
          {reservation.tables.length ? (
            <p className="mt-3 text-[12px] text-charcoal/70">Table(s): {reservation.tables.join(", ")}</p>
          ) : null}
          {reservation.note ? <p className="mt-2 text-[12px] italic text-ash">{reservation.note}</p> : null}
          <p className="mt-4 text-[11.5px] leading-relaxed text-ash">
            To change or cancel, call the restaurant and quote this reference. You can also review it in your{" "}
            <Link href="/account/reservations" className="underline">
              account
            </Link>
            .
          </p>
        </div>
      ) : null}
    </div>
  );
}
