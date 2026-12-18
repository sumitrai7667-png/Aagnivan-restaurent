import { z } from "zod";
import { ApiError, assertSameOrigin, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";
import { all, get, newId, run } from "@/lib/db";
import { toPaise } from "@/lib/utils";

export const dynamic = "force-dynamic";

const groupSchema = z.object({
  menuItemId: z.string().min(10),
  nameEn: z.string().trim().min(2, "Enter an option group name").max(80),
  nameHi: z.string().trim().max(80).optional(),
  isRequired: z.boolean().optional(),
  maxSelect: z.coerce.number().int().min(1).max(10).optional(),
});

const optionSchema = z.object({
  modifierId: z.string().min(10),
  nameEn: z.string().trim().min(1, "Enter an option name").max(80),
  priceRupees: z.coerce.number().min(0).max(10000).optional(),
  isDefault: z.boolean().optional(),
});

export async function GET(req: Request) {
  try {
    await requireAdminApi(req, "menu.manage");
    const itemId = new URL(req.url).searchParams.get("menuItemId");
    if (!itemId) throw new ApiError(400, "menuItemId is required.", "bad_request");
    const groups = all<{ id: string; name_en: string; is_required: number; max_select: number }>(
      `SELECT id, name_en, is_required, max_select FROM menu_modifiers WHERE menu_item_id = ? ORDER BY sort_order`,
      [itemId]
    );
    return jsonOk({
      groups: groups.map((g) => ({
        ...g,
        options: all<{ id: string; name_en: string; price_paise: number; is_default: number }>(
          `SELECT id, name_en, price_paise, is_default FROM modifier_options WHERE modifier_id = ? ORDER BY sort_order`,
          [g.id]
        ),
      })),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireAdminApi(req, "menu.manage");
    const type = new URL(req.url).searchParams.get("type");

    if (type === "option") {
      const input = optionSchema.parse(await req.json().catch(() => ({})));
      if (!get<{ id: string }>(`SELECT id FROM menu_modifiers WHERE id = ?`, [input.modifierId])) {
        throw new ApiError(404, "Option group not found.", "not_found");
      }
      const id = newId();
      run(
        `INSERT INTO modifier_options (id, modifier_id, name_en, price_paise, is_default, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, input.modifierId, input.nameEn, toPaise(input.priceRupees ?? 0), input.isDefault ? 1 : 0, 99]
      );
      return jsonOk({ id, actor: user.id });
    }

    const input = groupSchema.parse(await req.json().catch(() => ({})));
    const id = newId();
    run(
      `INSERT INTO menu_modifiers (id, menu_item_id, name_en, name_hi, is_required, min_select, max_select, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 99)`,
      [id, input.menuItemId, input.nameEn, input.nameHi ?? "", input.isRequired ? 1 : 0, input.isRequired ? 1 : 0, input.maxSelect ?? 1]
    );
    return jsonOk({ id });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "menu.manage");
    const url = new URL(req.url);
    const groupId = url.searchParams.get("groupId");
    const optionId = url.searchParams.get("optionId");
    if (optionId) {
      run(`DELETE FROM modifier_options WHERE id = ?`, [optionId]);
      return jsonOk({ deleted: "option" });
    }
    if (groupId) {
      run(`DELETE FROM menu_modifiers WHERE id = ?`, [groupId]);
      return jsonOk({ deleted: "group" });
    }
    throw new ApiError(400, "groupId or optionId is required.", "bad_request");
  } catch (error) {
    return handleError(error);
  }
}
