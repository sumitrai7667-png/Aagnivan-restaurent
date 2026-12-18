import type { Metadata } from "next";
import Link from "next/link";
import { QrCode, AlertTriangle } from "lucide-react";
import { getTableByToken } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { TableActivation } from "@/components/menu/table-activation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Table ordering", robots: { index: false, follow: false } };

export default async function TablePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const table = getTableByToken(token);
  const s = getSettings();

  return (
    <section className="bg-ivory">
      <div className="shell max-w-2xl py-10 sm:py-16">
        {table && table.is_active ? (
          <TableActivation token={token} tableLabel={table.label} seats={table.seats} enabled={s.dinein_enabled === 1} />
        ) : (
          <div className="border-2 border-ink bg-white/70 p-6 shadow-brutal">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" aria-hidden />
              <div>
                <h1 className="font-display text-xl font-extrabold uppercase tracking-tight">This table code is not active</h1>
                <p className="mt-2 text-[13px] leading-relaxed text-charcoal/75">
                  The QR code may belong to a table that is closed today, or it may be out of date. Please ask a member of staff for
                  a current code — or scan the code printed on the table stand again.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/menu" className="btn btn-primary">
                <QrCode className="h-4 w-4" aria-hidden /> Browse the menu
              </Link>
              <Link href="/order" className="btn btn-outline">
                Other ways to order
              </Link>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-ash">
              If you are staff: table codes are managed in Admin → Tables — deactivated tables stop working immediately.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
