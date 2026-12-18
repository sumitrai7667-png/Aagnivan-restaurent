import type { Metadata } from "next";
import Link from "next/link";
import { Bike, Store, QrCode, ArrowRight, CheckCircle2, Smartphone } from "lucide-react";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Order online — delivery, pickup or dine-in",
  description:
    "Order from Agnivaan Grill House for home delivery in Giridih, restaurant pickup, or dine-in ordering by scanning the QR code at your table.",
  alternates: { canonical: "/order" },
};

export default async function OrderHubPage({ searchParams }: { searchParams: Promise<{ method?: string }> }) {
  const s = getSettings();
  const { method } = await searchParams;
  const highlight = method === "delivery" || method === "pickup" || method === "dinein" ? method : null;

  const cards = [
    {
      key: "delivery",
      icon: <Bike className="h-5 w-5" />,
      title: "Home delivery",
      body: s.delivery_enabled
        ? "We deliver inside our configured delivery area. Delivery charges and minimum order are shown before you pay."
        : "Online delivery is not open yet. Call the restaurant to ask about delivery.",
      href: "/checkout?method=delivery",
      cta: "Start a delivery order",
      enabled: true,
    },
    {
      key: "pickup",
      icon: <Store className="h-5 w-5" />,
      title: "Pickup",
      body: "Order ahead and collect at the counter, or pay when you arrive. Nothing extra to pay online.",
      href: "/checkout?method=pickup",
      cta: "Start a pickup order",
      enabled: true,
    },
    {
      key: "dinein",
      icon: <QrCode className="h-5 w-5" />,
      title: "Dine-in by QR",
      body: s.dinein_enabled
        ? "Already seated? Scan the QR code on your table to order from your phone. Your order goes straight to the kitchen and the bill stays on your table."
        : "Table QR ordering is being set up. Ask a member of staff to take your order.",
      href: "/menu",
      cta: "Browse the menu",
      enabled: true,
    },
  ];

  return (
    <>
      <section className="bg-ink text-ivory">
        <div className="shell py-12 sm:py-16">
          <p className="eyebrow-light">Order online</p>
          <h1 className="mt-3 display text-display-md">Three ways to eat</h1>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ivory/70">
            Order for delivery, collect it yourself, or order from your table. Prices are identical in all three — the restaurant
            charges the same for the food, and any delivery fee is shown before you pay.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/menu" className="btn btn-primary">
              Start with the menu <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/track" className="btn btn-outline border-ivory/40 text-ivory hover:bg-ivory hover:text-ink">
              Track an existing order
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-ivory">
        <div className="shell grid gap-5 py-12 sm:grid-cols-3 sm:py-16">
          {cards.map((card) => (
            <div
              key={card.key}
              className={`flex h-full flex-col border-2 border-ink p-5 ${
                highlight === card.key ? "bg-white shadow-brutal" : "bg-white/60"
              }`}
            >
              <span className="text-ember">{card.icon}</span>
              <h2 className="mt-4 font-display text-[16px] font-extrabold uppercase tracking-tight">{card.title}</h2>
              <p className="mt-2 flex-1 text-[13px] leading-relaxed text-charcoal/70">{card.body}</p>
              <Link href={card.href} className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink">
                {card.cta} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
              {highlight === card.key ? (
                <p className="mt-3 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ember">
                  <CheckCircle2 className="h-3 w-3" aria-hidden /> Selected
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="border-t-2 border-ink/10 bg-white/40">
        <div className="shell grid gap-8 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
          <div>
            <p className="eyebrow">At your table</p>
            <h2 className="mt-2 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-extrabold uppercase leading-[0.96] tracking-tight">
              Scan, order, stay seated.
            </h2>
            <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-charcoal/75">
              Every table has its own QR code. The code opens the menu with the table already identified, so the kitchen knows exactly
              where to serve. You cannot order onto another table, and nobody else can open your bill.
            </p>
          </div>
          <ol className="space-y-3">
            {[
              { icon: <Smartphone className="h-4 w-4" />, title: "Scan the QR code on your table", body: "Use your phone camera. The table number is verified by the restaurant's system." },
              { icon: <Store className="h-4 w-4" />, title: "Add dishes and place the order", body: "The order appears on the kitchen screen immediately — no waiting to catch a server's eye." },
              { icon: <CheckCircle2 className="h-4 w-4" />, title: "Follow the status live", body: "You will see each kitchen update on the same page while you stay at the table." },
            ].map((step, i) => (
              <li key={step.title} className="flex gap-3 border-2 border-ink/15 bg-white p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-ink bg-ivory text-ember">
                  {step.icon}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-ink">
                    {i + 1}. {step.title}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-charcoal/70">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
