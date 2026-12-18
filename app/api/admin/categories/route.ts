import { z } from "zod";
import { ApiError, assertSameOrigin, audit, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { get, newId, nowIso, run } from "@/lib/db";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  nameEn: z.string().trim().min(2, "Enter a category name").max(80),
  nameHi: z.string().trim().max(80).optional(),
  descriptionEn: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "menu.manage");
    const input = createSchema.parse(await req.json().catch(() => ({})));
    let slug = slugify(input.nameEn);
    let n = 1;
    while (get<{ id: string }>(`SELECT id FROM menu_categories WHERE slug = ?`, [slug])) slug = `${slugify(input.nameEn)}-${++n}`;

    const id = newId();
    run(
      `INSERT INTO menu_categories (id, slug, name_en, name_hi, description_en, sort_order, is_active, is_demo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?)`,
      [id, slug, input.nameEn, input.nameHi ?? "", input.descriptionEn ?? "", input.sortOrder ?? 99, nowIso(), nowIso()]
    );
    audit({ actorId: user.id, actorLabel: user.full_name, action: "category.create", entity: "menu_categories", entityId: id });
    return jsonOk({ id, slug });
  } catch (error) {
    return handleError(error);
  }
}

const patchSchema = z.object({
  id: z.string().min(10),
  nameEn: z.string().trim().min(2).max(80).optional(),
  nameHi: z.string().trim().max(80).optional(),
  descriptionEn: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "menu.manage");
    const input = patchSchema.parse(await req.json().catch(() => ({})));
    const map: Record<string, string> = { nameEn: "name_en", nameHi: "name_hi", descriptionEn: "description_en", sortOrder: "sort_order", isActive: "is_active" };
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const [key, column] of Object.entries(map)) {
      const value = (input as Record<string, unknown>)[key];
      if (value === undefined) continue;
      sets.push(`${column} = ?`);
      params.push(typeof value === "boolean" ? (value ? 1 : 0) : value);
    }
    if (!sets.length) return jsonOk({ updated: false });
    run(`UPDATE menu_categories SET ${sets.join(", ")}, updated_at = ? WHERE id = ?`, [...params, nowIso(), input.id]);
    audit({ actorId: user.id, actorLabel: user.full_name, action: "category.update", entity: "menu_categories", entityId: input.id });
    return jsonOk({ updated: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "menu.manage");
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Category id is required.", "bad_request");
    const items = get<{ c: number }>(`SELECT COUNT(*) AS c FROM menu_items WHERE category_id = ? AND is_archived = 0`, [id])?.c ?? 0;
    if (items > 0) {
      throw new ApiError(409, `Move or archive the ${items} dish(es) in this category first.`, "category_not_empty");
    }
    run(`DELETE FROM menu_categories WHERE id = ?`, [id]);
    audit({ actorId: user.id, actorLabel: user.full_name, action: "category.delete", entity: "menu_categories", entityId: id });
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
