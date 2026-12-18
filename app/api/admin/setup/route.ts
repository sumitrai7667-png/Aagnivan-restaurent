import { z } from "zod";
import { get, run, tx } from "@/lib/db";
import { ApiError, assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { getSettings, updateSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const schema = z.object({ action: z.enum(["purge_demo", "go_live", "back_to_demo"]) });

const DEMO_TABLES = [
  "menu_items",
  "menu_categories",
  "dining_tables",
  "gallery_images",
  "highlights",
  "delivery_zones",
  "coupons",
  "reviews",
];

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "settings.manage");
    const { action } = schema.parse(await req.json().catch(() => ({})));

    if (action === "purge_demo") {
      const removed: Record<string, number> = {};
      tx(() => {
        // Order matters: children first (foreign keys).
        run(`DELETE FROM modifier_options WHERE modifier_id IN (SELECT id FROM menu_modifiers WHERE menu_item_id IN (SELECT id FROM menu_items WHERE is_demo = 1))`);
        run(`DELETE FROM menu_modifiers WHERE menu_item_id IN (SELECT id FROM menu_items WHERE is_demo = 1)`);
        run(`DELETE FROM order_items WHERE menu_item_id IS NOT NULL AND menu_item_id IN (SELECT id FROM menu_items WHERE is_demo = 1)`);
        run(`DELETE FROM menu_items WHERE is_demo = 1`);
        for (const table of DEMO_TABLES) {
          if (table === "menu_items") continue;
          const result = run(`DELETE FROM ${table} WHERE is_demo = 1`);
          removed[table] = result.changes;
        }
        run(`DELETE FROM menu_categories WHERE is_demo = 1 AND id NOT IN (SELECT DISTINCT category_id FROM menu_items)`);
        run(`UPDATE reservation_tables SET table_id = NULL WHERE table_id NOT IN (SELECT id FROM dining_tables)`);
        void 0;
      });
      updateSettings({ demo_mode: 0 });
      audit({ actorId: user.id, actorLabel: user.full_name, action: "setup.purge_demo", entity: "settings", meta: removed });
      return jsonOk({ purged: true, removed });
    }

    if (action === "back_to_demo") {
      updateSettings({ demo_mode: 1, setup_complete: 0 });
      return jsonOk({ demoMode: true });
    }

    // go_live: refuse while demo content or required configuration is missing.
    const demoCount = get<{ c: number }>(`SELECT COUNT(*) AS c FROM menu_items WHERE is_demo = 1`)?.c ?? 0;
    if (demoCount > 0) {
      throw new ApiError(409, `Remove the ${demoCount} demo dish(es) before going live.`, "demo_data_present");
    }
    const settings = getSettings();
    const blockers: string[] = [];
    if (!settings.legal_name && !settings.brand_name) blockers.push("Restaurant name");
    if (!settings.phone_primary) blockers.push("Verified phone number");
    if (!settings.email) blockers.push("Restaurant e-mail");
    if (settings.tax_percent <= 0) blockers.push("Tax rate (0% means no tax is charged)");
    const realItems = get<{ c: number }>(`SELECT COUNT(*) AS c FROM menu_items WHERE is_demo = 0 AND is_archived = 0`)?.c ?? 0;
    if (realItems < 1) blockers.push("At least one real menu item");
    if (blockers.length) {
      throw new ApiError(409, `Before going live, add: ${blockers.join(", ")}.`, "setup_incomplete", {
        form: blockers.join(", "),
      });
    }

    updateSettings({ demo_mode: 0, setup_complete: 1 });
    audit({ actorId: user.id, actorLabel: user.full_name, action: "setup.go_live", entity: "settings" });
    return jsonOk({ live: true });
  } catch (error) {
    return handleError(error);
  }
}
