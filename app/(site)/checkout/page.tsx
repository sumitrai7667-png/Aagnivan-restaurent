import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Confirm your details, choose delivery, pickup or dine-in, and pay securely.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ method?: string }>;
}) {
  const { method } = await searchParams;
  const initial = method === "delivery" || method === "pickup" || method === "dinein" ? method : undefined;

  return (
    <section className="bg-ivory">
      <div className="shell py-10 sm:py-14">
        <p className="eyebrow">Checkout step 2 of 3</p>
        <h1 className="mt-2 display text-display-sm">Almost there</h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-charcoal/70">
          Guest checkout works without an account. We only ask for what we need to cook, deliver and reach you about this order.
        </p>
        <div className="mt-8">
          <CheckoutForm initialMethod={initial} />
        </div>
      </div>
    </section>
  );
}
