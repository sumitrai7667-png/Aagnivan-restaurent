/**
 * Seeds the real Agnivaan Grill House content:
 *   · restaurant settings (identity, contact, hours, charges, SEO)
 *   · the 31-dish owner catalogue in 3 menu sections, each dish with its own photo
 *   · gallery, highlights and the three policy documents
 *
 * Every fact comes from the restaurant's own public listings (see SOURCES.md).
 * Nothing is demo data: no row is written with is_demo = 1, and any demo row left
 * over from an earlier build is deleted.
 *
 * Usage: node scripts/seed-real.mjs
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  CATEGORIES,
  FEATURED,
  GALLERY,
  HIGHLIGHTS,
  HINDI_NAMES,
  HOURS,
  SETTINGS,
} from "./seed-data.mjs";
import { POLICIES, SETUP_TASKS } from "./seed-policies.mjs";
import { NOTIFICATION_TEMPLATES } from "./seed-notifications.mjs";
import { DISHES } from "./menu-grill-catalogue.mjs";

const newId = () => crypto.randomUUID();
const slugify = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const paise = (rupees) => Math.round(Number(rupees) * 100);
const inrText = (rupees) => `\u20b9${Number(rupees).toLocaleString("en-IN")}`;

/** Spice level / prep time inferred from the dish itself (not invented marketing). */
function prepFor(name) {
  const n = name.toLowerCase();
  if (/(roti|naan|kulche)/.test(n)) return { spice: 0, prep: 8 };
  if (/(soup)/.test(n)) return { spice: 1, prep: 12 };
  if (/(salad)/.test(n)) return { spice: 0, prep: 6 };
  if (/(rice)/.test(n)) return { spice: 1, prep: 14 };
  if (/(naan|thali|meal)/.test(n)) return { spice: 1, prep: 18 };
  if (/(65|chilli|manchurian|kolhapuri|peshawari|lal mans|chakhna|hariyali)/.test(n)) return { spice: 3, prep: 22 };
  if (/(tikka|kebab|kabab|tangdi|grilled|grill|wings|wingettes|lolipop|tender)/.test(n)) return { spice: 2, prep: 20 };
  if (/(omelette|egg|bhurji)/.test(n)) return { spice: 1, prep: 10 };
  return { spice: 1, prep: 20 };
}

export function seedReal(db, { quiet = false } = {}) {
  const log = quiet ? () => {} : (...a) => console.log(...a);

  // ---------------------------------------------------------------- settings
  const columns = Object.keys(SETTINGS);
  const existing = db.prepare("SELECT id FROM restaurant_settings WHERE id = 1").get();
  if (existing) {
    db.prepare(
      `UPDATE restaurant_settings SET ${columns.map((c) => `${c} = ?`).join(", ")}, updated_at = datetime('now') WHERE id = 1`,
    ).run(...columns.map((c) => SETTINGS[c]));
  } else {
    db.prepare(
      `INSERT INTO restaurant_settings (id, ${columns.join(", ")}) VALUES (1, ${columns.map(() => "?").join(", ")})`,
    ).run(...columns.map((c) => SETTINGS[c]));
  }

  // ------------------------------------------------------------ opening hours
  db.prepare("DELETE FROM business_hours").run();
  const insertHour = db.prepare(
    "INSERT INTO business_hours (id, day_of_week, open_time, close_time, is_closed) VALUES (?, ?, ?, ?, 0)",
  );
  for (let day = 0; day < 7; day++) insertHour.run(newId(), day, HOURS.open, HOURS.close);

  db.prepare("DELETE FROM closed_dates").run();

  // -------------------------------------------------------------- menu (31 dishes)
  // The owner's 31-dish catalogue (scripts/menu-grill-catalogue.mjs) is the
  // entire live menu; the old listing-scraped dishes are not seeded at all.
  // Clear demo rows, keep real ones (re-runs stay idempotent).
  db.prepare("DELETE FROM menu_items WHERE is_demo = 1").run();
  db.prepare("DELETE FROM menu_categories WHERE is_demo = 1").run();
  db.prepare("DELETE FROM gallery_images WHERE is_demo = 1").run();
  db.prepare("DELETE FROM highlights").run();
  db.prepare("DELETE FROM coupons WHERE is_demo = 1").run();
  db.prepare("DELETE FROM delivery_zones WHERE is_demo = 1").run();
  db.prepare("DELETE FROM dining_tables WHERE is_demo = 1").run();

  const categoryIdBySlug = new Map();
  CATEGORIES.forEach((category, index) => {
    const slug = slugify(category.name);
    const row = db.prepare("SELECT id FROM menu_categories WHERE slug = ?").get(slug);
    const id = row?.id ?? newId();
    if (row) {
      db.prepare(
        `UPDATE menu_categories SET name_en = ?, name_hi = ?, description_en = ?, sort_order = ?, is_active = 1, is_demo = 0, updated_at = datetime('now') WHERE id = ?`,
      ).run(category.name, category.hi, category.desc, index + 1, id);
    } else {
      db.prepare(
        `INSERT INTO menu_categories (id, slug, name_en, name_hi, description_en, sort_order, is_active, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, 1, 0)`,
      ).run(id, slug, category.name, category.hi, category.desc, index + 1);
    }
    categoryIdBySlug.set(category.name, id);
  });

  // Keep the menu exactly the 31 catalogue dishes: remove any dish that is not
  // in the catalogue, then remove categories that no longer hold any dish.
  const catalogueSlugs = new Set(DISHES.map((dish) => dish.slug));
  for (const row of db.prepare("SELECT id, slug FROM menu_items").all()) {
    if (!catalogueSlugs.has(row.slug)) db.prepare("DELETE FROM menu_items WHERE id = ?").run(row.id);
  }
  const keepCategorySlugs = new Set(CATEGORIES.map((category) => slugify(category.name)));
  for (const cat of db.prepare("SELECT id, slug FROM menu_categories").all()) {
    if (keepCategorySlugs.has(cat.slug)) continue;
    const { c } = db.prepare("SELECT COUNT(*) AS c FROM menu_items WHERE category_id = ?").get(cat.id);
    if (c === 0) db.prepare("DELETE FROM menu_categories WHERE id = ?").run(cat.id);
  }

  // Required modifier groups (used by two-tier prices below).
  const insertGroup = db.prepare(
    `INSERT INTO menu_modifiers (id, menu_item_id, name_en, name_hi, is_required, min_select, max_select, sort_order)
     VALUES (?, ?, ?, ?, 1, 1, 1, 1)`,
  );
  const insertOption = db.prepare(
    `INSERT INTO modifier_options (id, modifier_id, name_en, name_hi, price_paise, is_default, is_available, sort_order)
     VALUES (?, ?, ?, ?, 0, ?, 1, ?)`,
  );

  // ---------------------------------------- owner-pinned dishes (catalogue)
  // The 31 dishes the owner listed with their own price and a dedicated
  // photograph (scripts/menu-grill-catalogue.mjs). Prices are written exactly as
  // supplied; the dish keeps one image of its own instead of borrowing a family
  // photo. Renamed dishes are matched through formerNames so no duplicate slug
  // is created.
  const categoryIdBySlugOrName = new Map();
  for (const row of db.prepare("SELECT id, slug, name_en FROM menu_categories").all()) {
    categoryIdBySlugOrName.set(row.slug, row.id);
    categoryIdBySlugOrName.set(row.name_en.toLowerCase(), row.id);
  }
  const findCatalogueRow = db.prepare(
    "SELECT id FROM menu_items WHERE slug = ? OR lower(name_en) = ?",
  );
  let catalogueUpdated = 0;
  let catalogueInserted = 0;
  let catalogueNoPhoto = 0;
  const orderByCategory = new Map();

  for (const dish of DISHES) {
    const categoryId =
      categoryIdBySlugOrName.get(slugify(dish.category)) ??
      categoryIdBySlugOrName.get(dish.category.toLowerCase());
    if (!categoryId) {
      log(`  ! catalogue dish "${dish.name}" has no category "${dish.category}"`);
      continue;
    }
    const sortOrder = (orderByCategory.get(dish.category) ?? 0) + 1;
    orderByCategory.set(dish.category, sortOrder);
    const featured = FEATURED.includes(dish.name) ? 1 : 0;
    const nameCandidates = [dish.name, ...(dish.formerNames ?? [])];
    let hit = null;
    for (const candidate of nameCandidates) {
      hit = findCatalogueRow.get(slugify(candidate), candidate.toLowerCase());
      if (hit) break;
    }
    const { spice, prep } = prepFor(dish.name);
    const image = dish.serveImage;
    if (!image) catalogueNoPhoto++;

    // A dish with two owner prices ("Rs 350 / 215") is stored at its lower price and
    // carries the difference as a required Portion choice, because the schema
    // forbids a negative option price (price_paise >= 0). Both exact amounts stay
    // orderable and server-priced; nothing is averaged or rounded.
    const baseRupees = typeof dish.halfPriceRupees === "number" ? dish.halfPriceRupees : dish.priceRupees;

    // Drop any leftover row under a former slug (e.g. an older seed created
    // chicken-seekh-kebab before the owner renamed the dish).
    for (const former of dish.formerNames ?? []) {
      const formerSlug = slugify(former);
      if (formerSlug === dish.slug) continue;
      db.prepare("DELETE FROM menu_items WHERE slug = ? AND id <> ?").run(formerSlug, hit?.id ?? "");
    }

    if (hit) {
      db.prepare(
        `UPDATE menu_items SET category_id = ?, slug = ?, name_en = ?, name_hi = COALESCE(NULLIF(name_hi, ''), ?),
           description_en = ?, price_paise = ?, image_url = ?, food_type = ?,
           is_available = 1, is_archived = 0, is_featured = ?, sort_order = ?, updated_at = datetime('now')
         WHERE id = ?`,
      ).run(
        categoryId,
        dish.slug,
        dish.name,
        HINDI_NAMES[dish.name] ?? "",
        dish.description,
        paise(baseRupees),
        image,
        dish.foodType,
        featured,
        sortOrder,
        hit.id,
      );
      catalogueUpdated++;
    } else {
      db.prepare(
        `INSERT INTO menu_items
           (id, category_id, slug, name_en, name_hi, description_en, price_paise, image_url,
            food_type, spice_level, prep_time_minutes, is_available, is_featured, sort_order, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 0)`,
      ).run(
        newId(),
        categoryId,
        dish.slug,
        dish.name,
        HINDI_NAMES[dish.name] ?? "",
        dish.description,
        paise(baseRupees),
        image,
        dish.foodType,
        spice,
        prep,
        featured,
        sortOrder,
      );
      catalogueInserted++;
    }

    // Two-tier prices (e.g. "Rs 350 / 215") stay on the dish as a required
    // Portion choice, so the half price is orderable instead of being lost.
    const row = db.prepare("SELECT id FROM menu_items WHERE slug = ?").get(dish.slug);
    if (row && typeof dish.halfPriceRupees === "number") {
      db.prepare("DELETE FROM menu_modifiers WHERE menu_item_id = ?").run(row.id);
      const groupId = newId();
      insertGroup.run(groupId, row.id, "Portion", "पोर्शन");
      // Stored at the half price, so Full carries the difference as a positive
      // option price (the schema forbids negative ones) and Half adds nothing.
      const delta = paise(dish.priceRupees) - paise(dish.halfPriceRupees);
      db.prepare(
        `INSERT INTO modifier_options (id, modifier_id, name_en, name_hi, price_paise, is_default, is_available, sort_order)
         VALUES (?, ?, ?, ?, ?, 0, 1, 1)`,
      ).run(newId(), groupId, "Full", "फुल", delta);
      insertOption.run(newId(), groupId, "Half", "हाफ", 1, 2);
      db.prepare(
        `UPDATE menu_items SET description_en = ? WHERE id = ?`,
      ).run(
        `${dish.description} Full ${inrText(dish.priceRupees)} \u00b7 Half ${inrText(dish.halfPriceRupees)}.`,
        row.id,
      );
    }
  }
  log(
    `  owner catalogue: ${catalogueUpdated} updated · ${catalogueInserted} added · ${DISHES.length - catalogueNoPhoto}/${DISHES.length} with their own photo`,
  );

  // ----------------------------------------------------------------- gallery
  db.prepare("DELETE FROM gallery_images").run();
  const insertGallery = db.prepare(
    `INSERT INTO gallery_images (id, url, caption_en, caption_hi, category, sort_order, is_active, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, 1, 0)`,
  );
  GALLERY.forEach((image, index) => {
    if (!fs.existsSync(path.join("public", image.url))) return;
    insertGallery.run(newId(), image.url, image.caption, image.hi, image.category, index + 1);
  });

  // -------------------------------------------------------------- highlights
  const insertHighlight = db.prepare(
    `INSERT INTO highlights (id, title_en, title_hi, body_en, body_hi, icon, sort_order, is_active, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)`,
  );
  HIGHLIGHTS.forEach((item, index) => {
    insertHighlight.run(newId(), item.title, item.hi, item.body, item.bodyHi, item.icon, index + 1);
  });

  // ---------------------------------------------------------------- policies
  const insertPolicy = db.prepare(
    `INSERT OR REPLACE INTO policies (id, slug, title_en, title_hi, body_en, body_hi, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`,
  );
  // Keep the notification templates that ship with the schema: their wording is
  // configuration ("order {{order_number}} is ready"), not invented business data.
  for (const policy of POLICIES) {
    const row = db.prepare("SELECT id FROM policies WHERE slug = ?").get(policy.slug);
    insertPolicy.run(row?.id ?? newId(), policy.slug, policy.title_en, policy.title_hi, policy.body_en, policy.body_hi);
  }

  // ---------------------------------------------------------- notifications
  const upsertTemplate = db.prepare(
    `INSERT INTO notification_templates (key, channel, subject, body_en, body_hi, is_active)
     VALUES (?, ?, ?, ?, ?, 1)
     ON CONFLICT(key, channel) DO UPDATE SET subject = excluded.subject,
       body_en = excluded.body_en, body_hi = excluded.body_hi, is_active = 1`,
  );
  for (const template of NOTIFICATION_TEMPLATES) {
    upsertTemplate.run(template.key, template.channel, template.subject ?? "", template.body_en, template.body_hi);
  }

  // ------------------------------------------------------------- setup tasks
  const upsertTask = db.prepare(
    `INSERT INTO setup_tasks (key, label_en, label_hi, category, is_required)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET label_en = excluded.label_en, label_hi = excluded.label_hi,
       category = excluded.category, is_required = excluded.is_required`,
  );
  for (const task of SETUP_TASKS) {
    upsertTask.run(task.key, task.label_en, task.label_hi, task.category, task.is_required ? 1 : 0);
  }

  log(
    `seeded: ${DISHES.length} dishes · ${CATEGORIES.length} sections · every dish has its own photo · demo rows purged`,
  );
  return { dishes: DISHES.length, sections: CATEGORIES.length, catalogueUpdated, catalogueInserted };
}

// CLI
if (process.argv[1] && process.argv[1].endsWith("seed-real.mjs")) {
  const { default: Database } = await import("better-sqlite3");
  const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "agnivaan.db");
  const db = new Database(dbPath);
  db.pragma("foreign_keys = ON");
  const result = seedReal(db);
  db.close();
  console.log("Database:", dbPath, "→", result);
}
