"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Bike, Check, CreditCard, Loader2, MapPin, ShoppingBag, Store, UtensilsCrossed } from "lucide-react";
import { api, ApiClientError, useCart, useSite } from "@/components/providers/site-provider";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, Input, Label, Textarea } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/section";
import { cn, inr, isValidIndianMobile } from "@/lib/utils";

type Fulfilment = "delivery" | "pickup" | "dinein";

type Quote = {
  items: Array<{ menuItemId: string; name: string; foodType: string; quantity: number; unitPricePaise: number; lineTotalPaise: number }>;
  totals: {
    subtotalPaise: number;
    discountPaise: number;
    serviceChargePaise: number;
    packagingPaise: number;
    taxPaise: number;
    deliveryFeePaise: number;
    totalPaise: number;
  };
  coupon: { code: string; description: string } | null;
  couponError: string | null;
  zone: { name: string; charge_paise: number; min_order_paise: number; eta_minutes: number; is_demo: number } | null;
  deliveryError: string | null;
  issues: string[];
  paymentOptions: { razorpay: boolean; cod: boolean; pay_at_restaurant: boolean; pay_at_pickup: boolean };
  minOrderPaise: number;
};

type PlacedOrder = { id: string; order_number: string; tracking_token: string; total_paise: number; payment_method: string; payment_status: string };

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

export function CheckoutForm({ initialMethod }: { initialMethod?: Fulfilment }) {
  const { config, user, locale } = useSite();
  const { lines, subtotalPaise, clear, ready, tableToken } = useCart();
  const router = useRouter();

  const available: Fulfilment[] = React.useMemo(() => {
    const list: Fulfilment[] = [];
    if (config.deliveryEnabled) list.push("delivery");
    if (config.pickupEnabled) list.push("pickup");
    if (config.dineinEnabled) list.push("dinein");
    return list;
  }, [config]);

  const [fulfilment, setFulfilment] = React.useState<Fulfilment>(
    initialMethod && available.includes(initialMethod) ? initialMethod : available[0] ?? "pickup"
  );
  const [name, setName] = React.useState(user?.full_name ?? "");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [line1, setLine1] = React.useState("");
  const [line2, setLine2] = React.useState("");
  const [city, setCity] = React.useState(config.address.includes("Giridih") ? "Giridih" : "");
  const [pincode, setPincode] = React.useState("");
  const [landmark, setLandmark] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [couponInput, setCouponInput] = React.useState("");
  const [appliedCoupon, setAppliedCoupon] = React.useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = React.useState<string>("");
  const [accepted, setAccepted] = React.useState(false);
  const [quote, setQuote] = React.useState<Quote | null>(null);
  const [quoteLoading, setQuoteLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (initialMethod && available.includes(initialMethod)) setFulfilment(initialMethod);
  }, [initialMethod, available]);

  // Server-side quote, debounced. Never computed on the client for money math.
  React.useEffect(() => {
    if (!ready || !lines.length) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const data = await api<Quote>("/api/checkout/quote", {
          method: "POST",
          signal: controller.signal,
          body: {
            cart: lines.map((l) => ({
              menuItemId: l.menuItemId,
              quantity: l.quantity,
              modifierOptionIds: l.modifierOptionIds,
              notes: l.notes,
            })),
            fulfilment,
            couponCode: appliedCoupon ?? undefined,
            pincode: fulfilment === "delivery" ? pincode : undefined,
            tableToken: tableToken ?? undefined,
          },
        });
        setQuote(data);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setError(err instanceof ApiClientError ? err.message : "Could not price your cart.");
      } finally {
        setQuoteLoading(false);
      }
    }, 260);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [lines, fulfilment, appliedCoupon, pincode, ready, tableToken]);

  const options = quote?.paymentOptions ?? { razorpay: config.onlinePaymentEnabled, cod: config.codEnabled, pay_at_restaurant: false, pay_at_pickup: false };

  React.useEffect(() => {
    const preferred = options.razorpay
      ? "razorpay"
      : fulfilment === "delivery" && options.cod
        ? "cod"
        : fulfilment === "pickup"
          ? "pay_at_pickup"
          : fulfilment === "dinein"
            ? "pay_at_restaurant"
            : options.cod
              ? "cod"
              : "";
    if (!paymentMethod || !options[paymentMethod as keyof typeof options]) setPaymentMethod(preferred);
  }, [options, fulfilment, paymentMethod]);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    setError(null);
    setAppliedCoupon(couponInput.trim().toUpperCase());
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextFields: Record<string, string> = {};
    if (name.trim().length < 2) nextFields.name = "Enter your name";
    if (!isValidIndianMobile(phone)) nextFields.phone = "Enter a valid 10-digit mobile number";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextFields.email = "Enter a valid e-mail";
    if (fulfilment === "delivery") {
      if (line1.trim().length < 5) nextFields.line1 = "Enter the delivery address";
      if (city.trim().length < 2) nextFields.city = "Enter the city";
      if (!/^\d{6}$/.test(pincode)) nextFields.pincode = "Enter a 6-digit PIN code";
    }
    if (!accepted) nextFields.terms = "Please accept the terms to continue";
    if (!paymentMethod) nextFields.payment = "Choose a payment method";
    if (quote?.deliveryError) nextFields.pincode = quote.deliveryError;
    if (Object.keys(nextFields).length) {
      setFields(nextFields);
      setError("Please check the highlighted fields.");
      return;
    }
    setFields({});
    setSubmitting(true);
    try {
      const placed = await api<{ order: PlacedOrder; requiresPayment: boolean }>("/api/orders", {
        method: "POST",
        body: {
          cart: lines.map((l) => ({
            menuItemId: l.menuItemId,
            quantity: l.quantity,
            modifierOptionIds: l.modifierOptionIds,
            notes: l.notes,
          })),
          fulfilment,
          customer: { name: name.trim(), phone, email: email.trim() },
          address:
            fulfilment === "delivery" ? { line1, line2, city, pincode, landmark } : undefined,
          tableToken: fulfilment === "dinein" ? tableToken ?? undefined : undefined,
          paymentMethod,
          couponCode: appliedCoupon ?? undefined,
          notes,
        },
      });

      const order = placed.order;

      if (placed.requiresPayment) {
        const loaded = await loadRazorpay();
        if (!loaded) throw new Error("Could not load the payment window. Check your connection and try again.");
        const payment = await api<{ razorpayOrderId: string; amountPaise: number; keyId: string }>(
          "/api/payments/razorpay/create",
          { method: "POST", body: { orderId: order.id } }
        );

        const rzp = new window.Razorpay!({
          key: payment.keyId,
          amount: payment.amountPaise,
          currency: "INR",
          name: config.brandName,
          description: `Order ${order.order_number}`,
          order_id: payment.razorpayOrderId,
          prefill: { name: name.trim(), contact: phone, email: email.trim() || undefined },
          notes: { order_number: order.order_number },
          theme: { color: "#D65A2F" },
          modal: {
            ondismiss: async () => {
              setSubmitting(false);
              setError("Payment window closed before payment completed. Your order is saved as unpaid â€” open it to pay again.");
              clear();
              router.push(`/order/${order.tracking_token}`);
            },
          },
          handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
            try {
              await api("/api/payments/verify", {
                method: "POST",
                body: {
                  orderId: order.id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                },
              });
              clear();
              router.push(`/order/${order.tracking_token}?paid=1`);
            } catch (err) {
              setError(
                err instanceof ApiClientError
                  ? `Payment received but verification failed: ${err.message}. Do not pay again â€” open your order and call the restaurant.`
                  : "Payment could not be verified."
              );
              clear();
              router.push(`/order/${order.tracking_token}`);
            }
          },
        });
        rzp.open();
        return;
      }

      clear();
      router.push(`/order/${order.tracking_token}?new=1`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else {
        setError(err instanceof Error ? err.message : "Could not place the order. Please try again.");
      }
      setSubmitting(false);
    }
  };

  if (!ready) {
    return <div className="skeleton h-64 w-full border-2 border-ink/10" aria-busy="true" />;
  }

  if (!lines.length) {
    return (
      <EmptyState
        icon={<ShoppingBag className="h-8 w-8" />}
        title="Nothing to check out yet"
        description="Your cart is empty. Choose a few dishes and come back â€” your table selection is remembered."
        action={<Link href="/menu" className="btn btn-primary">Browse the menu</Link>}
      />
    );
  }

  const totals = quote?.totals;
  const methodCards = [
    { key: "razorpay", icon: <CreditCard className="h-4 w-4" />, title: "Pay online", body: "UPI, card, net banking â€” secured by Razorpay", enabled: options.razorpay },
    { key: "cod", icon: <Bike className="h-4 w-4" />, title: "Cash on delivery", body: "Pay the rider in cash", enabled: options.cod },
    { key: "pay_at_pickup", icon: <Store className="h-4 w-4" />, title: "Pay at pickup", body: "Pay at the counter when you collect", enabled: options.pay_at_pickup },
    { key: "pay_at_restaurant", icon: <UtensilsCrossed className="h-4 w-4" />, title: "Pay at the table", body: "Settle the bill with your server", enabled: options.pay_at_restaurant },
  ].filter((m) => m.enabled);

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
      <div className="space-y-6">
        {/* fulfilment */}
        <fieldset className="border-2 border-ink bg-white/60 p-5">
          <legend className="px-1 font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">How would you like your order?</legend>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {available.map((method) => {
              const active = fulfilment === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => setFulfilment(method)}
                  aria-pressed={active}
                  className={cn(
                    "flex flex-col items-start gap-1 border-2 px-3 py-3 text-left transition",
                    active ? "border-ink bg-ink text-ivory" : "border-ink/20 bg-white hover:border-ink"
                  )}
                >
                  <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em]">
                    {method === "delivery" ? <Bike className="h-3.5 w-3.5" /> : method === "pickup" ? <Store className="h-3.5 w-3.5" /> : <UtensilsCrossed className="h-3.5 w-3.5" />}
                    {method === "delivery" ? "Delivery" : method === "pickup" ? "Pickup" : "Dine-in"}
                  </span>
                  <span className={cn("text-[11px] leading-snug", active ? "text-ivory/70" : "text-ash")}>
                    {method === "delivery" ? "To your door" : method === "pickup" ? "Collect at the counter" : "Order from your table"}
                  </span>
                </button>
              );
            })}
          </div>
          {fulfilment === "dinein" && !tableToken ? (
            <p className="mt-3 flex items-start gap-2 border-2 border-amber-600 bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-900">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>
                Dine-in orders need the QR code on your table. Scan it to order, or choose pickup.{" "}
                <Link href="/order?method=dinein" className="underline">
                  How table ordering works
                </Link>
              </span>
            </p>
          ) : null}
        </fieldset>

        {/* contact */}
        <fieldset className="border-2 border-ink bg-white/60 p-5">
          <legend className="px-1 font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Your details</legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="name" required>Full name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" invalid={Boolean(fields.name)} placeholder="Name for the order" />
              <FieldError>{fields.name}</FieldError>
            </div>
            <div>
              <Label htmlFor="phone" required>Mobile number</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
                inputMode="numeric"
                autoComplete="tel"
                invalid={Boolean(fields.phone)}
                placeholder="10-digit number"
              />
              <FieldError>{fields.phone}</FieldError>
            </div>
            <div>
              <Label htmlFor="email">E-mail <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" invalid={Boolean(fields.email)} placeholder="For the receipt" />
              <FieldError>{fields.email}</FieldError>
            </div>
          </div>
          {!user ? (
            <p className="mt-3 text-[11.5px] text-ash">
              Checking out as a guest.{" "}
              <Link href="/login?next=/checkout" className="underline underline-offset-2 hover:text-ember">
                Sign in
              </Link>{" "}
              to save addresses and see past orders.
            </p>
          ) : null}
        </fieldset>

        {/* address */}
        {fulfilment === "delivery" ? (
          <fieldset className="border-2 border-ink bg-white/60 p-5">
            <legend className="px-1 font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Delivery address</legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="line1" required>Address</Label>
                <Input id="line1" value={line1} onChange={(e) => setLine1(e.target.value)} autoComplete="address-line1" invalid={Boolean(fields.line1)} placeholder="House / building, street" />
                <FieldError>{fields.line1}</FieldError>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="line2">Area / landmark <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
                <Input id="line2" value={line2} onChange={(e) => setLine2(e.target.value)} autoComplete="address-line2" placeholder="Near SSVM, Bargandaâ€¦" />
              </div>
              <div>
                <Label htmlFor="city" required>City</Label>
                <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" invalid={Boolean(fields.city)} />
                <FieldError>{fields.city}</FieldError>
              </div>
              <div>
                <Label htmlFor="pincode" required>PIN code</Label>
                <Input
                  id="pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  invalid={Boolean(fields.pincode)}
                  placeholder="815301"
                />
                <FieldError>{fields.pincode ?? quote?.deliveryError ?? undefined}</FieldError>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="landmark">Delivery note <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
                <Input id="landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Gate code, floor, landmark" />
              </div>
            </div>
            {quote?.zone ? (
              <p className="mt-3 flex items-center gap-2 text-[11.5px] text-charcoal/70">
                <MapPin className="h-3.5 w-3.5 text-ember" aria-hidden />
                {quote.zone.name} Â· delivery charge {inr(quote.zone.charge_paise)} Â· about {quote.zone.eta_minutes} min
                {quote.zone.is_demo === 1 ? <span className="chip">Demo zone</span> : null}
              </p>
            ) : null}
          </fieldset>
        ) : null}

        {/* payment */}
        <fieldset className="border-2 border-ink bg-white/60 p-5">
          <legend className="px-1 font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Payment method</legend>
          {methodCards.length ? (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {methodCards.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setPaymentMethod(m.key)}
                  aria-pressed={paymentMethod === m.key}
                  className={cn(
                    "flex items-start gap-3 border-2 px-3 py-3 text-left transition",
                    paymentMethod === m.key ? "border-ink bg-ivory" : "border-ink/20 bg-white hover:border-ink/50"
                  )}
                >
                  <span className={cn("mt-0.5", paymentMethod === m.key ? "text-ember" : "text-ash")}>{m.icon}</span>
                  <span>
                    <span className="block text-[12px] font-bold uppercase tracking-[0.1em] text-ink">{m.title}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-ash">{m.body}</span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-3 border-2 border-amber-600 bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-900">
              Online payment is not enabled yet and no other method applies to this order type. Please call the restaurant to
              order.
            </p>
          )}
          <FieldError>{fields.payment}</FieldError>
          {!options.razorpay ? (
            <p className="mt-3 text-[11px] leading-relaxed text-ash">
              Card / UPI payments appear here once the owner adds Razorpay keys and enables online payment in Admin â†’ Settings.
            </p>
          ) : null}
        </fieldset>

        {/* notes + terms */}
        <div className="space-y-4 border-2 border-ink bg-white/60 p-5">
          <div>
            <Label htmlFor="notes">Order notes <span className="font-normal normal-case tracking-normal text-ash">(optional)</span></Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 500))}
              placeholder="Less spicy, no cutlery, allergy information, call before arrivingâ€¦"
            />
          </div>
          <Checkbox
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            label={
              <>
                I accept the{" "}
                <Link href="/terms" className="underline underline-offset-2" target="_blank">
                  terms
                </Link>{" "}
                and the{" "}
                <Link href="/refund-policy" className="underline underline-offset-2" target="_blank">
                  cancellation &amp; refund policy
                </Link>
                . I understand prices are confirmed by the restaurant.
              </>
            }
          />
          <FieldError>{fields.terms}</FieldError>
        </div>
      </div>

      {/* summary */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="border-2 border-ink bg-white/70 p-5 shadow-brutal-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-extrabold uppercase tracking-tight">Bill summary</h2>
            {quoteLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-ash" aria-label="Updating" /> : null}
          </div>

          <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1 text-[12.5px]">
            {lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-3">
                <span className="min-w-0 text-charcoal/80">
                  <span className="font-semibold text-ink">{l.quantity}Ã—</span> {l.name}
                </span>
                <span className="shrink-0 tabular-nums text-charcoal/80">{inr(l.unitPricePaise * l.quantity)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex gap-2">
            <Input
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Coupon code"
              aria-label="Coupon code"
              className="h-10 text-[12px]"
            />
            <Button type="button" variant="outline" size="sm" onClick={applyCoupon} className="shrink-0">
              Apply
            </Button>
          </div>
          {quote?.couponError ? <p className="err">{quote.couponError}</p> : null}
          {quote?.coupon ? (
            <p className="mt-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-800">
              <Check className="h-3.5 w-3.5" aria-hidden /> {quote.coupon.code} applied
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponInput("");
                }}
                className="ml-1 text-ash underline"
              >
                remove
              </button>
            </p>
          ) : null}

          <dl className="mt-4 space-y-1.5 border-t border-ink/10 pt-3 text-[12.5px]">
            <Row label="Item total" value={inr(totals?.subtotalPaise ?? subtotalPaise)} />
            {totals && totals.discountPaise > 0 ? <Row label="Discount" value={`âˆ’ ${inr(totals.discountPaise)}`} tone="green" /> : null}
            {totals && totals.serviceChargePaise > 0 ? <Row label="Service charge" value={inr(totals.serviceChargePaise)} /> : null}
            {totals && totals.packagingPaise > 0 ? <Row label="Packaging" value={inr(totals.packagingPaise)} /> : null}
            {totals && totals.taxPaise > 0 ? <Row label={`${config.taxLabel} (${config.taxPercent}%)`} value={inr(totals.taxPaise)} /> : null}
            {fulfilment === "delivery" ? <Row label="Delivery fee" value={totals ? inr(totals.deliveryFeePaise) : "â€”"} /> : null}
          </dl>

          <div className="mt-3 flex items-end justify-between border-t-2 border-ink/10 pt-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.12em]">To pay</span>
            <span className="font-display text-xl font-extrabold tabular-nums">{totals ? inr(totals.totalPaise) : inr(subtotalPaise)}</span>
          </div>

          {quote?.issues?.length ? (
            <ul className="mt-3 space-y-1 border-2 border-amber-600 bg-amber-50 px-3 py-2 text-[11.5px] leading-relaxed text-amber-900">
              {quote.issues.map((issue) => (
                <li key={issue}>â€¢ {issue}</li>
              ))}
            </ul>
          ) : null}

          {error ? (
            <p className="mt-3 flex items-start gap-1.5 border-2 border-red-700 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-800" role="alert">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            className="mt-4 w-full"
            disabled={submitting || Boolean(quote?.issues?.length) || Boolean(quote?.deliveryError)}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Placing orderâ€¦
              </>
            ) : (
              <>Place order{totals ? ` Â· ${inr(totals.totalPaise)}` : ""}</>
            )}
          </Button>
          <p className="mt-2 text-center text-[10.5px] leading-relaxed text-ash">
            {locale === "hi" ? "à¤‘à¤°à¥à¤¡à¤° à¤¸à¤°à¥à¤µà¤° à¤ªà¤° à¤¸à¤¤à¥à¤¯à¤¾à¤ªà¤¿à¤¤ à¤¹à¥‹à¤•à¤° à¤¬à¤¨à¤¤à¤¾ à¤¹à¥ˆà¥¤" : "Your order is validated and priced on our server before it is accepted."}
          </p>
        </div>
      </aside>
    </form>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "green" }) {
  return (
    <div className="flex justify-between">
      <dt className="text-charcoal/70">{label}</dt>
      <dd className={cn("tabular-nums font-medium", tone === "green" ? "text-emerald-800" : "text-ink")}>{value}</dd>
    </div>
  );
}
