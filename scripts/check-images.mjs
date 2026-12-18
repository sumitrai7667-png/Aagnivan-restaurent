// One-off: verify that every image referenced in the database exists and decodes.
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import sharp from "sharp";

const db = new Database(".data/agnivaan.db", { readonly: true });
const rows = db
  .prepare("SELECT name_en, image_url FROM menu_items WHERE image_url <> ''")
  .all();
const gallery = db.prepare("SELECT url FROM gallery_images").all();
const settings = db.prepare("SELECT hero_image_url, about_image_url, logo_url FROM restaurant_settings WHERE id = 1").get();

const refs = [
  ...rows.map((r) => ({ label: r.name_en, url: r.image_url })),
  ...gallery.map((g) => ({ label: "gallery", url: g.url })),
  { label: "hero", url: settings.hero_image_url },
  { label: "about", url: settings.about_image_url },
  { label: "logo", url: settings.logo_url },
];

const missing = [];
const broken = [];
for (const ref of refs) {
  if (!ref.url || !ref.url.startsWith("/")) continue;
  const file = path.join("public", ref.url);
  if (!fs.existsSync(file)) {
    missing.push(`${ref.label} → ${ref.url}`);
    continue;
  }
  try {
    const meta = await sharp(file).metadata();
    if (!meta.width) broken.push(`${ref.label} → ${ref.url} (no width)`);
  } catch (err) {
    broken.push(`${ref.label} → ${ref.url} (${err.message.slice(0, 60)})`);
  }
}

console.log(`checked ${refs.length} references`);
console.log("missing:", missing.length);
missing.slice(0, 15).forEach((m) => console.log("  " + m));
console.log("broken:", broken.length);
broken.slice(0, 15).forEach((m) => console.log("  " + m));
db.close();
