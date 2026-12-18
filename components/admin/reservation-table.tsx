"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, X, UserCheck, LogOut, Loader2 } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { RESERVATION_STATUS_META, type ReservationStatus } from "@/lib/shared/status";
import { formatDateLong, formatTime12h } from "@/lib/utils";
import { Input } from "@/components/ui/field";

export type AdminReservation = {
  id: string;
  reference: string;
  customer_name: string;
  phone: string;
  email: string;
  reserved_date: string;
  reserved_time: string;
  guests: number;
  special_requests: string;
  status: ReservationStatus;
  staff_note: string;
  table_label: string | null;
};

const ACTIONS: Array<{ key: string; label: string; icon: React.ReactNode; from: ReservationStatus[] }> = [
  { key: "confirmed", label: "Confirm", icon: <Check className="h-3.5 w-3.5" />, from: ["pending"] },
  { key: "rejected", label: "Reject", icon: <X className="h-3.5 w-3.5" />, from: ["pending"] },
  { key: "seated", label: "Seated", icon: <UserCheck className="h-3.5 w-3.5" />, from: ["confirmed"] },
  { key: "completed", label: "Complete", icon: <Check className="h-3.5 w-3.5" />, from: ["seated", "confirmed"] },
  { key: "no_show", label: "No show", icon: <LogOut className="h-3.5 w-3.5" />, from: ["confirmed", "seated"] },
  { key: "cancelled", label: "Cancel", icon: <X className="h-3.5 w-3.5" />, from: ["pending", "confirmed"] },
];

export function ReservationTable({ rows, canManage }: { rows: AdminReservation[]; canManage: boolean }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [pending, setPending] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");

  const act = async (id: string, status: string) => {
    setPending(`${id}:${status}`);
    try {
      await api(`/api/admin/reservations/${id}`, { method: "POST", body: { status, note } });
      success(`Reservation marked ${status.replace("_", " ")}`);
      setNote("");
      router.refresh();
    } catch (err) {
      toastError("Could not update", err instanceof ApiClientError ? err.message : "Try again.");
    } finally {
      setPending(null);
    }
  };

  return (
    <div>
      {canManage ? (
        <div className="mb-3">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional staff note sent with the decision (e.g. reason for rejection, table assignment)" className="h-9 text-[12px]" />
        </div>
      ) : null}

      <div className="overflow-x-auto border-2 border-ink bg-white">
        <table className="w-full min-w-[860px] text-left text-[12px]">
          <thead className="bg-ink text-ivory">
            <tr className="text-[9px] uppercase tracking-[0.12em]">
              <th className="px-3 py-2 font-semibold">Reference</th>
              <th className="px-2 py-2 font-semibold">Guest</th>
              <th className="px-2 py-2 font-semibold">When</th>
              <th className="px-2 py-2 font-semibold">Party</th>
              <th className="px-2 py-2 font-semibold">Table</th>
              <th className="px-2 py-2 font-semibold">Status</th>
              <th className="px-3 py-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-ink/8 align-top last:border-0 hover:bg-ivory/60">
                <td className="px-3 py-2 font-semibold">{r.reference}</td>
                <td className="px-2 py-2">
                  <p>{r.customer_name}</p>
                  <a href={`tel:${r.phone}`} className="text-[10px] text-ash underline-offset-2 hover:underline">
                    {r.phone}
                  </a>
                  {r.special_requests ? <p className="mt-0.5 max-w-[220px] text-[10px] italic text-charcoal/60">â€œ{r.special_requests}â€</p> : null}
                </td>
                <td className="px-2 py-2 text-[11px]">
                  {formatDateLong(r.reserved_date)}
                  <p className="text-ash">{formatTime12h(r.reserved_time)}</p>
                </td>
                <td className="px-2 py-2 tabular-nums">{r.guests}</td>
                <td className="px-2 py-2 text-[11px]">{r.table_label ?? <span className="text-ash">unassigned</span>}</td>
                <td className="px-2 py-2">
                  <Badge tone={RESERVATION_STATUS_META[r.status]?.tone as never}>{RESERVATION_STATUS_META[r.status]?.label}</Badge>
                  {r.staff_note ? <p className="mt-0.5 max-w-[180px] text-[10px] text-ash">{r.staff_note}</p> : null}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {ACTIONS.filter((a) => a.from.includes(r.status)).map((action) => (
                      <button
                        key={action.key}
                        type="button"
                        onClick={() => act(r.id, action.key)}
                        disabled={!canManage || pending !== null}
                        className={`inline-flex items-center gap-1 border px-1.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.06em] disabled:opacity-40 ${
                          ["rejected", "cancelled", "no_show"].includes(action.key)
                            ? "border-red-700 text-red-700"
                            : action.key === "confirmed"
                              ? "border-emerald-700 bg-emerald-700 text-white"
                              : "border-ink/30 text-charcoal"
                        }`}
                      >
                        {pending === `${r.id}:${action.key}` ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : action.icon}
                        {action.label}
                      </button>
                    ))}
                    {!ACTIONS.some((a) => a.from.includes(r.status)) ? <span className="text-[10px] text-ash">final</span> : null}
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-[12px] text-ash">
                  No reservations for this filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
