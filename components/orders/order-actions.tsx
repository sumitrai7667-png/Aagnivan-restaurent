"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, CreditCard, XCircle } from "lucide-react";
import { api, ApiClientError, useSite } from "@/components/providers/site-provider";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Lets a customer pay (or retry payment) from the order page. Uses the same
 * server-verified flow as checkout: the amount and gateway order come from our
 * database, and the signature is verified before the order is marked paid.
 */
export function OrderActions({
  orderId,
  trackingToken,
  orderNumber,
  amountPaise,
  canPay,
  canCancel,
  customerName,
  customerPhone,
  customerEmail,
}: {
  orderId: string;
  trackingToken: string;
  orderNumber: string;
  amountPaise: number;
  canPay: boolean;
  canCancel: boolean;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
}) {
  const { config } = useSite();
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [busy, setBusy] = React.useState<"pay" | "cancel" | null>(null);

  const startPayment = async () => {
    setBusy("pay");
    try {
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Could not load the payment window. Check your connection.");
      const res = await fetch("/api/payments/razorpay/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": document.cookie.match(/(?:^|;\s*)ag_csrf=([^;]+)/)?.[1] ?? "",
          "x-tracking-token": trackingToken,
        },
        body: JSON.stringify({ orderId }),
        credentials: "same-origin",
      });
      const payload = await res.json();
      if (!res.ok || !payload?.ok) throw new ApiClientError(res.status, payload?.error);

      const rzp = new window.Razorpay!({
        key: payload.data.keyId,
        amount: payload.data.amountPaise,
        currency: "INR",
        name: config.brandName,
        description: `Order ${orderNumber}`,
        order_id: payload.data.razorpayOrderId,
        prefill: { name: customerName, contact: customerPhone, email: customerEmail || undefined },
        theme: { color: "#D65A2F" },
        handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          try {
            const verify = await fetch("/api/payments/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-csrf-token": document.cookie.match(/(?:^|;\s*)ag_csrf=([^;]+)/)?.[1] ?? "",
                "x-tracking-token": trackingToken,
              },
              body: JSON.stringify({
                orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
              credentials: "same-origin",
            });
            const verifyPayload = await verify.json();
            if (!verify.ok || !verifyPayload?.ok) throw new Error(verifyPayload?.error?.message ?? "Verification failed");
            success("Payment received", "Your order is now marked paid.");
            router.refresh();
          } catch (err) {
            toastError("Payment needs review", err instanceof Error ? err.message : "Verification failed. Call the restaurant.");
          } finally {
            setBusy(null);
          }
        },
        modal: { ondismiss: () => setBusy(null) },
      });
      rzp.open();
    } catch (err) {
      toastError("Payment could not start", err instanceof ApiClientError ? err.message : "Please try again.");
      setBusy(null);
    }
  };

  const cancel = async () => {
    if (!window.confirm("Cancel this order? This cannot be undone.")) return;
    setBusy("cancel");
    try {
      await api("/api/orders/cancel", { method: "POST", body: { orderId, trackingToken } });
      success("Order cancelled", "If you paid online, the refund is processed by the restaurant.");
      router.refresh();
    } catch (err) {
      toastError("Could not cancel", err instanceof ApiClientError ? err.message : "Please call the restaurant.");
    } finally {
      setBusy(null);
    }
  };

  if (!canPay && !canCancel) return null;

  return (
    <div className="flex flex-wrap gap-3">
      {canPay ? (
        <Button onClick={startPayment} disabled={busy !== null} variant="primary">
          {busy === "pay" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
          Pay {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amountPaise / 100)}
        </Button>
      ) : null}
      {canCancel ? (
        <Button onClick={cancel} disabled={busy !== null} variant="outline">
          {busy === "cancel" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <XCircle className="h-4 w-4" aria-hidden />}
          Cancel order
        </Button>
      ) : null}
    </div>
  );
}
