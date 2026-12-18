import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { assertSameOrigin, clientIp, enforceRateLimit, handleError, jsonOk } from "@/lib/http";
import { computeTotals, priceCart, resolveDeliveryZone } from "@/lib/pricing";
import { validateCoupon } from "@/lib/coupons";
import { getSettings, onlinePaymentsAvailable } from "@/lib/settings";
import { cartLineSchema } from "@/lib/validation/schemas";

const schema = z.object({
  cart: z.array(cartLineSchema).max(50),
  fulfilment: z.enum(["delivery", "pickup", "dinein"]),
  couponCode: z.string().trim().max(32).optional(),
  pincode: z.string().trim().max(6).optional(),
  tableToken: z.string().max(80).optional(),
});

/**
 * Server-authoritative quote. The checkout page renders exactly these numbers,
 * and the order endpoint recomputes them again inside the order transaction.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    enforceRateLimit(`quote:${clientIp(req)}`, 60, 300);
    const body = await req.json().catch(() => ({}));
    const input = schema.parse(body);
    const settings = getSettings();
    const user = await getSessionUser();

    const issues: string[] = [];
    if (settings.is_accepting_orders !== 1) issues.push("Online ordering is currently paused. Please call the restaurant.");
    if (input.fulfilment === "delivery" && settings.delivery_enabled !== 1) issues.push("Home delivery is not available right now.");
    if (input.fulfilment === "pickup" && settings.pickup_enabled !== 1) issues.push("Pickup is not available right now.");
    if (input.fulfilment === "dinein" && settings.dinein_enabled !== 1) issues.push("QR table ordering is not available right now.");

    if (!input.cart.length) {
      return jsonOk({
        items: [],
        totals: computeTotals({ subtotalPaise: 0, fulfilment: input.fulfilment }, settings),
        coupon: null,
        couponError: null,
        zone: null,
        deliveryError: null,
        issues,
        paymentOptions: paymentOptionsFor(settings, input.fulfilment),
        minOrderPaise: settings.min_order_paise,
      });
    }

    const { items, subtotalPaise } = priceCart(input.cart);

    type Zone = { name: string; charge_paise: number; min_order_paise: number; eta_minutes: number; is_demo: number };
    let zone: Zone | null = null;
    let deliveryFee = 0;
    let deliveryError: string | null = null;
    if (input.fulfilment === "delivery") {
      if ((input.pincode ?? "").length === 6) {
        zone = resolveDeliveryZone(input.pincode!) as Zone | null;
        if (!zone) deliveryError = "We do not deliver to this PIN code yet. Choose pickup or call the restaurant.";
        else deliveryFee = zone.charge_paise;
      } else {
        deliveryError = "Enter your 6-digit PIN code to check delivery.";
      }
    }

    let discount = 0;
    let coupon: { code: string; description: string } | null = null;
    let couponError: string | null = null;
    if (input.couponCode) {
      try {
        const result = validateCoupon({
          code: input.couponCode,
          subtotalPaise,
          fulfilment: input.fulfilment,
          phone: user?.phone ?? undefined,
        });
        discount = result.discountPaise;
        coupon = { code: result.coupon.code, description: result.coupon.description_en };
      } catch (error: any) {
        couponError = error?.message ?? "This coupon cannot be applied.";
      }
    }

    const totals = computeTotals(
      { subtotalPaise, discountPaise: discount, fulfilment: input.fulfilment, deliveryFeePaise: deliveryFee },
      settings
    );

    const minOrder = Math.max(settings.min_order_paise, zone?.min_order_paise ?? 0);
    if (input.fulfilment === "delivery" && subtotalPaise < minOrder) {
      issues.push(`Minimum order for delivery is â‚¹${(minOrder / 100).toFixed(0)}.`);
    }

    return jsonOk({
      items: items.map((i) => ({
        menuItemId: i.menuItemId,
        name: i.name,
        foodType: i.foodType,
        quantity: i.quantity,
        unitPricePaise: i.unitPricePaise,
        lineTotalPaise: i.lineTotalPaise,
        modifiers: i.modifiers,
        notes: i.notes,
      })),
      totals,
      coupon,
      couponError,
      zone,
      deliveryError,
      issues,
      paymentOptions: paymentOptionsFor(settings, input.fulfilment),
      minOrderPaise: minOrder,
    });
  } catch (error) {
    return handleError(error);
  }
}

function paymentOptionsFor(settings: ReturnType<typeof getSettings>, fulfilment: "delivery" | "pickup" | "dinein") {
  return {
    razorpay: onlinePaymentsAvailable(settings),
    cod: fulfilment === "delivery" && settings.cod_enabled === 1,
    pay_at_restaurant: fulfilment === "dinein",
    pay_at_pickup: fulfilment === "pickup",
  };
}
