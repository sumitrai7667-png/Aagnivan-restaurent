import { all, get } from "@/lib/db";
import type { MenuCardItem } from "@/components/menu/menu-item-card";

export type Category = {
  id: string;
  slug: string;
  name_en: string;
  name_hi: string;
  description_en: string;
  description_hi: string;
  sort_order: number;
  is_demo: number;
};

export function getCategories(includeInactive = false): Category[] {
  return all<Category>(
    `SELECT * FROM menu_categories ${includeInactive ? "" : "WHERE is_active = 1"} ORDER BY sort_order ASC, name_en ASC`
  );
}

export type MenuItemFull = MenuCardItem & {
  category_id: string;
  category_slug: string;
  category_name_en: string;
  name_hi: string;
  description_en: string;
  description_hi: string;
  prep_time_minutes: number;
  is_featured: number;
  sort_order: number;
};

const ITEM_SELECT = `
  SELECT i.*, c.slug AS category_slug, c.name_en AS category_name_en
  FROM menu_items i JOIN menu_categories c ON c.id = i.category_id
  WHERE i.is_archived = 0`;

export function getMenuItems(options: {
  categorySlug?: string;
  featured?: boolean;
  foodType?: "veg" | "non_veg" | "egg";
  search?: string;
  limit?: number;
  includeUnavailable?: boolean;
} = {}): MenuItemFull[] {
  const where: string[] = [];
  const params: unknown[] = [];
  if (options.categorySlug) {
    where.push(`c.slug = ?`);
    params.push(options.categorySlug);
  }
  if (options.featured) where.push(`i.is_featured = 1`);
  if (options.foodType) {
    where.push(`i.food_type = ?`);
    params.push(options.foodType);
  }
  if (options.search) {
    where.push(`(i.name_en LIKE ? OR i.description_en LIKE ? OR c.name_en LIKE ?)`);
    const like = `%${options.search}%`;
    params.push(like, like, like);
  }
  if (!options.includeUnavailable) where.push(`i.is_available = 1`);
  const sql = `${ITEM_SELECT} ${where.length ? "AND " + where.join(" AND ") : ""} ORDER BY i.sort_order ASC, i.name_en ASC LIMIT ?`;
  return all<MenuItemFull>(sql, [...params, options.limit ?? 200]);
}

export function getMenuItemBySlug(slug: string): MenuItemFull | undefined {
  return get<MenuItemFull>(`${ITEM_SELECT} AND i.slug = ?`, [slug]);
}

export type ModifierGroup = {
  id: string;
  name_en: string;
  name_hi: string;
  is_required: number;
  min_select: number;
  max_select: number;
  options: Array<{
    id: string;
    name_en: string;
    name_hi: string;
    price_paise: number;
    is_default: number;
    is_available: number;
  }>;
};

export function getModifiersForItem(itemId: string, categoryId: string): ModifierGroup[] {
  const groups = all<Omit<ModifierGroup, "options">>(
    `SELECT id, name_en, name_hi, is_required, min_select, max_select
     FROM menu_modifiers
     WHERE (menu_item_id = ? OR (menu_item_id IS NULL AND category_id = ?))
     ORDER BY sort_order ASC`,
    [itemId, categoryId]
  );
  return groups.map((g) => ({
    ...g,
    options: all<ModifierGroup["options"][number]>(
      `SELECT id, name_en, name_hi, price_paise, is_default, is_available
       FROM modifier_options WHERE modifier_id = ? ORDER BY sort_order ASC`,
      [g.id]
    ),
  }));
}

export function itemsWithRequiredModifiers(): Set<string> {
  const rows = all<{ menu_item_id: string | null; category_id: string | null }>(
    `SELECT menu_item_id, category_id FROM menu_modifiers WHERE is_required = 1`
  );
  const byCategory = new Set(rows.filter((r) => !r.menu_item_id && r.category_id).map((r) => r.category_id!));
  const set = new Set(rows.filter((r) => r.menu_item_id).map((r) => r.menu_item_id!));
  for (const item of all<{ id: string; category_id: string }>(`SELECT id, category_id FROM menu_items`)) {
    if (byCategory.has(item.category_id)) set.add(item.id);
  }
  return set;
}

export type GalleryImage = {
  id: string;
  url: string;
  caption_en: string;
  caption_hi: string;
  category: string;
  is_demo: number;
};

export function getGallery(limit = 24): GalleryImage[] {
  return all<GalleryImage>(
    `SELECT * FROM gallery_images WHERE is_active = 1 ORDER BY sort_order ASC LIMIT ?`,
    [limit]
  );
}

export type Highlight = {
  id: string;
  title_en: string;
  title_hi: string;
  body_en: string;
  body_hi: string;
  icon: string;
  is_demo: number;
};

export function getHighlights(): Highlight[] {
  return all<Highlight>(`SELECT * FROM highlights WHERE is_active = 1 ORDER BY sort_order ASC`);
}

export type Review = {
  id: string;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string;
  is_demo: number;
};

/** Only reviews a staff member has approved are ever shown publicly. */
export function getApprovedReviews(limit = 6): Review[] {
  return all<Review>(
    `SELECT id, customer_name, rating, comment, created_at, is_demo FROM reviews
     WHERE is_approved = 1 ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
}

export function getPolicy(slug: "privacy" | "terms" | "refund") {
  return get<{ slug: string; title_en: string; title_hi: string; body_en: string; body_hi: string; updated_at: string }>(
    `SELECT * FROM policies WHERE slug = ?`,
    [slug]
  );
}

export function getTableByToken(token: string) {
  return get<{ id: string; label: string; seats: number; zone: string; is_active: number }>(
    `SELECT id, label, seats, zone, is_active FROM dining_tables WHERE qr_token = ?`,
    [token]
  );
}

/**
 * Renders the limited markdown subset used by policy documents
 * (bold, paragraphs, bullet lists, numbered lists, headings).
 */
export function renderPolicyBody(body: string): string {
  const escape = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const inline = (s: string) =>
    escape(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.+?)`/g, "<code>$1</code>");

  const blocks = body.split(/\n{2,}/);
  return blocks
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      const lines = trimmed.split("\n");
      if (lines.every((l) => /^\s*[-•]\s+/.test(l))) {
        return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-•]\s+/, ""))}</li>`).join("")}</ul>`;
      }
      if (lines.every((l) => /^\s*\d+\.\s+/.test(l))) {
        return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+\.\s+/, ""))}</li>`).join("")}</ol>`;
      }
      const headingMatch = trimmed.match(/^(#{2,4})\s+(.*)$/);
      if (headingMatch) return `<h3>${inline(headingMatch[2])}</h3>`;
      return `<p>${inline(trimmed).replace(/\n/g, "<br/>")}</p>`;
    })
    .join("");
}
