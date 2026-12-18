import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to track orders, save addresses and manage your table reservations.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  const s = getSettings();
  return (
    <section className="bg-ink text-ivory">
      <div className="shell grid min-h-[70vh] items-center gap-12 py-12 lg:grid-cols-2">
        <div>
          <p className="eyebrow-light">Your account</p>
          <h1 className="mt-3 display text-display-md">
            Welcome
            <br />
            back.
          </h1>
          <p className="mt-5 max-w-md text-[14.5px] leading-relaxed text-ivory/70">
            Sign in to see your orders, repeat a favourite, save delivery addresses and manage reservations at {s.brand_name}.
          </p>
          <ul className="mt-8 space-y-2 text-[13px] text-ivory/60">
            <li>· Track live order status</li>
            <li>· One-tap reorder and saved addresses</li>
            <li>· Reservation history and references</li>
          </ul>
          <p className="mt-8 text-[12px] text-ivory/50">
            Staff member? Sign in and you will be taken to the{" "}
            <Link href="/admin/login" className="underline underline-offset-2 hover:text-gold">
              admin dashboard
            </Link>
            .
          </p>
        </div>
        <div className="border-2 border-ink bg-ivory p-6 text-ink shadow-brutal sm:p-8">
          <Suspense fallback={<div className="skeleton h-72 w-full" />}>
            <AuthForm mode="login" />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
