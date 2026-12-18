import Database from "better-sqlite3";
const db = new Database(".data/agnivaan.db", { readonly: true });
const cats = db
  .prepare(
    `select coalesce(c.name_en,'(none)') cat, count(*) n, sum(m.is_archived) archived
     from menu_items m left join menu_categories c on c.id = m.category_id group by 1 order by 1`
  )
  .all();
console.log(cats.map((r) => `${r.cat}: ${r.n} (archived ${r.archived})`).join("\n"));
console.log("--- duplicate names ---");
console.log(db.prepare("select name_en, count(*) n from menu_items group by lower(trim(name_en)) having n>1").all());
console.log("--- suspect slugs ---");
console.log(
  db
    .prepare(
      "select name_en, slug, price_paise, image_url from menu_items where slug like '%seekh%' or slug like '%reshmi%' or slug like '%kabab%' or slug like '%broccoli%' or slug like '%dessert%'"
    )
    .all()
);
