import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "gold" | "ember" | "green" | "red" | "amber" | "sky" | "slate" | "indigo" | "orange";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "border-ink/20 bg-ink/5 text-charcoal",
    gold: "border-gold/60 bg-gold/15 text-[#6b5424]",
    ember: "border-ember/50 bg-ember/10 text-[#8f3416]",
    green: "border-emerald-700/40 bg-emerald-600/10 text-emerald-900",
    red: "border-red-700/40 bg-red-600/10 text-red-800",
    amber: "border-amber-600/50 bg-amber-400/15 text-amber-900",
    sky: "border-sky-700/40 bg-sky-500/10 text-sky-900",
    slate: "border-slate-500/40 bg-slate-400/10 text-slate-700",
    indigo: "border-indigo-700/40 bg-indigo-500/10 text-indigo-900",
    orange: "border-ember/50 bg-ember/15 text-[#8f3416]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-[0.12em]",
        tones[tone] ?? tones.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export function FoodMarker({ type, className }: { type: "veg" | "non_veg" | "egg" | string; className?: string }) {
  const label = type === "veg" ? "Vegetarian" : type === "egg" ? "Contains egg" : "Non-vegetarian";
  return (
    <span
      className={cn(type === "veg" ? "veg-dot" : type === "egg" ? "egg-dot" : "nonveg-dot", className)}
      role="img"
      aria-label={label}
      title={label}
    />
  );
}

export function DemoTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center border border-ember bg-ember px-1.5 py-0.5 text-[9px] font-black uppercase tracking-[0.16em] text-ivory",
        className
      )}
      title="Sample content — not the restaurant's real data"
    >
      Demo
    </span>
  );
}
