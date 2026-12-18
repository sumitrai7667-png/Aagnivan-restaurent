"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, X, RotateCcw } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { STATUS_FLOW, STATUS_META, type OrderStatus } from "@/lib/shared/status";
import { useToast } from "@/components/ui/toast";

export function OrderAdminActions({
  orderId,
  status,
  paymentStatus,
  paymentMethod,
  permissions,
}: {
  orderId: string;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: string;
  permissions: { updateStatus: boolean; refund: boolean };
}) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [pending, setPending] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const [refundRupees, setRefundRupees] = React.useState("");

  const move = async (next: OrderStatus) => {
    setPending(next);
    try {
      await api(`/api/admin/orders/${orderId}/status`, { method: "POST", body: { status: next, note } });
      success(`Order moved to ${STATUS_META[next].label}`);
      setNote("");
      router.refresh();
    } catch (err) {
      toastError("Could not update the order", err instanceof ApiClientError ? err.message : "Try again.");
    } finally {
      setPending(null);
    }
  };

  const refund = async () => {
    if (!window.confirm("Record this refund? Online payments are refunded through Razorpay and cannot be undone.")) return;
    setPending("refund");
    try {
      const amount = refundRupees.trim() ? Math.round(Number(refundRupees) * 100) : undefined;
      const result = await api<{ refundedPaise: number }>(`/api/admin/orders/${orderId}/refund`, {
        method: "POST",
        body: { amountPaise: amount, note },
      });
      success("Refund recorded", `â‚¹${(result.refundedPaise / 100).toFixed(0)} refunded.`);
      router.refresh();
    } catch (err) {
      toastError("Refund failed", err instanceof ApiClientError ? err.message : "Try again.");
    } finally {
      setPending(null);
    }
  };

  const nextStatuses = STATUS_FLOW[status] ?? [];

  return (
    <div className="space-y-3">
      {permissions.updateStatus ? (
        <div>
          <Label htmlFor="admin-note">Note for the status log <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
          <Input id="admin-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Called the customer, rider assignedâ€¦" />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {nextStatuses.map((next) => {
          const destructive = next === "cancelled";
          return (
            <Button
              key={next}
              type="button"
              size="sm"
              variant={destructive ? "outline" : next === "completed" ? "primary" : "dark"}
              onClick={() => move(next)}
              disabled={!permissions.updateStatus || pending !== null}
              title={permissions.updateStatus ? undefined : "Your role cannot change order status"}
            >
              {pending === next ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : destructive ? <X className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
              {STATUS_META[next].label}
            </Button>
          );
        })}
        {!nextStatuses.length ? <p className="text-[11.5px] text-ash">This order is in a final state.</p> : null}
      </div>

      {permissions.refund && paymentStatus === "paid" ? (
        <div className="border-t border-ink/10 pt-3">
          <Label htmlFor="refund-amount">Refund amount in â‚¹ <span className="font-normal normal-case tracking-normal text-ash">(blank = full)</span></Label>
          <div className="flex gap-2">
            <Input id="refund-amount" value={refundRupees} onChange={(e) => setRefundRupees(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" placeholder="Full amount" />
            <Button type="button" size="sm" variant="danger" onClick={refund} disabled={pending !== null}>
              {pending === "refund" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <RotateCcw className="h-3.5 w-3.5" aria-hidden />}
              Refund
            </Button>
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-ash">
            {paymentMethod === "razorpay"
              ? "Online refunds are sent to Razorpay and appear on the customer's statement in 5â€“7 working days."
              : "Cash refunds must also be handed over in person â€” this only records the refund."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
