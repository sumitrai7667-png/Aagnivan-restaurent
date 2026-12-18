import { all, get } from "@/lib/db";
import type { Settings } from "@/lib/settings";
import { ApiError } from "@/lib/http";

export type CartLineInput = {
  menuItemId: string;
  quantity: number;
  modifierOptionIds?: string[];
  notes?: string;
};

export type PricedModifier = { id: string; name: string; pricePaise: number };

export type PricedLine = {
  menuItemId: string;
  slug: string;
  name: string;
  foodType: "veg" | "non_veg" | "egg";
  imageUrl: string;
  basePricePaise: number;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  modifiers: PricedModifier[];
  notes: string;
  isDemo: boolean;
};

export class CartError extends ApiError {}

/**
 * Authoritative cart pricing. The browser never sends prices — only item ids,
 * quantities and modifier ids — so a tampered client cannot change the bill.
 */
export function priceCart(rawLines: CartLineInput[]): { items: PricedLine[]; subtotalPaise: number } {
  if (!Array.isArray(rawLines) || rawLines.length === 0) {
    throw new CartError(400, "Your cart is empty.", "empty_cart");
  }
  if (rawLines.length > 50) {
    throw new CartError(400, "Too many different items in one order.", "cart_too_large");
  }

  const items: PricedLine[] = [];
  for (const line of rawLines) {
    const quantity = Math.floor(Number(line.quantity));
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 30) {
      throw new CartError(400, "Item quantity must be between 1 and 30.", "invalid_quantity");
    }
    const item = get<{
      id: string;
      slug: string;
      name_en: string;
      price_paise: number;
      image_url: string;
      food_type: "veg" | "non_veg" | "egg";
      is_available: number;
      is_archived: number;
      is_demo: number;
    }>(
      `SELECT id, slug, name_en, price_paise, image_url, food_type, is_available, is_archived, is_demo
       FROM menu_items WHERE id = ?`,
      [line.menuItemId]
    );
    if (!item || item.is_archived) {
      throw new CartError(400, "One of the items is no longer on the menu.", "item_missing");
    }
    if (!item.is_available) {
      throw new CartError(409, `${item.name_en} is currently unavailable. Please remove it to continue.`, "item_unavailable");
    }

    const optionIds = Array.from(new Set((line.modifierOptionIds ?? []).filter(Boolean))).slice(0, 20);
    let modifiers: PricedModifier[] = [];
    if (optionIds.length) {
      const placeholders = optionIds.map(() => "?").join(",");
      const rows = all<{ id: string; name_en: string; price_paise: number; menu_item_id: string | null; category_id: string | null }>(
        `SELECT o.id, o.name_en, o.price_paise, m.menu_item_id, m.category_id
         FROM modifier_options o JOIN menu_modifiers m ON m.id = o.modifier_id
         WHERE o.id IN (${placeholders}) AND o.is_available = 1`,
        optionIds
      );
      if (rows.length !== optionIds.length) {
        throw new CartError(400, "One of the selected options is unavailable.", "modifier_unavailable");
      }
      const itemRow = get<{ category_id: string }>(`SELECT category_id FROM menu_items WHERE id = ?`, [item.id]);
      const valid = rows.every(
        (r) => (r.menu_item_id && r.menu_item_id === item.id) || (r.category_id && r.category_id === itemRow?.category_id)
      );
      if (!valid) throw new CartError(400, "An option does not belong to that item.", "modifier_mismatch");
      modifiers = rows.map((r) => ({ id: r.id, name: r.name_en, pricePaise: r.price_paise }));
    }

    const unit = item.price_paise + modifiers.reduce((sum, m) => sum + m.pricePaise, 0);
    items.push({
      menuItemId: item.id,
      slug: item.slug,
      name: item.name_en,
      foodType: item.food_type,
      imageUrl: item.image_url,
      basePricePaise: item.price_paise,
      unitPricePaise: unit,
      quantity,
      lineTotalPaise: unit * quantity,
      modifiers,
      notes: (line.notes ?? "").slice(0, 300),
      isDemo: item.is_demo === 1,
    });
  }

  const subtotalPaise = items.reduce((sum, i) => sum + i.lineTotalPaise, 0);
  return { items, subtotalPaise };
}

export type Totals = {
  subtotalPaise: number;
  discountPaise: number;
  serviceChargePaise: number;
  packagingPaise: number;
  taxPaise: number;
  deliveryFeePaise: number;
  totalPaise: number;
};

export type TotalsInput = {
  subtotalPaise: number;
  discountPaise?: number;
  fulfilment: "delivery" | "pickup" | "dinein";
  deliveryFeePaise?: number;
  gstinConfigured?: boolean;
};

/**
 * Single source of truth for every rupee. Tax is charged on the discounted food
 * value, delivery and packaging are not taxed unless the owner sets a service
 * charge. Rounding is half-up on paise so the printed bill always reconciles.
 */
export function computeTotals(input: TotalsInput, settings: Settings): Totals {
  const subtotal = Math.max(0, Math.round(input.subtotalPaise));
  const discount = Math.min(Math.max(0, Math.round(input.discountPaise ?? 0)), subtotal);
  const netFood = subtotal - discount;

  const serviceCharge =
    settings.service_charge_percent > 0 ? Math.round((netFood * settings.service_charge_percent) / 100) : 0;

  const packaging =
    input.fulfilment === "dinein" ? 0 : Math.max(0, Math.round(settings.packaging_charge_paise || 0));

  const tax = settings.tax_percent > 0 ? Math.round(((netFood + serviceCharge) * settings.tax_percent) / 100) : 0;

  const deliveryFee = input.fulfilment === "delivery" ? Math.max(0, Math.round(input.deliveryFeePaise ?? 0)) : 0;

  const total = netFood + serviceCharge + packaging + tax + deliveryFee;

  return {
    subtotalPaise: subtotal,
    discountPaise: discount,
    serviceChargePaise: serviceCharge,
    packagingPaise: packaging,
    taxPaise: tax,
    deliveryFeePaise: deliveryFee,
    totalPaise: total,
  };
}

export function resolveDeliveryZone(pincode: string, requireActive = true) {
  const zones = all<{
    id: string;
    name: string;
    pincode_prefix: string;
    charge_paise: number;
    min_order_paise: number;
    eta_minutes: number;
    is_demo: number;
  }>(`SELECT * FROM delivery_zones WHERE is_active = 1 ORDER BY length(pincode_prefix) DESC`);

  const pin = (pincode || "").trim();
  const direct = zones.find((z) => z.pincode_prefix && pin.startsWith(z.pincode_prefix));
  if (direct) return direct;
  const fallback = zones.find((z) => !z.pincode_prefix);
  if (fallback) return fallback;
  if (requireActive) return null;
  return null;
}
