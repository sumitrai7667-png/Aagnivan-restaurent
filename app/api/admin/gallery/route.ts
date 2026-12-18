import { z } from "zod";
import { all, get, newId, run } from "@/lib/db";
import { ApiError, assertSameOrigin, handleError, jsonOk } from "@/lib/http";
import { requireAdminApi } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

const imageHostAllowList = [/^https:\/\//i, /^\/images\//];

const addSchema = z.object({
  url: z.string().trim().min(5).max(500),
  captionEn: z.string().trim().max(140).optional(),
  captionHi: z.string().trim().max(140).optional(),
  category: z.enum(["food", "interior", "grill", "dining", "other"]).optional(),
});

/** Accepts only https URLs or site-relative /images paths — no javascript: etc. */
function assertSafeUrl(url: string) {
  if (!imageHostAllowList.some((re) => re.test(url))) {
    throw new ApiError(422, "Use an https:// image URL or an /images/ path.", "invalid_url", { url: "Invalid image URL" });
  }
  if (/["'<>]/.test(url)) throw new ApiError(422, "That URL contains invalid characters.", "invalid_url");
}

export async function GET(req: Request) {
  try {
    await requireAdminApi(req, "settings.manage");
    return jsonOk({ images: all(`SELECT * FROM gallery_images ORDER BY sort_order ASC`) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "settings.manage");
    const input = addSchema.parse(await req.json().catch(() => ({})));
    assertSafeUrl(input.url);
    const count = get<{ c: number }>(`SELECT COUNT(*) AS c FROM gallery_images`)?.c ?? 0;
    if (count >= 40) throw new ApiError(409, "The gallery is limited to 40 images.", "gallery_full");
    const id = newId();
    run(
      `INSERT INTO gallery_images (id, url, caption_en, caption_hi, category, sort_order, is_active, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0)`,
      [id, input.url, input.captionEn ?? "", input.captionHi ?? "", input.category ?? "food", count]
    );
    return jsonOk({ id });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    await requireAdminApi(req, "settings.manage");
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "Image id is required.", "bad_request");
    run(`DELETE FROM gallery_images WHERE id = ?`, [id]);
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
