import Database from "better-sqlite3";
const db = new Database(".data/agnivaan.db", { readonly: true });
const tables = db.prepare("select name from sqlite_master where type='table'").all().map((r) => r.name_en);
console.log("tables:", tables.join(", "));
const cols = db.prepare("pragma table_info(menu_items)").all().map((c) => c.name);
console.log("menu_items cols:", cols.join(", "));
const rows = db
  .prepare(
    `select m.id, m.name_en, m.slug, m.price_paise, m.image_url, m.is_available, c.name_en as cat
     from menu_items m left join menu_categories c on c.id = m.category_id
     order by c.sort_order, m.sort_order`
  )
  .all();
console.log("items:", rows.length);
for (const r of rows) console.log(`${r.cat}\t${r.name_en}\t${r.price_paise}\t${r.image_url}`);

