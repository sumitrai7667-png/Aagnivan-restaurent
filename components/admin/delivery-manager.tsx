"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input, Label, Switch } from "@/components/ui/field";
import { DemoTag } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { inr, toRupees } from "@/lib/utils";

type Zone = {
  id: string;
  name: string;
  pincode_prefix: string;
  charge_paise: number;
  min_order_paise: number;
  eta_minutes: number;
  is_active: number;
  is_demo: number;
};

export function DeliveryManager({ initial, enabled, minOrderPaise }: { initial: Zone[]; enabled: boolean; minOrderPaise: number }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [zones, setZones] = React.useState(initial);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const reload = async () => {
    const data = await api<{ zones: Zone[] }>("/api/admin/delivery");
    setZones(data.zones);
    router.refresh();
  };

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api("/api/admin/delivery", {
        method: "POST",
        body: {
          name: String(form.get("name") ?? ""),
          pincodePrefix: String(form.get("pincodePrefix") ?? ""),
          chargeRupees: Number(form.get("chargeRupees") ?? 0),
          minOrderRupees: Number(form.get("minOrderRupees") ?? 0),
          etaMinutes: Number(form.get("etaMinutes") ?? 40),
        },
      });
      await reload();
      success("Delivery area added");
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not add the area.");
    } finally {
      setPending(false);
    }
  };

  const toggle = async (zone: Zone) => {
    try {
      await api("/api/admin/delivery", { method: "PATCH", body: { id: zone.id, isActive: zone.is_active !== 1 } });
      await reload();
    } catch (err) {
      toastError("Could not update", err instanceof ApiClientError ? err.message : "");
    }
  };

  const remove = async (zone: Zone) => {
    if (!window.confirm(`Delete delivery area “${zone.name}”?`)) return;
    try {
      const result = await api<{ deactivated?: boolean; reason?: string }>(`/api/admin/delivery?id=${zone.id}`, { method: "DELETE" });
      await reload();
      success(result.deactivated ? "Area deactivated" : "Area deleted", result.reason);
    } catch (err) {
      toastError("Could not delete", err instanceof ApiClientError ? err.message : "");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Logistics</p>
        <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Delivery areas</h1>
        <p className="mt-1 text-[11.5px] text-ash">
          {zones.filter((z) => z.is_active === 1).length} active area(s) · global minimum order {inr(minOrderPaise)}
        </p>
      </div>

      {!enabled ? (
        <p className="border-2 border-amber-600 bg-amber-50 px-4 py-2.5 text-[12px] leading-relaxed text-amber-900">
          Home delivery is switched off in Settings → Service. Even with zones configured, checkout will not offer delivery.
        </p>
      ) : null}

      <div className="overflow-x-auto border-2 border-ink bg-white">
        <table className="w-full min-w-[680px] text-left text-[12px]">
          <thead className="bg-ink text-ivory">
            <tr className="text-[9px] uppercase tracking-[0.12em]">
              <th className="px-3 py-2 font-semibold">Area</th>
              <th className="px-2 py-2 font-semibold">PIN prefix</th>
              <th className="px-2 py-2 text-right font-semibold">Charge</th>
              <th className="px-2 py-2 text-right font-semibold">Min order</th>
              <th className="px-2 py-2 text-right font-semibold">ETA</th>
              <th className="px-2 py-2 font-semibold">Active</th>
              <th className="px-3 py-2 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {zones.map((zone) => (
              <tr key={zone.id} className="border-b border-ink/8 last:border-0">
                <td className="px-3 py-2">
                  <p className="flex items-center gap-1.5 font-medium">
                    {zone.name}
                    {zone.is_demo === 1 ? <DemoTag /> : null}
                  </p>
                </td>
                <td className="px-2 py-2 font-mono text-[11px]">{zone.pincode_prefix || "any"}</td>
                <td className="px-2 py-2 text-right tabular-nums">{inr(zone.charge_paise)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{inr(zone.min_order_paise)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{zone.eta_minutes} min</td>
                <td className="px-2 py-2">
                  <Switch checked={zone.is_active === 1} onChange={() => toggle(zone)} label={`Activate ${zone.name}`} />
                </td>
                <td className="px-3 py-2 text-right">
                  <button onClick={() => remove(zone)} className="border border-ink/25 p-1.5 text-red-700" aria-label={`Delete ${zone.name}`}>
                    <Trash2 className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
            {!zones.length ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-[12px] text-ash">
                  No delivery areas yet. Add the real areas the restaurant delivers to.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <form onSubmit={create} className="grid gap-2 border-2 border-ink bg-white p-4 sm:grid-cols-[1.4fr_0.8fr_0.6fr_0.7fr_0.6fr_auto]">
        <div>
          <Label htmlFor="z-name" required>Area name</Label>
          <Input id="z-name" name="name" required placeholder="Barganda / Station Road" />
        </div>
        <div>
          <Label htmlFor="z-pin">PIN prefix</Label>
          <Input id="z-pin" name="pincodePrefix" placeholder="815301" maxLength={6} />
        </div>
        <div>
          <Label htmlFor="z-charge">Charge ₹</Label>
          <Input id="z-charge" name="chargeRupees" type="number" min={0} defaultValue={toRupees(0)} />
        </div>
        <div>
          <Label htmlFor="z-min">Min ₹</Label>
          <Input id="z-min" name="minOrderRupees" type="number" min={0} defaultValue={toRupees(minOrderPaise)} />
        </div>
        <div>
          <Label htmlFor="z-eta">ETA min</Label>
          <Input id="z-eta" name="etaMinutes" type="number" min={5} defaultValue={40} />
        </div>
        <div className="flex items-end">
          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Plus className="h-3.5 w-3.5" aria-hidden />} Add
          </Button>
        </div>
      </form>
      {error ? <p className="text-[12px] font-medium text-red-700">{error}</p> : null}
      <p className="text-[11px] leading-relaxed text-ash">
        A zone matches when the customer&apos;s PIN code starts with the prefix. A zone with a blank prefix acts as a fallback for any
        PIN code — use it only if the restaurant really delivers everywhere.
      </p>
    </div>
  );
}
