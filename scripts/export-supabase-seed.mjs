/**
 * Exports the live content (settings, hours, menu, gallery, highlights, policies,
 * setup checklist) from the local SQLite database into a Postgres seed file, so
 * the Supabase deployment starts with the same real restaurant content.
 *
 * Usage: node scripts/export-supabase-seed.mjs
 * Output: supabase/seed-content.sql
 */
import fs from "node:fs";
import Database from "better-sqlite3";

const db = new Database(process.env.DATABASE_PATH || ".data/agnivaan.db", { readonly: true });

const lit = (value) => {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
};

function insertBlock(table, rows, columns, { conflict = "" } = {}) {
  if (!rows.length) return "";
  const values = rows
    .map((row) => `  (${columns.map((c) => lit(row[c])).join(", ")})`)
    .join(",\n");
  return `INSERT INTO ${table} (${columns.join(", ")})\nVALUES\n${values}\n${conflict};\n\n`;
}

let sql = `-- Agnivaan Grill House — real content seed for Supabase/Postgres
-- Generated from the live local database by scripts/export-supabase-seed.mjs
-- Apply after supabase/migrations/0001..0003 and supabase/seed.sql:
--   psql "$SUPABASE_DB_URL" -f supabase/seed-content.sql
-- Every row below is the restaurant's own published data (see SOURCES.md).

BEGIN;

-- Restaurant settings (single row)
DELETE FROM restaurant_settings;
`;

const settings = db.prepare("SELECT * FROM restaurant_settings WHERE id = 1").get();
if (settings) {
  const cols = Object.keys(settings).filter((c) => c !== "updated_at");
  sql += insertBlock("restaurant_settings", [settings], cols);
}

sql += "-- Opening hours\nDELETE FROM business_hours;\n";
sql += insertBlock(
  "business_hours",
  db.prepare("SELECT * FROM business_hours ORDER BY day_of_week").all(),
  ["day_of_week", "open_time", "close_time", "is_closed"],
);

sql += "-- Menu sections\nDELETE FROM menu_items;\nDELETE FROM menu_categories;\n";
const categories = db.prepare("SELECT * FROM menu_categories ORDER BY sort_order").all();
sql += insertBlock("menu_categories", categories, [
  "id",
  "slug",
  "name_en",
  "name_hi",
  "description_en",
  "description_hi",
  "sort_order",
  "is_active",
  "is_demo",
]);

const items = db
  .prepare("SELECT * FROM menu_items ORDER BY category_id, sort_order")
  .all();
sql += "-- Menu items (real names, descriptions and prices)\n";
sql += insertBlock("menu_items", items, [
  "id",
  "category_id",
  "slug",
  "name_en",
  "name_hi",
  "description_en",
  "description_hi",
  "price_paise",
  "image_url",
  "food_type",
  "spice_level",
  "prep_time_minutes",
  "is_available",
  "is_featured",
  "is_archived",
  "is_combo",
  "sort_order",
  "is_demo",
]);

sql += "-- Gallery\nDELETE FROM gallery_images;\n";
sql += insertBlock(
  "gallery_images",
  db.prepare("SELECT * FROM gallery_images ORDER BY sort_order").all(),
  ["id", "url", "caption_en", "caption_hi", "category", "sort_order", "is_active", "is_demo"],
);

sql += "-- Home page highlights\nDELETE FROM highlights;\n";
sql += insertBlock(
  "highlights",
  db.prepare("SELECT * FROM highlights ORDER BY sort_order").all(),
  ["id", "title_en", "title_hi", "body_en", "body_hi", "icon", "sort_order", "is_active", "is_demo"],
);

sql += "-- Policies\nDELETE FROM policies;\n";
sql += insertBlock(
  "policies",
  db.prepare("SELECT * FROM policies").all(),
  ["id", "slug", "title_en", "title_hi", "body_en", "body_hi"],
);

sql += "-- Notification templates\nDELETE FROM notification_templates;\n";
sql += insertBlock(
  "notification_templates",
  db.prepare("SELECT * FROM notification_templates ORDER BY key, channel").all(),
  ["key", "channel", "subject", "body_en", "body_hi", "is_active"],
);

sql += "-- Launch checklist\nDELETE FROM setup_tasks;\n";
sql += insertBlock(
  "setup_tasks",
  db.prepare("SELECT * FROM setup_tasks").all(),
  ["key", "label_en", "label_hi", "category", "is_required", "is_done"],
  { conflict: "ON CONFLICT (key) DO NOTHING" },
);

sql += `COMMIT;
`;

fs.mkdirSync("supabase", { recursive: true });
fs.writeFileSync("supabase/seed-content.sql", sql, "utf8");

const kb = (Buffer.byteLength(sql) / 1024).toFixed(1);
console.log(
  `supabase/seed-content.sql written (${kb} KB): ${items.length} dishes · ${categories.length} sections · ${
    db.prepare("SELECT COUNT(*) AS c FROM policies").get().c
  } policies`,
);
db.close();
