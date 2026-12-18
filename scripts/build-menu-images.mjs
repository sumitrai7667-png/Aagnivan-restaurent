/**
 * Converts the generated dish photographs in images/ into the menu image tree:
 *   public/images/menu/veg|non-veg|desserts|soups/<dish>.webp
 *
 * Each generated file is named <dish>-<hex>.jpg; the newest file for each dish wins.
 * Output: 1200x900 (4:3) WebP, quality 84 — matches the 4:3 menu card grid.
 *
 * Usage: node scripts/build-menu-images.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { DISH_GROUPS } from "./menu-grill-catalogue.mjs";

const SRC = "images";
const OUT_ROOT = path.join("public", "images", "menu");
const W = 1200;
const H = 900;

const files = fs.existsSync(SRC) ? fs.readdirSync(SRC) : [];
const bySlug = new Map();
for (const f of files) {
  const m = /^(.*)-[0-9a-f]{6}\.(jpg|jpeg|png|webp)$/i.exec(f);
  if (!m) continue;
  const slug = m[1];
  const stat = fs.statSync(path.join(SRC, f));
  const prev = bySlug.get(slug);
  if (!prev || stat.mtimeMs > prev.mtimeMs) bySlug.set(slug, { file: f, mtime: stat.mtimeMs });
}

let made = 0;
const missing = [];

for (const group of DISH_GROUPS) {
  const dir = path.join(OUT_ROOT, group.folder);
  fs.mkdirSync(dir, { recursive: true });
  for (const dish of group.dishes) {
    const src = bySlug.get(dish.slug);
    if (!src) {
      missing.push(`${group.folder}/${dish.slug}`);
      continue;
    }
    const target = path.join(dir, `${dish.slug}.webp`);
    await sharp(path.join(SRC, src.file))
      .resize(W, H, { fit: "cover", position: "centre" })
      .webp({ quality: 84, effort: 5 })
      .toFile(target);
    const kb = Math.round(fs.statSync(target).size / 1024);
    console.log(`  ✓ ${group.folder}/${dish.slug}.webp  ${W}x${H}  ${kb} KB`);
    made++;
  }
}

console.log(`\n${made} webp written · ${missing.length} still missing`);
if (missing.length) console.log("missing sources:\n  " + missing.join("\n  "));
