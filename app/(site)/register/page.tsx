import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create an Agnivaan Grill House account to save addresses, track orders and book tables.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  const s = getSettings();
  return (
    <section className="bg-ivory">
      <div className="shell grid min-h-[70vh] items-center gap-12 py-12 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Join us</p>
          <h1 className="mt-3 display text-display-md">Make it yours.</h1>
          <p className="mt-5 max-w-md text-[14.5px] leading-relaxed text-charcoal/75">
            An account keeps your addresses, orders and reservations in one place at {s.brand_name}. It is optional — guest checkout
            is always available.
          </p>
          <div className="mt-8 border-2 border-ink bg-white/60 p-4 text-[12px] leading-relaxed text-charcoal/70">
            <p className="font-bold uppercase tracking-[0.1em] text-ink">What we store</p>
            <p className="mt-1.5">
              Name, mobile number, e-mail and a password hash. We never store card details. Read the{" "}
              <a href="/privacy" className="underline">
                privacy policy
              </a>
              .
            </p>
          </div>
        </div>
        <div className="border-2 border-ink bg-white/70 p-6 shadow-brutal sm:p-8">
          <Suspense fallback={<div className="skeleton h-96 w-full" />}>
            <AuthForm mode="register" />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
