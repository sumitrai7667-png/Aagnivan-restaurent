import { z } from "zod";
import { ApiError, assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { all, get, newId, nowIso, run } from "@/lib/db";
import { menuItemSchema } from "@/lib/validation/schemas";
import { slugify, toPaise } from "@/lib/utils";

export const dynamic = "force-dynamic";

function uniqueSlug(base: string, ignoreId?: string) {
  let slug = slugify(base) || `dish-${Date.now().toString().slice(-5)}`;
  let n = 1;
  while (
    get<{ id: string }>(`SELECT id FROM menu_items WHERE slug = ? AND id <> ?`, [slug, ignoreId ?? ""])
  ) {
    slug = `${slugify(base)}-${++n}`;
  }
  return slug;
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "menu.manage");
    const input = menuItemSchema.parse(await req.json().catch(() => ({})));
    if (!get<{ id: string }>(`SELECT id FROM menu_categories WHERE id = ?`, [input.categoryId])) {
      throw new ApiError(404, "That category no longer exists.", "category_missing");
    }

    const id = newId();
    run(
      `INSERT INTO menu_items (id, category_id, slug, name_en, name_hi, description_en, description_hi, price_paise,
        image_url, food_type, spice_level, prep_time_minutes, is_available, is_featured, is_combo, sort_order,
        is_demo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        id,
        input.categoryId,
        uniqueSlug(input.nameEn),
        input.nameEn,
        input.nameHi ?? "",
        input.descriptionEn ?? "",
        input.descriptionHi ?? "",
        toPaise(input.priceRupees),
        input.imageUrl ?? "",
        input.foodType,
        input.spiceLevel ?? 1,
        input.prepTimeMinutes ?? 20,
        input.isAvailable === false ? 0 : 1,
        input.isFeatured ? 1 : 0,
        input.isCombo ? 1 : 0,
        get<{ c: number }>(`SELECT COUNT(*) AS c FROM menu_items`)?.c ?? 0,
        nowIso(),
        nowIso(),
      ]
    );
    audit({ actorId: user.id, actorLabel: user.full_name, action: "menu.create", entity: "menu_items", entityId: id, meta: { name: input.nameEn } });
    return jsonOk({ id });
  } catch (error) {
    return handleError(error);
  }
}

const patchSchema = z.object({
  id: z.string().min(10),
  nameEn: z.string().trim().min(2).max(120).optional(),
  nameHi: z.string().trim().max(120).optional(),
  descriptionEn: z.string().trim().max(600).optional(),
  descriptionHi: z.string().trim().max(600).optional(),
  categoryId: z.string().min(10).optional(),
  priceRupees: z.coerce.number().min(0).max(100000).optional(),
  foodType: z.enum(["veg", "non_veg", "egg"]).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  prepTimeMinutes: z.coerce.number().int().min(0).max(240).optional(),
  spiceLevel: z.coerce.number().int().min(0).max(3).optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isCombo: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "menu.manage");
    const input = patchSchema.parse(await req.json().catch(() => ({})));
    const existing = get<{ id: string }>(`SELECT id FROM menu_items WHERE id = ?`, [input.id]);
    if (!existing) throw new ApiError(404, "Dish not found.", "not_found");

    const map: Record<string, string> = {
      nameEn: "name_en",
      nameHi: "name_hi",
      descriptionEn: "description_en",
      descriptionHi: "description_hi",
      categoryId: "category_id",
      foodType: "food_type",
      imageUrl: "image_url",
      prepTimeMinutes: "prep_time_minutes",
      spiceLevel: "spice_level",
      isAvailable: "is_available",
      isFeatured: "is_featured",
      isCombo: "is_combo",
      isArchived: "is_archived",
    };
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const [key, column] of Object.entries(map)) {
      const value = (input as Record<string, unknown>)[key];
      if (value === undefined) continue;
      sets.push(`${column} = ?`);
      params.push(typeof value === "boolean" ? (value ? 1 : 0) : value);
    }
    if (input.priceRupees !== undefined) {
      sets.push("price_paise = ?");
      params.push(toPaise(input.priceRupees));
    }
    if (input.nameEn) {
      sets.push("slug = ?");
      params.push(uniqueSlug(input.nameEn, input.id));
    }
    if (!sets.length) return jsonOk({ updated: false });
    run(`UPDATE menu_items SET ${sets.join(", ")}, updated_at = ? WHERE id = ?`, [...params, nowIso(), input.id]);
    audit({ actorId: user.id, actorLabel: user.full_name, action: "menu.update", entity: "menu_items", entityId: input.id, meta: input as Record<string, unknown> });
    return jsonOk({ updated: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "menu.manage");
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    const hard = url.searchParams.get("hard") === "1";
    if (!id) throw new ApiError(400, "Dish id is required.", "bad_request");

    if (hard) {
      const used = get<{ c: number }>(`SELECT COUNT(*) AS c FROM order_items WHERE menu_item_id = ?`, [id])?.c ?? 0;
      if (used > 0) {
        run(`UPDATE menu_items SET is_archived = 1, is_available = 0, updated_at = ? WHERE id = ?`, [nowIso(), id]);
        return jsonOk({ archived: true, reason: "Dish appears in past orders, so it was archived instead of deleted." });
      }
      run(`DELETE FROM menu_items WHERE id = ?`, [id]);
    } else {
      run(`UPDATE menu_items SET is_archived = 1, is_available = 0, updated_at = ? WHERE id = ?`, [nowIso(), id]);
    }
    audit({ actorId: user.id, actorLabel: user.full_name, action: hard ? "menu.delete" : "menu.archive", entity: "menu_items", entityId: id });
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function GET(req: Request) {
  try {
    await requireAdminApi(req, "menu.manage");
    const rows = all(
      `SELECT i.*, c.name_en AS category_name FROM menu_items i JOIN menu_categories c ON c.id = i.category_id
       ORDER BY c.sort_order, i.sort_order`
    );
    return jsonOk({ items: rows });
  } catch (error) {
    return handleError(error);
  }
}
