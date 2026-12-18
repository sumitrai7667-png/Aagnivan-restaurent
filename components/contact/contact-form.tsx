"use client";

import * as React from "react";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/field";

export function ContactForm() {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [sent, setSent] = React.useState(false);
  const [reference, setReference] = React.useState("");

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? "").replace(/\D/g, "").slice(0, 10),
      email: String(form.get("email") ?? ""),
      subject: String(form.get("subject") ?? ""),
      message: String(form.get("message") ?? ""),
    };
    setPending(true);
    try {
      const result = await api<{ reference: string }>("/api/contact", { method: "POST", body: payload });
      setSent(true);
      setReference(result.reference);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not send your message. Please call or WhatsApp instead.");
    } finally {
      setPending(false);
    }
  };

  if (sent) {
    return (
      <div className="border-2 border-ink bg-white/70 p-6 shadow-brutal">
        <CheckCircle2 className="h-7 w-7 text-emerald-700" aria-hidden />
        <h2 className="mt-3 font-display text-xl font-extrabold uppercase tracking-tight">Message sent</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-charcoal/75">
          The restaurant has your message. Your reference is <strong>{reference}</strong>. For anything urgent — an order in
          progress or a booking today — please call or WhatsApp, as the inbox is checked periodically.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="border-2 border-ink bg-white/70 p-5 shadow-brutal sm:p-6" noValidate>
      <h2 className="font-display text-[15px] font-extrabold uppercase tracking-tight">Send a message</h2>
      <p className="mt-1 text-[12px] text-ash">For orders, complaints, large bookings or partnership enquiries.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="c-name" required>Name</Label>
          <Input id="c-name" name="name" autoComplete="name" required invalid={Boolean(fields.name)} />
          <FieldError>{fields.name}</FieldError>
        </div>
        <div>
          <Label htmlFor="c-phone" required>Mobile number</Label>
          <Input id="c-phone" name="phone" inputMode="numeric" autoComplete="tel" required invalid={Boolean(fields.phone)} placeholder="10-digit number" />
          <FieldError>{fields.phone}</FieldError>
        </div>
        <div>
          <Label htmlFor="c-email">E-mail <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
          <Input id="c-email" name="email" type="email" autoComplete="email" invalid={Boolean(fields.email)} />
          <FieldError>{fields.email}</FieldError>
        </div>
        <div>
          <Label htmlFor="c-subject">Subject <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
          <Input id="c-subject" name="subject" maxLength={120} placeholder="Large booking, feedback…" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="c-message" required>Message</Label>
          <Textarea id="c-message" name="message" required maxLength={1500} invalid={Boolean(fields.message)} placeholder="Tell us what you need…" />
          <FieldError>{fields.message}</FieldError>
        </div>
      </div>

      {error ? (
        <p className="mt-4 flex items-start gap-1.5 border-2 border-red-700 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" className="mt-4 w-full sm:w-auto" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Send message
      </Button>
      <p className="mt-2 text-[10.5px] leading-relaxed text-ash">
        We use your details only to reply to this message. See the privacy policy.
      </p>
    </form>
  );
}
