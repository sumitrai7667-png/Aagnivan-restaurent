import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Staff sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const s = getSettings();
  const { denied } = await searchParams;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col justify-between bg-ink p-8 text-ivory lg:p-12">
        <div>
          <p className="font-display text-[15px] font-extrabold uppercase tracking-tight">{s.brand_name}</p>
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.3em] text-gold">Restaurant console</p>
        </div>
        <div>
          <h1 className="display text-display-sm text-ivory">
            Staff
            <br />
            access only.
          </h1>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-ivory/60">
            This console manages orders, the menu, tables and reservations. Roles are checked against the database on every request.
          </p>
          <ul className="mt-6 space-y-1.5 text-[12px] text-ivory/50">
            <li>· Owner — full access</li>
            <li>· Manager — orders, menu, reservations, reports</li>
            <li>· Front desk — reservations and check-ins</li>
            <li>· Kitchen — kitchen board and order status</li>
            <li>· Delivery — delivery board only</li>
          </ul>
        </div>
        <p className="text-[11px] text-ivory/40">
          Customer?{" "}
          <Link href="/login" className="underline hover:text-gold">
            Use the customer sign-in
          </Link>
          .
        </p>
      </div>

      <div className="flex items-center justify-center bg-ivory p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ash">
            <ShieldCheck className="h-4 w-4" aria-hidden /> Secure staff sign-in
          </div>
          {denied ? (
            <p className="mb-4 border-2 border-red-700 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-800" role="alert">
              That account does not have staff access. Ask the owner to add a role for you.
            </p>
          ) : null}
          <div className="border-2 border-ink bg-white/70 p-5 shadow-brutal-sm">
            <Suspense fallback={<div className="skeleton h-64 w-full" />}>
              <AuthForm mode="login" />
            </Suspense>
          </div>
          <p className="mt-4 text-[10.5px] leading-relaxed text-ash">
            First run? The owner account is created by <code className="border border-ink/20 px-1">npm run db:reset</code>; the
            credentials are written to <code className="border border-ink/20 px-1">.data/owner-credentials.txt</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
