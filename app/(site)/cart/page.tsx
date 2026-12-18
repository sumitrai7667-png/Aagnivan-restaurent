import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review the dishes in your Agnivaan Grill House order before checkout.",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <section className="bg-ivory">
      <div className="shell py-10 sm:py-14">
        <p className="eyebrow">Checkout step 1 of 3</p>
        <h1 className="mt-2 display text-display-sm">Your cart</h1>
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-charcoal/70">
          Prices are locked when you place the order — not when you added an item. If a dish becomes unavailable we will tell you
          before anything is charged.
        </p>
        <div className="mt-8">
          <CartView />
        </div>
      </div>
    </section>
  );
}
