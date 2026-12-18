"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, QrCode, RefreshCw, Trash2, Power } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Switch } from "@/components/ui/field";
import { Badge, DemoTag } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

export type AdminTable = {
  id: string;
  label: string;
  seats: number;
  zone: string;
  is_active: number;
  qr_token: string;
  is_demo: number;
  active_bookings: number;
};

export function TablesManager({ initial, siteUrl, dineinEnabled }: { initial: AdminTable[]; siteUrl: string; dineinEnabled: boolean }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [tables, setTables] = React.useState(initial);
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [qrFor, setQrFor] = React.useState<AdminTable | null>(null);

  const reload = async () => {
    const data = await api<{ tables: AdminTable[] }>("/api/admin/tables");
    setTables(data.tables);
    router.refresh();
  };

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api("/api/admin/tables", {
        method: "POST",
        body: {
          label: String(form.get("label") ?? ""),
          seats: Number(form.get("seats") ?? 4),
          zone: String(form.get("zone") ?? ""),
        },
      });
      await reload();
      setOpen(false);
      success("Table added", "A QR code has been generated for this table.");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not add the table.");
    } finally {
      setPending(false);
    }
  };

  const patch = async (table: AdminTable, body: Record<string, unknown>) => {
    try {
      await api("/api/admin/tables", { method: "PATCH", body: { id: table.id, ...body } });
      await reload();
    } catch (err) {
      toastError("Could not update the table", err instanceof ApiClientError ? err.message : "");
    }
  };

  const remove = async (table: AdminTable) => {
    if (!window.confirm(`Delete table ${table.label}? Its QR code stops working immediately.`)) return;
    try {
      const result = await api<{ deactivated?: boolean; reason?: string }>(`/api/admin/tables?id=${table.id}`, { method: "DELETE" });
      await reload();
      success(result.deactivated ? "Table deactivated" : "Table deleted", result.reason);
    } catch (err) {
      toastError("Could not delete", err instanceof ApiClientError ? err.message : "");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Floor plan</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Tables &amp; QR codes</h1>
          <p className="mt-1 text-[11.5px] text-ash">
            {tables.filter((t) => t.is_active === 1).length} active tables · {tables.reduce((s, t) => s + (t.is_active ? t.seats : 0), 0)} seats
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> Add table
        </Button>
      </div>

      {!dineinEnabled ? (
        <p className="border-2 border-amber-600 bg-amber-50 px-4 py-2.5 text-[12px] leading-relaxed text-amber-900">
          QR table ordering is switched off in Settings → Service. QR codes still resolve, but customers are told to ask staff rather
          than order.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tables.map((table) => (
          <div key={table.id} className="border-2 border-ink bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 font-display text-[15px] font-extrabold uppercase tracking-tight">
                  {table.label}
                  {table.is_demo === 1 ? <DemoTag /> : null}
                </p>
                <p className="text-[10.5px] text-ash">
                  {table.seats} seats{table.zone ? ` · ${table.zone}` : ""}
                </p>
              </div>
              <Badge tone={table.is_active ? "green" : "slate"}>{table.is_active ? "Active" : "Off"}</Badge>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setQrFor(table)}
                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ember"
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden /> Show QR
              </button>
              <div className="flex items-center gap-2">
                <span className="text-[9px] uppercase tracking-[0.1em] text-ash">Table ordering</span>
                <Switch checked={table.is_active === 1} onChange={(v) => patch(table, { isActive: v })} label={`Activate table ${table.label}`} />
              </div>
            </div>

            <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 text-[10px] text-ash">
              <span>{table.active_bookings} live booking(s)</span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (window.confirm("Regenerate this table's QR code? Printed codes for this table stop working.")) patch(table, { regenerateToken: true });
                  }}
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden /> New code
                </button>
                <button onClick={() => remove(table)} className="inline-flex items-center gap-1 hover:text-red-700">
                  <Trash2 className="h-3 w-3" aria-hidden /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {!tables.length ? (
          <div className="col-span-full border-2 border-ink/15 bg-white p-8 text-center">
            <Power className="mx-auto h-6 w-6 text-ash" aria-hidden />
            <p className="mt-2 text-[12.5px] font-semibold">No tables yet</p>
            <p className="mt-1 text-[11.5px] text-ash">Add the restaurant&apos;s real tables and seat counts to enable reservations and QR ordering.</p>
          </div>
        ) : null}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add a table" size="sm">
        <form onSubmit={create} className="space-y-3" noValidate>
          <div>
            <Label htmlFor="t-label" required>Table label</Label>
            <Input id="t-label" name="label" required placeholder="T9 / Window 1 / Family 2" invalid={Boolean(fields.label)} />
            <FieldError>{fields.label}</FieldError>
          </div>
          <div>
            <Label htmlFor="t-seats" required>Seats</Label>
            <Input id="t-seats" name="seats" type="number" min={1} max={40} defaultValue={4} required />
          </div>
          <div>
            <Label htmlFor="t-zone">Zone / area</Label>
            <Input id="t-zone" name="zone" placeholder="Main hall, terrace, family room" />
          </div>
          {error ? <p className="text-[12px] font-medium text-red-700">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Add table
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={qrFor !== null} onClose={() => setQrFor(null)} title={qrFor ? `QR code · Table ${qrFor.label}` : "QR code"} size="sm">
        {qrFor ? (
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/admin/tables/${qrFor.id}/qr`} alt={`QR code for table ${qrFor.label}`} className="mx-auto h-56 w-56 border-2 border-ink bg-white p-2" />
            <p className="mt-3 break-all text-[10.5px] text-ash">
              {siteUrl.replace(/\/$/, "")}/qr/{qrFor.qr_token.slice(0, 10)}…
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-charcoal/70">
              Print and place this on table {qrFor.label}. The token is unique and unguessable, so nobody can order onto another table.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <a href={`/api/admin/tables/${qrFor.id}/qr`} download={`table-${qrFor.label}-qr.svg`} className="btn btn-sm border-2 border-ink bg-ink text-ivory">
                Download SVG
              </a>
              <a href={`/qr/${qrFor.qr_token}`} target="_blank" rel="noreferrer" className="btn btn-sm border-2 border-ink/30 bg-white">
                Open customer view
              </a>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
