/**
 * Makes the live menu exactly the 31-dish owner catalogue
 * (scripts/menu-grill-catalogue.mjs):
 *
 *   · removes every menu item that is not one of the 31 catalogue dishes
 *   · removes categories that no longer hold any dish
 *   · keeps only the three catalogue sections (Grill & Starter's, Soups, Desserts)
 *   · re-orders categories and dishes to match the catalogue
 *
 * Past orders keep their line snapshots (order_items.menu_item_id is set to NULL
 * by the schema's ON DELETE SET NULL), so order history stays intact.
 *
 * Usage: node scripts/prune-menu-to-catalogue.mjs
 */
import crypto from "node:crypto";
import path from "node:path";
import Database from "better-sqlite3";
import { DISH_GROUPS, DISHES } from "./menu-grill-catalogue.mjs";

const db = new Database(process.env.DATABASE_PATH || path.join(".data", "agnivaan.db"));
db.pragma("foreign_keys = ON");

const slugify = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const newId = () => crypto.randomUUID();

const CATEGORY_META = {
  "Agnivaan Grill & Starter's": {
    hi: "अग्निवान ग्रिल एंड स्टार्टर्स",
    desc: "Charcoal-grilled starters, kebabs and tandoor plates.",
    order: 1,
  },
  Soups: { hi: "सूप", desc: "Hot soups to start the meal.", order: 2 },
  Desserts: { hi: "मिठाई", desc: "Indian sweets and ice cream.", order: 3 },
};

const catalogueSlugs = new Set(DISHES.map((dish) => dish.slug));

const prune = db.transaction(() => {
  // 1. Categories used by the catalogue (create if a section is missing).
  const categoryIdByName = new Map();
  for (const group of DISH_GROUPS) {
    const name = group.category;
    if (categoryIdByName.has(name)) continue;
    const meta = CATEGORY_META[name] ?? { hi: "", desc: "", order: categoryIdByName.size + 1 };
    const slug = slugify(name);
    const row = db.prepare("SELECT id FROM menu_categories WHERE slug = ? OR name_en = ?").get(slug, name);
    const id = row?.id ?? newId();
    if (row) {
      db.prepare(
        `UPDATE menu_categories
            SET name_en = ?, name_hi = ?, description_en = ?, sort_order = ?, is_active = 1, is_demo = 0,
                updated_at = datetime('now')
          WHERE id = ?`,
      ).run(name, meta.hi, meta.desc, meta.order, id);
    } else {
      db.prepare(
        `INSERT INTO menu_categories (id, slug, name_en, name_hi, description_en, sort_order, is_active, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, 1, 0)`,
      ).run(id, slug, name, meta.hi, meta.desc, meta.order);
    }
    categoryIdByName.set(name, id);
  }

  // 2. Upsert the 31 catalogue dishes in catalogue order.
  const orderByCategory = new Map();
  for (const dish of DISHES) {
    const categoryId = categoryIdByName.get(dish.category);
    const sortOrder = (orderByCategory.get(dish.category) ?? 0) + 1;
    orderByCategory.set(dish.category, sortOrder);
    const baseRupees = typeof dish.halfPriceRupees === "number" ? dish.halfPriceRupees : dish.priceRupees;
    const row = db.prepare("SELECT id FROM menu_items WHERE slug = ?").get(dish.slug);
    if (row) {
      db.prepare(
        `UPDATE menu_items
            SET category_id = ?, name_en = ?, price_paise = ?, image_url = ?, food_type = ?,
                is_available = 1, is_archived = 0, sort_order = ?, is_demo = 0,
                updated_at = datetime('now')
          WHERE id = ?`,
      ).run(
        categoryId,
        dish.name,
        Math.round(Number(baseRupees) * 100),
        dish.serveImage,
        dish.foodType,
        sortOrder,
        row.id,
      );
    } else {
      const { spice, prep } = { spice: 1, prep: 20 };
      db.prepare(
        `INSERT INTO menu_items
           (id, category_id, slug, name_en, name_hi, description_en, price_paise, image_url,
            food_type, spice_level, prep_time_minutes, is_available, is_featured, sort_order, is_demo)
         VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, 1, 0, ?, 0)`,
      ).run(
        newId(),
        categoryId,
        dish.slug,
        dish.name,
        dish.description,
        Math.round(Number(baseRupees) * 100),
        dish.serveImage,
        dish.foodType,
        spice,
        prep,
        sortOrder,
      );
    }
  }

  // 3. Remove everything outside the catalogue.
  const existing = db.prepare("SELECT id, slug FROM menu_items").all();
  const removeItem = db.prepare("DELETE FROM menu_items WHERE id = ?");
  let removedItems = 0;
  for (const row of existing) {
    if (catalogueSlugs.has(row.slug)) continue;
    removeItem.run(row.id);
    removedItems++;
  }

  // 4. Remove categories left empty (and any old category not in the catalogue).
  const keepCategoryIds = new Set(categoryIdByName.values());
  const cats = db.prepare("SELECT id, name_en FROM menu_categories").all();
  const removeCat = db.prepare("DELETE FROM menu_categories WHERE id = ?");
  let removedCategories = 0;
  for (const cat of cats) {
    if (keepCategoryIds.has(cat.id)) continue;
    const { c } = db.prepare("SELECT COUNT(*) AS c FROM menu_items WHERE category_id = ?").get(cat.id);
    if (c > 0) throw new Error(`category "${cat.name_en}" still has ${c} items; refusing to delete`);
    removeCat.run(cat.id);
    removedCategories++;
  }

  return { removedItems, removedCategories };
});

const result = prune();
const total = db.prepare("SELECT COUNT(*) AS c FROM menu_items").get().c;
const cats = db.prepare("SELECT name_en, sort_order FROM menu_categories ORDER BY sort_order").all();
console.log(`removed ${result.removedItems} old dishes and ${result.removedCategories} old categories`);
console.log(`menu now: ${total} dishes in ${cats.length} sections (${cats.map((c) => c.name_en).join(", ")})`);
db.close();
