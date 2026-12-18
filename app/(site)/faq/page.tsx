import type { Metadata } from "next";
import Link from "next/link";
import { Accordion } from "@/components/ui/accordion";
import { getSettings, onlinePaymentsAvailable } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "FAQ — ordering, delivery and reservations",
  description:
    "Answers about ordering online, delivery areas, payments, cancellations and table reservations at Agnivaan Grill House, Giridih.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  const s = getSettings();
  const online = onlinePaymentsAvailable(s);

  const items = [
    {
      q: "Do I need an account to order?",
      a: (
        <>
          No. Guest checkout works for delivery, pickup and dine-in. An account is only useful if you want saved addresses and a
          history of your orders.
        </>
      ),
    },
    {
      q: "Which payment methods can I use?",
      a: (
        <>
          {online
            ? "UPI, debit and credit cards, net banking and the other methods offered by our payment partner Razorpay."
            : "Online card/UPI payment is not switched on yet. You can pay at the restaurant or at pickup, and cash on delivery where the restaurant has enabled it."}
          {s.cod_enabled === 1 ? " Cash on delivery is available for delivery orders." : " Cash on delivery is currently switched off."}
        </>
      ),
    },
    {
      q: "Do you deliver to my area?",
      a: (
        <>
          {s.delivery_enabled
            ? "Delivery is available inside the delivery areas configured by the restaurant. Enter your PIN code at checkout and we will show the fee and the minimum order before you pay. If your PIN code is not covered, choose pickup or call us."
            : "Home delivery is not open online yet. Call the restaurant and the team will tell you whether delivery is possible for your address."}
        </>
      ),
    },
    {
      q: "How long does delivery take?",
      a: (
        <>
          Times depend on the kitchen queue, traffic and weather. The estimate for your area is shown at checkout once the restaurant
          has configured delivery. We do not quote a delivery time we cannot stand behind.
        </>
      ),
    },
    {
      q: "Can I cancel or get a refund?",
      a: (
        <>
          You can cancel from your order tracking page before the kitchen accepts the order. After that, cancellation is at the
          restaurant&apos;s discretion. Full details are in the{" "}
          <Link href="/refund-policy" className="underline underline-offset-2">
            cancellation and refund policy
          </Link>
          .
        </>
      ),
    },
    {
      q: "How does table booking work?",
      a: (
        <>
          {s.reservation_enabled
            ? `Pick a date and time. If the seats you need are free, the booking is confirmed instantly. If your party is larger than the free seating, the request goes to our team for approval — we never confirm more guests than the room can hold. Bookings open ${s.reservation_advance_days} days ahead for up to ${s.reservation_max_guests} guests.`
            : "Online booking is being configured. Please call the restaurant and we will hold a table for you."}
        </>
      ),
    },
    {
      q: "How do I order from my table?",
      a: (
        <>
          Scan the QR code on your table. It identifies your table automatically and sends the order to the kitchen. The code cannot
          be edited to order onto, or read, another table.
        </>
      ),
    },
    {
      q: "Do you handle allergies and special diets?",
      a: (
        <>
          Our kitchen prepares vegetarian and non-vegetarian food on the same premises, so cross-contact cannot be ruled out. Add your
          requirements in the order notes and speak to staff before eating. Jain, no-onion, no-garlic and low-spice requests are only
          promised when the restaurant confirms them.
        </>
      ),
    },
    {
      q: "Where exactly is the restaurant?",
      a: <>Barganda Chowk, Power House Road, Near SSVM, Giridih, Jharkhand 815301. The Contact page has the map and directions.</>,
    },
    {
      q: "How do I report a problem with an order?",
      a: (
        <>
          Call the restaurant with your order number, or open the order tracking link and use the contact details there. Report missing
          or incorrect items within 30 minutes of delivery.
        </>
      ),
    },
  ];

  return (
    <section className="bg-ivory">
      <div className="shell max-w-3xl py-10 sm:py-14">
        <p className="eyebrow">Help</p>
        <h1 className="mt-3 display text-display-sm">Questions, answered</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-charcoal/70">
          Written to match how this site actually behaves — no promises about delivery times, discounts or amenities that the
          restaurant has not confirmed.
        </p>
        <div className="mt-8">
          <Accordion items={items} />
        </div>
        <p className="mt-8 text-[12.5px] leading-relaxed text-charcoal/70">
          Still stuck?{" "}
          <Link href="/contact" className="underline underline-offset-2 hover:text-ember">
            Contact the restaurant
          </Link>
          {s.phone_primary ? (
            <>
              {" "}
              or call{" "}
              <a href={`tel:${s.phone_primary.replace(/\s/g, "")}`} className="underline underline-offset-2 hover:text-ember">
                {s.phone_primary}
              </a>
            </>
          ) : null}
          .
        </p>
      </div>
    </section>
  );
}
