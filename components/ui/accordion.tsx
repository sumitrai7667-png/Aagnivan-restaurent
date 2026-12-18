"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Accordion({ items }: { items: Array<{ q: string; a: React.ReactNode }> }) {
  const [open, setOpen] = React.useState<number | null>(0);
  return (
    <div className="divide-y divide-ink/12 border-y-2 border-ink">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <h3>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-4 py-4 text-left"
              >
                <span className="font-display text-[14.5px] font-bold leading-snug tracking-tight text-ink">{item.q}</span>
                <ChevronDown
                  className={cn("mt-0.5 h-4 w-4 shrink-0 text-ember transition-transform", isOpen && "rotate-180")}
                  aria-hidden
                />
              </button>
            </h3>
            {isOpen ? (
              <div className="pb-5 pr-8 text-[13.5px] leading-relaxed text-charcoal/75">{item.a}</div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
