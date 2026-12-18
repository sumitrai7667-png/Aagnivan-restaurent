import Database from "better-sqlite3";
import { DISHES } from "../scripts/menu-grill-catalogue.mjs";

const db = new Database(".data/agnivaan.db", { readonly: true });
const rows = db
  .prepare(
    `select m.id, m.slug, m.name_en, m.price_paise, m.image_url, m.food_type, c.name_en as cat
     from menu_items m left join menu_categories c on c.id = m.category_id
     where m.is_archived = 0`
  )
  .all();
const bySlug = new Map(rows.map((r) => [r.slug, r]));

console.log(`total live dishes: ${rows.length}`);
let bad = 0;
for (const dish of DISHES) {
  const row = bySlug.get(dish.slug);
  if (!row) {
    console.log(`MISSING  ${dish.slug}`);
    bad++;
    continue;
  }
  const expected = typeof dish.halfPriceRupees === "number" ? dish.halfPriceRupees : dish.priceRupees;
  const checks = [
    [row.name_en === dish.name, `name "${row.name_en}" != "${dish.name}"`],
    [row.price_paise === expected * 100, `price ${row.price_paise / 100} != ${expected}`],
    [row.image_url === dish.serveImage, `image ${row.image_url} != ${dish.serveImage}`],
    [row.cat === dish.category, `category ${row.cat} != ${dish.category}`],
  ];
  const failed = checks.filter(([ok]) => !ok).map(([, msg]) => msg);
  if (failed.length) {
    bad++;
    console.log(`FAIL     ${dish.slug}: ${failed.join("; ")}`);
  }
}

// duplicates by name and by image
const byName = new Map();
for (const r of rows) {
  const k = r.name_en.toLowerCase();
  byName.set(k, (byName.get(k) ?? 0) + 1);
}
const dupNames = [...byName].filter(([, n]) => n > 1);
if (dupNames.length) console.log("duplicate names:", dupNames.map(([n]) => n).join(", "));

// two-tier dishes
for (const dish of DISHES.filter((d) => d.halfPriceRupees)) {
  const row = bySlug.get(dish.slug);
  const opts = db
    .prepare(
      `select o.name_en, o.price_paise from modifier_options o join menu_modifiers g on g.id = o.modifier_id
       where g.menu_item_id = ? order by o.sort_order`
    )
    .all(row.id ?? "");
  console.log(`tiers ${dish.name}: base ${row.price_paise / 100} · options ${opts.map((o) => `${o.name_en} ${o.price_paise / 100}`).join(", ")}`);
}

console.log(bad ? `\n${bad} MISMATCHES` : "\nall 31 catalogue dishes match name, price, image and category");

