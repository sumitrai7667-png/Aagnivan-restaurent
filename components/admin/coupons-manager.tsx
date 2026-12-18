"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Switch } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Badge, DemoTag } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { inr, toRupees } from "@/lib/utils";

type Coupon = {
  id: string;
  code: string;
  description_en: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_paise: number;
  max_discount_paise: number | null;
  starts_at: string | null;
  expires_at: string | null;
  usage_limit: number | null;
  usage_limit_per_phone: number | null;
  used_count: number;
  applies_to: string;
  is_active: number;
  is_demo: number;
};

export function CouponsManager({ initial }: { initial: Coupon[] }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [coupons, setCoupons] = React.useState(initial);
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});

  const reload = async () => {
    const data = await api<{ coupons: Coupon[] }>("/api/admin/coupons");
    setCoupons(data.coupons);
    router.refresh();
  };

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api("/api/admin/coupons", {
        method: "POST",
        body: {
          code: String(form.get("code") ?? ""),
          descriptionEn: String(form.get("descriptionEn") ?? ""),
          discountType: String(form.get("discountType") ?? "percent"),
          discountValue: Number(form.get("discountValue") ?? 0),
          minOrderRupees: Number(form.get("minOrderRupees") ?? 0),
          maxDiscountRupees: form.get("maxDiscountRupees") ? Number(form.get("maxDiscountRupees")) : undefined,
          startsAt: String(form.get("startsAt") ?? ""),
          expiresAt: String(form.get("expiresAt") ?? ""),
          usageLimit: form.get("usageLimit") ? Number(form.get("usageLimit")) : undefined,
          usageLimitPerPhone: form.get("usageLimitPerPhone") ? Number(form.get("usageLimitPerPhone")) : 1,
          appliesTo: String(form.get("appliesTo") ?? "all"),
          isActive: form.get("isActive") === "on",
        },
      });
      await reload();
      setOpen(false);
      success("Coupon created");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not create the coupon.");
    } finally {
      setPending(false);
    }
  };

  const toggle = async (coupon: Coupon) => {
    try {
      await api("/api/admin/coupons", { method: "PATCH", body: { id: coupon.id, isActive: coupon.is_active !== 1 } });
      await reload();
    } catch (err) {
      toastError("Could not update", err instanceof ApiClientError ? err.message : "");
    }
  };

  const remove = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    try {
      const result = await api<{ deactivated?: boolean; reason?: string }>(`/api/admin/coupons?id=${coupon.id}`, { method: "DELETE" });
      await reload();
      success(result.deactivated ? "Coupon disabled" : "Coupon deleted", result.reason);
    } catch (err) {
      toastError("Could not delete", err instanceof ApiClientError ? err.message : "");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Offers</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Coupons</h1>
          <p className="mt-1 text-[11.5px] text-ash">{coupons.filter((c) => c.is_active === 1).length} active of {coupons.length}</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> New coupon
        </Button>
      </div>

      <div className="overflow-x-auto border-2 border-ink bg-white">
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className="bg-ink text-ivory">
            <tr className="text-[9px] uppercase tracking-[0.12em]">
              <th className="px-3 py-2 font-semibold">Code</th>
              <th className="px-2 py-2 font-semibold">Discount</th>
              <th className="px-2 py-2 font-semibold">Conditions</th>
              <th className="px-2 py-2 font-semibold">Used</th>
              <th className="px-2 py-2 font-semibold">Active</th>
              <th className="px-3 py-2 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="border-b border-ink/8 last:border-0">
                <td className="px-3 py-2">
                  <p className="flex items-center gap-1.5 font-mono text-[12px] font-bold">
                    {c.code}
                    {c.is_demo === 1 ? <DemoTag /> : null}
                  </p>
                  <p className="text-[10px] text-ash">{c.description_en || "—"}</p>
                </td>
                <td className="px-2 py-2">
                  {c.discount_type === "percent" ? `${c.discount_value}%` : inr(c.discount_value)}
                  {c.max_discount_paise ? <span className="block text-[10px] text-ash">max {inr(c.max_discount_paise)}</span> : null}
                </td>
                <td className="px-2 py-2 text-[10.5px] text-ash">
                  min {inr(c.min_order_paise)} · {c.applies_to}
                  {c.expires_at ? <span className="block">expires {String(c.expires_at).slice(0, 10)}</span> : null}
                  {c.usage_limit ? <span className="block">limit {c.usage_limit}/phone {c.usage_limit_per_phone}</span> : null}
                </td>
                <td className="px-2 py-2 tabular-nums">{c.used_count}</td>
                <td className="px-2 py-2">
                  <Switch checked={c.is_active === 1} onChange={() => toggle(c)} label={`Activate ${c.code}`} />
                </td>
                <td className="px-3 py-2 text-right">
                  <button onClick={() => remove(c)} className="border border-ink/25 p-1.5 text-red-700" aria-label={`Delete ${c.code}`}>
                    <Trash2 className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
            {!coupons.length ? (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-[12px] text-ash">
                  No coupons yet. Create a real offer — do not invent discounts for the live site.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New coupon" size="md">
        <form onSubmit={create} className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="c-code" required>Code</Label>
              <Input id="c-code" name="code" required placeholder="WEEKEND10" className="uppercase" invalid={Boolean(fields.code)} />
              <p className="text-[10px] text-ash">{fields.code}</p>
            </div>
            <div>
              <Label htmlFor="c-type" required>Type</Label>
              <Select id="c-type" name="discountType" defaultValue="percent">
                <option value="percent">Percentage</option>
                <option value="fixed">Fixed amount (₹)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="c-value" required>Value</Label>
              <Input id="c-value" name="discountValue" type="number" min={1} step="1" required invalid={Boolean(fields.discountValue)} />
              <p className="text-[10px] text-ash">{fields.discountValue}</p>
            </div>
            <div>
              <Label htmlFor="c-min">Minimum order ₹</Label>
              <Input id="c-min" name="minOrderRupees" type="number" min={0} defaultValue={0} />
            </div>
            <div>
              <Label htmlFor="c-max">Maximum discount ₹</Label>
              <Input id="c-max" name="maxDiscountRupees" type="number" min={0} placeholder="Blank = uncapped" />
            </div>
            <div>
              <Label htmlFor="c-applies">Applies to</Label>
              <Select id="c-applies" name="appliesTo" defaultValue="all">
                <option value="all">All orders</option>
                <option value="delivery">Delivery only</option>
                <option value="pickup">Pickup only</option>
                <option value="dinein">Dine-in only</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="c-start">Starts</Label>
              <Input id="c-start" name="startsAt" type="date" />
            </div>
            <div>
              <Label htmlFor="c-end">Expires</Label>
              <Input id="c-end" name="expiresAt" type="date" />
            </div>
            <div>
              <Label htmlFor="c-limit">Total uses</Label>
              <Input id="c-limit" name="usageLimit" type="number" min={1} placeholder="Unlimited" />
            </div>
            <div>
              <Label htmlFor="c-perphone">Uses per phone</Label>
              <Input id="c-perphone" name="usageLimitPerPhone" type="number" min={1} defaultValue={1} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="c-desc">Description shown to guests</Label>
              <Input id="c-desc" name="descriptionEn" placeholder="10% off on orders above ₹499" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-[12px]">
            <input type="checkbox" name="isActive" className="h-3.5 w-3.5 appearance-none border-2 border-ink checked:bg-ember" /> Activate immediately
          </label>
          {error ? <p className="text-[12px] font-medium text-red-700">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Create coupon
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export { toRupees };
