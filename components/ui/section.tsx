import * as React from "react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "dark",
  action,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  tone?: "dark" | "light";
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
        className
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? <p className={tone === "light" ? "eyebrow-light" : "eyebrow"}>{eyebrow}</p> : null}
        <h2
          className={cn(
            "mt-3 font-display text-[clamp(1.9rem,4vw,3.1rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.03em]",
            tone === "light" ? "text-ivory" : "text-ink"
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className={cn("mt-4 max-w-xl text-[15px] leading-relaxed", tone === "light" ? "text-ivory/70" : "text-charcoal/75")}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("brutal flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon ? <div className="mb-4 text-ash">{icon}</div> : null}
      <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-ink">{title}</h3>
      {description ? <p className="mt-2 max-w-md text-[14px] leading-relaxed text-charcoal/70">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

export function KeyValue({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-ink/10 py-2 last:border-0">
      <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ash">{label}</span>
      <span className="text-right text-[13px] font-medium text-ink">{value}</span>
    </div>
  );
}

export function Notice({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: "info" | "warn" | "danger" | "success";
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const tones = {
    info: "border-ink bg-white/70",
    warn: "border-amber-600 bg-amber-50",
    danger: "border-red-700 bg-red-50",
    success: "border-emerald-700 bg-emerald-50",
  } as const;
  return (
    <div className={cn("flex flex-col gap-3 border-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between", tones[tone])}>
      <div>
        {title ? <p className="font-sans text-[13px] font-bold text-ink">{title}</p> : null}
        <div className="text-[13px] leading-relaxed text-charcoal/80">{children}</div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
