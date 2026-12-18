"use client";

import * as React from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Store } from "lucide-react";
import { useCart, useSite } from "@/components/providers/site-provider";
import { EmptyState } from "@/components/ui/section";
import { FoodMarker } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { inr } from "@/lib/utils";

export function CartView() {
  const { lines, setQuantity, remove, subtotalPaise, count, ready, clear, tableToken } = useCart();
  const { config } = useSite();

  if (!ready) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading cart">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-24 w-full border-2 border-ink/10" />
        ))}
      </div>
    );
  }

  if (!lines.length) {
    return (
      <EmptyState
        icon={<ShoppingBag className="h-8 w-8" />}
        title="Your cart is empty"
        description="Pick a few dishes from the menu and they will show up here. Nothing is charged until you place the order."
        action={<ButtonLink href="/menu">Explore the menu</ButtonLink>}
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
      <div>
        <div className="flex items-center justify-between border-b-2 border-ink/10 pb-3">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-ash">
            {count} {count === 1 ? "item" : "items"}
          </p>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Remove every item from your cart?")) clear();
            }}
            className="text-[11px] font-bold uppercase tracking-[0.12em] text-ember underline underline-offset-4"
          >
            Clear cart
          </button>
        </div>

        {tableToken ? (
          <p className="mt-3 flex items-center gap-2 border-2 border-ink bg-gold/15 px-3 py-2 text-[12px] font-medium text-charcoal">
            <Store className="h-3.5 w-3.5" aria-hidden /> This cart is linked to your table. You can order from your seat at checkout.
          </p>
        ) : null}

        <ul className="mt-2 divide-y divide-ink/10">
          {lines.map((line) => (
            <li key={line.key} className="flex gap-4 py-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-ink/20 bg-white">
                <FoodMarker type={line.foodType} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/menu/${line.slug}`} className="font-display text-[15px] font-bold leading-tight tracking-tight text-ink hover:text-ember">
                      {line.name}
                    </Link>
                    {line.modifiers.length ? (
                      <p className="mt-1 text-[11.5px] leading-relaxed text-ash">
                        {line.modifiers.map((m) => m.name).join(" · ")}
                      </p>
                    ) : null}
                    {line.notes ? <p className="mt-1 text-[11.5px] italic text-ash">“{line.notes}”</p> : null}
                    <p className="mt-1 text-[11.5px] text-ash">{inr(line.unitPricePaise)} each</p>
                  </div>
                  <p className="shrink-0 font-display text-[15px] font-extrabold tabular-nums text-ink">
                    {inr(line.unitPricePaise * line.quantity)}
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="flex items-center border-2 border-ink" role="group" aria-label={`Quantity for ${line.name}`}>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.key, line.quantity - 1)}
                      className="flex h-9 w-9 items-center justify-center"
                      aria-label={`Reduce ${line.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center text-[13px] font-bold tabular-nums">{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.key, line.quantity + 1)}
                      disabled={line.quantity >= 30}
                      className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
                      aria-label={`Add another ${line.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(line.key)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.1em] text-ash hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <Link href="/menu" className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ember">
          Add more dishes <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="border-2 border-ink bg-white/70 p-5 shadow-brutal-sm">
          <h2 className="font-display text-[15px] font-extrabold uppercase tracking-tight">Bill estimate</h2>
          <dl className="mt-4 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-charcoal/70">Item total</dt>
              <dd className="font-semibold tabular-nums">{inr(subtotalPaise)}</dd>
            </div>
            {config.taxPercent > 0 ? (
              <div className="flex justify-between">
                <dt className="text-charcoal/70">
                  {config.taxLabel} ({config.taxPercent}%)
                </dt>
                <dd className="tabular-nums text-charcoal/50">at checkout</dd>
              </div>
            ) : null}
            {config.packagingChargePaise > 0 ? (
              <div className="flex justify-between">
                <dt className="text-charcoal/70">Packaging</dt>
                <dd className="tabular-nums text-charcoal/50">at checkout</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-charcoal/70">Delivery</dt>
              <dd className="tabular-nums text-charcoal/50">
                {config.deliveryEnabled ? "by PIN code" : "not available online"}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex items-end justify-between border-t-2 border-ink/10 pt-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.12em]">Subtotal</span>
            <span className="font-display text-xl font-extrabold tabular-nums">{inr(subtotalPaise)}</span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ash">
            Taxes, packaging and delivery are calculated on our server at checkout and shown in full before you pay.
          </p>
          <ButtonLink href="/checkout" variant="primary" className="mt-4 w-full">
            Proceed to checkout <ArrowRight className="h-4 w-4" aria-hidden />
          </ButtonLink>
          <ButtonLink href="/menu" variant="ghost" className="mt-2 w-full">
            Keep browsing
          </ButtonLink>
        </div>
      </aside>
    </div>
  );
}
