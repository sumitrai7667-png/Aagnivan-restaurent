import Link from "next/link";
import { AlertTriangle } from "lucide-react";

/**
 * Shown while the owner has not completed onboarding. It states plainly that the
 * content is sample data, so nobody mistakes demo dishes or prices for real ones.
 */
export function DemoBanner() {
  return (
    <div className="border-b-2 border-ink bg-ember text-ivory">
      <div className="shell flex flex-wrap items-center justify-between gap-2 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
        <p className="flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            Demo content is loaded — dishes, prices, tables and reviews are <strong>samples</strong>, not the restaurant&apos;s
            real data.
          </span>
        </p>
        <Link href="/admin/setup" className="border-b border-ivory/60 pb-0.5 hover:border-ivory">
          Owner setup →
        </Link>
      </div>
    </div>
  );
}
