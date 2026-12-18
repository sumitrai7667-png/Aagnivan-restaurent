"use client";

import * as React from "react";
import { Loader2, Plus, Trash2, Star, MapPin } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { AddressRow } from "@/lib/account";

export function AddressBook({ initial }: { initial: AddressRow[] }) {
  const [addresses, setAddresses] = React.useState(initial);
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const { success, error: toastError } = useToast();

  const refresh = async () => {
    const data = await api<{ addresses: AddressRow[] }>("/api/account/addresses");
    setAddresses(data.addresses);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api("/api/account/addresses", {
        method: "POST",
        body: {
          label: String(form.get("label") ?? "Home"),
          recipientName: String(form.get("recipientName") ?? ""),
          phone: String(form.get("phone") ?? "").replace(/\D/g, "").slice(0, 10),
          line1: String(form.get("line1") ?? ""),
          line2: String(form.get("line2") ?? ""),
          city: String(form.get("city") ?? ""),
          pincode: String(form.get("pincode") ?? "").replace(/\D/g, "").slice(0, 6),
          isDefault: addresses.length === 0,
        },
      });
      await refresh();
      setOpen(false);
      success("Address saved", "It will be available at checkout.");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not save the address.");
    } finally {
      setPending(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this address?")) return;
    try {
      await api(`/api/account/addresses?id=${id}`, { method: "DELETE" });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      success("Address removed");
    } catch (err) {
      toastError("Could not delete", err instanceof ApiClientError ? err.message : "Try again.");
    }
  };

  const makeDefault = async (id: string) => {
    try {
      await api("/api/account/addresses", { method: "PATCH", body: { id, isDefault: true } });
      await refresh();
      success("Default address updated");
    } catch (err) {
      toastError("Could not update", err instanceof ApiClientError ? err.message : "Try again.");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <p className="eyebrow">Saved places</p>
          <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold uppercase tracking-tight">Addresses</h1>
        </div>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)} disabled={addresses.length >= 10}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> Add address
        </Button>
      </div>

      {addresses.length ? (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="border-2 border-ink bg-white/60 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-2 font-display text-[13px] font-extrabold uppercase tracking-tight">
                    <MapPin className="h-3.5 w-3.5 text-ember" aria-hidden /> {a.label}
                    {a.is_default ? <span className="chip">Default</span> : null}
                  </p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-charcoal/75">
                    {a.recipient_name} · {a.phone}
                    <br />
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}
                    <br />
                    {a.city} {a.pincode}
                  </p>
                </div>
                <button onClick={() => remove(a.id)} aria-label={`Delete ${a.label} address`} className="text-ash hover:text-red-700">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {!a.is_default ? (
                <button onClick={() => makeDefault(a.id)} className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ember">
                  <Star className="h-3 w-3" aria-hidden /> Make default
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 border-2 border-ink/15 bg-white/50 p-8 text-center">
          <MapPin className="mx-auto h-6 w-6 text-ash" aria-hidden />
          <p className="mt-2 text-[13px] font-semibold">No saved addresses</p>
          <p className="mt-1 text-[12px] text-ash">Save one to speed up delivery checkout.</p>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add an address">
        <form onSubmit={save} className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="a-label">Label</Label>
              <Select id="a-label" name="label" defaultValue="Home">
                <option>Home</option>
                <option>Work</option>
                <option>Other</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="a-name" required>Recipient</Label>
              <Input id="a-name" name="recipientName" required invalid={Boolean(fields.recipientName)} />
              <FieldError>{fields.recipientName}</FieldError>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="a-phone" required>Mobile number</Label>
              <Input id="a-phone" name="phone" inputMode="numeric" required invalid={Boolean(fields.phone)} placeholder="10-digit number" />
              <FieldError>{fields.phone}</FieldError>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="a-line1" required>Address</Label>
              <Input id="a-line1" name="line1" required invalid={Boolean(fields.line1)} />
              <FieldError>{fields.line1}</FieldError>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="a-line2">Area / landmark</Label>
              <Input id="a-line2" name="line2" />
            </div>
            <div>
              <Label htmlFor="a-city" required>City</Label>
              <Input id="a-city" name="city" defaultValue="Giridih" required invalid={Boolean(fields.city)} />
              <FieldError>{fields.city}</FieldError>
            </div>
            <div>
              <Label htmlFor="a-pin" required>PIN code</Label>
              <Input id="a-pin" name="pincode" inputMode="numeric" required invalid={Boolean(fields.pincode)} />
              <FieldError>{fields.pincode}</FieldError>
            </div>
          </div>
          {error ? <p className="text-[12px] font-medium text-red-700">{error}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Save address
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
