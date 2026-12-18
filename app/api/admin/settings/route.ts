import { z } from "zod";
import { assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { updateSettings } from "@/lib/settings";
import { toPaise } from "@/lib/utils";

export const dynamic = "force-dynamic";

const text = (max = 300) => z.string().trim().max(max).optional();
const flag = z.union([z.boolean(), z.literal(0), z.literal(1)]).optional();

const schema = z.object({
  legal_name: text(160),
  brand_name: text(120),
  cuisine_label: text(120),
  tagline_en: text(200),
  tagline_hi: text(200),
  hero_headline_en: text(200),
  hero_headline_hi: text(200),
  hero_sub_en: text(400),
  hero_sub_hi: text(400),
  about_en: text(2000),
  about_hi: text(2000),
  phone_primary: text(30),
  phone_secondary: text(30),
  whatsapp_number: text(30),
  email: text(160),
  address_line1: text(200),
  address_line2: text(200),
  city: text(80),
  state: text(80),
  pincode: z.string().trim().regex(/^\d{0,6}$/, "PIN code must be 6 digits").optional(),
  maps_url: text(500),
  maps_embed_url: text(2000),
  instagram_url: text(300),
  facebook_url: text(300),
  google_review_url: text(300),
  logo_url: text(500),
  hero_image_url: text(500),
  about_image_url: text(500),
  tax_percent: z.coerce.number().min(0).max(40).optional(),
  tax_label: text(40),
  service_charge_percent: z.coerce.number().min(0).max(20).optional(),
  packaging_charge_rupees: z.coerce.number().min(0).max(5000).optional(),
  default_delivery_fee_rupees: z.coerce.number().min(0).max(5000).optional(),
  min_order_rupees: z.coerce.number().min(0).max(100000).optional(),
  delivery_enabled: flag,
  pickup_enabled: flag,
  dinein_enabled: flag,
  cod_enabled: flag,
  online_payment_enabled: flag,
  is_accepting_orders: flag,
  reservation_enabled: flag,
  reservation_slot_minutes: z.coerce.number().int().min(15).max(240).optional(),
  reservation_duration_minutes: z.coerce.number().int().min(30).max(300).optional(),
  reservation_max_guests: z.coerce.number().int().min(1).max(60).optional(),
  reservation_advance_days: z.coerce.number().int().min(1).max(180).optional(),
  reservation_min_lead_minutes: z.coerce.number().int().min(0).max(1440).optional(),
  notify_email: text(160),
  notify_whatsapp: text(30),
  alert_on_new_order: flag,
  demo_mode: flag,
  setup_complete: flag,
  seo_title_en: text(200),
  seo_title_hi: text(200),
  seo_description_en: text(400),
  seo_description_hi: text(400),
  ga_measurement_id: text(40),
});

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "settings.manage");
    const input = schema.parse(await req.json().catch(() => ({})));

    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input)) {
      if (value === undefined) continue;
      if (key.endsWith("_rupees")) {
        patch[key.replace("_rupees", "_paise")] = toPaise(value as number);
        continue;
      }
      if (key === "pincode" && value === "") {
        patch[key] = "";
        continue;
      }
      if (typeof value === "boolean") {
        patch[key] = value ? 1 : 0;
        continue;
      }
      patch[key] = value;
    }

    updateSettings(patch);
    audit({ actorId: user.id, actorLabel: user.full_name, action: "settings.update", entity: "restaurant_settings", meta: { fields: Object.keys(patch) } });
    return jsonOk({ updated: true, fields: Object.keys(patch) });
  } catch (error) {
    return handleError(error);
  }
}
