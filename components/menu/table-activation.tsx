"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { useCart } from "@/components/providers/site-provider";
import { ButtonLink } from "@/components/ui/button";

export function TableActivation({ token, tableLabel, seats, enabled }: { token: string; tableLabel: string; seats: number; enabled: boolean }) {
  const { setTableToken } = useCart();
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    setTableToken(token);
    setActive(true);
  }, [token, setTableToken]);

  return (
    <div className="border-2 border-ink bg-white/70 p-6 shadow-brutal">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden />
        <div>
          <h1 className="font-display text-xl font-extrabold uppercase tracking-tight">Table {tableLabel} linked</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-charcoal/75">
            {active
              ? "Your order will go straight to the kitchen and be served at this table. The bill stays on your table — pay your server when you leave."
              : "Linking this table to your order…"}
          </p>
          <p className="mt-1 text-[11.5px] text-ash">Seats at this table: {seats}. This link only works for table {tableLabel}.</p>
        </div>
      </div>

      {enabled ? (
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href="/menu" variant="primary">
            Open the menu <ArrowRight className="h-4 w-4" aria-hidden />
          </ButtonLink>
          <ButtonLink href="/cart" variant="outline">
            Go to cart
          </ButtonLink>
        </div>
      ) : (
        <p className="mt-5 border-2 border-amber-600 bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-900">
          Table ordering is currently switched off by the restaurant. Please ask a member of staff to take your order.{" "}
          <Link href="/menu" className="underline">
            You can still browse the menu.
          </Link>
        </p>
      )}

      <p className="mt-5 border-t border-ink/10 pt-3 text-[11px] leading-relaxed text-ash">
        Security note: each QR code contains a unique, unguessable token tied to one table. Editing the link or the table number
        cannot open another table&apos;s order.
      </p>
    </div>
  );
}
