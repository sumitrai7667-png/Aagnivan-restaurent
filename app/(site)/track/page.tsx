import type { Metadata } from "next";
import { TrackForm } from "@/components/orders/track-form";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Track an order or reservation",
  description: "Look up your Agnivaan Grill House order or table reservation with your order number and mobile number.",
  robots: { index: false, follow: true },
};

export default function TrackPage() {
  const s = getSettings();
  return (
    <section className="bg-ivory">
      <div className="shell grid gap-10 py-10 sm:py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="eyebrow">Track</p>
          <h1 className="mt-3 display text-display-md">Where is my order?</h1>
          <p className="mt-5 max-w-md text-[14px] leading-relaxed text-charcoal/75">
            Enter the order number from your confirmation and the mobile number you used. We will open the live status page — no
            account needed. The same lookup works for table reservations.
          </p>
          <ul className="mt-6 space-y-2 text-[12.5px] leading-relaxed text-charcoal/70">
            <li>· Keep the tracking link you received after ordering — it is the fastest way back.</li>
            <li>· Reservations use a reference beginning with AGH-R.</li>
            <li>
              · Need a person?{" "}
              {s.phone_primary ? (
                <a href={`tel:${s.phone_primary.replace(/\s/g, "")}`} className="underline">
                  Call {s.phone_primary}
                </a>
              ) : (
                "Call the restaurant"
              )}
              .
            </li>
          </ul>
        </div>
        <TrackForm />
      </div>
    </section>
  );
}
