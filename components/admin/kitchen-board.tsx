"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Printer, Volume2, VolumeX } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { useToast } from "@/components/ui/toast";
import { STATUS_META, type OrderStatus } from "@/lib/shared/status";
import { inr } from "@/lib/utils";

export type KitchenTicket = {
  id: string;
  order_number: string;
  status: OrderStatus;
  fulfilment: string;
  placed_at: string;
  customer_name: string;
  customer_notes: string;
  table_label: string | null;
  total_paise: number;
  items: Array<{ name: string; quantity: number; notes: string; modifiers: string[] }>;
};

const NEXT: Record<string, OrderStatus> = {
  pending: "confirmed",
  confirmed: "preparing",
  accepted: "preparing",
  preparing: "ready",
  ready: "completed",
};

/**
 * Live kitchen board. Polls the read-only endpoint every 15s, plays a chime when
 * a new ticket appears (mutable with a user-controlled toggle), and lets the
 * kitchen advance tickets. Status rules are re-checked on the server.
 */
export function KitchenBoard({ initialTickets, soundEnabledDefault }: { initialTickets: KitchenTicket[]; soundEnabledDefault: boolean }) {
  const [tickets, setTickets] = React.useState(initialTickets);
  const [sound, setSound] = React.useState(soundEnabledDefault);
  const [pending, setPending] = React.useState<string | null>(null);
  const known = React.useRef(new Set(initialTickets.map((t) => t.id)));
  const { error: toastError } = useToast();
  const router = useRouter();

  const chime = React.useCallback(() => {
    if (!sound) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 240);
    } catch {
      /* audio unavailable */
    }
  }, [sound]);

  React.useEffect(() => {
    let active = true;
    const tick = async () => {
      try {
        const data = await api<{ tickets: KitchenTicket[] }>("/api/admin/kitchen");
        if (!active) return;
        const fresh = data.tickets.filter((t) => !known.current.has(t.id));
        if (fresh.length) {
          chime();
          fresh.forEach((t) => known.current.add(t.id));
        }
        setTickets(data.tickets);
      } catch {
        /* ignore transient polling errors */
      }
    };
    const interval = setInterval(tick, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [chime]);

  const advance = async (ticket: KitchenTicket) => {
    const next = NEXT[ticket.status];
    if (!next) return;
    setPending(ticket.id);
    try {
      await api(`/api/admin/orders/${ticket.id}/status`, { method: "POST", body: { status: next, note: "Updated from the kitchen board" } });
      setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, status: next } : t)));
      router.refresh();
    } catch (err) {
      toastError("Could not update", err instanceof ApiClientError ? err.message : "Try again.");
    } finally {
      setPending(null);
    }
  };

  const columns: Array<{ status: OrderStatus; label: string; tone: string }> = [
    { status: "pending", label: "New", tone: "border-amber-500" },
    { status: "confirmed", label: "Accepted", tone: "border-sky-600" },
    { status: "preparing", label: "On the grill", tone: "border-ember" },
    { status: "ready", label: "Ready", tone: "border-emerald-700" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Kitchen Â· auto-refresh 15s</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Kitchen board</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSound((s) => !s)}
            aria-pressed={sound}
            className={`inline-flex items-center gap-1.5 border-2 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
              sound ? "border-ink bg-ink text-ivory" : "border-ink/30 bg-white text-charcoal"
            }`}
          >
            {sound ? <Volume2 className="h-3.5 w-3.5" aria-hidden /> : <VolumeX className="h-3.5 w-3.5" aria-hidden />}
            {sound ? "Sound on" : "Sound off"}
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 border-2 border-ink/30 bg-white px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em]">
            <Printer className="h-3.5 w-3.5" aria-hidden /> Print
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-4">
        {columns.map((col) => {
          const list = tickets.filter((t) => t.status === col.status);
          return (
            <section key={col.status} className={`border-t-4 ${col.tone} border-x border-b border-ink/15 bg-white`}>
              <header className="flex items-center justify-between border-b border-ink/10 px-3 py-2">
                <h2 className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em]">{col.label}</h2>
                <span className="text-[10px] font-bold text-ash">{list.length}</span>
              </header>
              <div className="space-y-2 p-2">
                {list.map((ticket) => (
                  <article key={ticket.id} className="border border-ink/20 bg-ivory/60 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-[12px] font-extrabold">{ticket.order_number}</p>
                        <p className="text-[9.5px] uppercase tracking-[0.1em] text-ash">
                          {ticket.fulfilment === "dinein" ? `Table ${ticket.table_label ?? "â€”"}` : ticket.fulfilment} Â· {ticket.placed_at.slice(11, 16)}
                        </p>
                      </div>
                      <p className="text-[10px] font-semibold tabular-nums">{inr(ticket.total_paise)}</p>
                    </div>
                    <ul className="mt-1.5 space-y-0.5 text-[11.5px]">
                      {ticket.items.map((item, i) => (
                        <li key={i}>
                          <span className="font-bold">{item.quantity}Ã—</span> {item.name}
                          {item.modifiers.length ? <span className="text-ash"> Â· {item.modifiers.join(", ")}</span> : null}
                          {item.notes ? <span className="block pl-4 text-[10px] italic text-ember">{item.notes}</span> : null}
                        </li>
                      ))}
                    </ul>
                    {ticket.customer_notes ? <p className="mt-1.5 border-t border-ink/10 pt-1 text-[10px] italic text-charcoal/70">â€œ{ticket.customer_notes}â€</p> : null}
                    {NEXT[ticket.status] ? (
                      <button
                        type="button"
                        onClick={() => advance(ticket)}
                        disabled={pending === ticket.id}
                        className="mt-2 w-full border-2 border-ink bg-ink py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-ivory disabled:opacity-50"
                      >
                        {pending === ticket.id ? <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" aria-hidden /> : `Mark ${STATUS_META[NEXT[ticket.status]].label}`}
                      </button>
                    ) : null}
                  </article>
                ))}
                {!list.length ? <p className="px-1 py-6 text-center text-[10.5px] text-ash">Nothing here.</p> : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
