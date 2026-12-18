/**
 * Installs the owner's 31 dish photographs into public/images/menu:
 *
 *   <src>/veg_starters/*.webp        -> public/images/menu/veg/*.webp
 *   <src>/non_veg_starters/*.webp    -> public/images/menu/non-veg/*.webp
 *   <src>/soups/*.webp               -> public/images/menu/soups/*.webp
 *   <src>/desserts/*.webp            -> public/images/menu/desserts/*.webp
 *
 * Every image is cropped to the 4:3 menu-card frame (1200x900, quality 84) and
 * must match a dish slug in the catalogue (scripts/menu-grill-catalogue.mjs).
 *
 * Usage: node scripts/import-dish-images.mjs <extracted-folder>
 * Example:
 *   Expand-Archive images/Agnivaan_Grill_House_31_Dish_Images.zip .data/newmenu -Force
 *   node scripts/import-dish-images.mjs .data/newmenu/agnivaan_31_dish_images
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { DISHES } from "./menu-grill-catalogue.mjs";

const srcRoot = process.argv[2];
if (!srcRoot) {
  console.error("Usage: node scripts/import-dish-images.mjs <extracted-folder>");
  process.exit(1);
}

const FOLDER_MAP = {
  veg_starters: "veg",
  non_veg_starters: "non-veg",
  soups: "soups",
  desserts: "desserts",
};

const NAME_ALIASES = {
  "ice-cream-with-gulab-jamun": "ice-cream-gulab-jamun",
  "ice-cream-with-jelly-belly": "ice-cream-jelly-belly",
};

const OUT_ROOT = path.join("public", "images", "menu");
const W = 1200;
const H = 900;

const bySlug = new Map(DISHES.map((dish) => [dish.slug, dish]));
const written = new Set();
const problems = [];

for (const [srcFolder, targetFolder] of Object.entries(FOLDER_MAP)) {
  const dir = path.join(srcRoot, srcFolder);
  if (!fs.existsSync(dir)) {
    problems.push(`missing source folder: ${srcFolder}`);
    continue;
  }
  const outDir = path.join(OUT_ROOT, targetFolder);
  fs.mkdirSync(outDir, { recursive: true });

  for (const file of fs.readdirSync(dir)) {
    if (!/\.(webp|jpe?g|png)$/i.test(file)) continue;
    const rawSlug = path.basename(file).replace(/\.[^.]+$/, "");
    const slug = NAME_ALIASES[rawSlug] ?? rawSlug;
    const dish = bySlug.get(slug);
    if (!dish) {
      problems.push(`unknown dish image: ${srcFolder}/${file}`);
      continue;
    }
    if (dish.folder !== targetFolder) {
      problems.push(`${slug}: image in ${targetFolder}, catalogue says ${dish.folder}`);
      continue;
    }
    const target = path.join(outDir, `${slug}.webp`);
    await sharp(path.join(dir, file))
      .resize(W, H, { fit: "cover", position: "centre" })
      .webp({ quality: 84, effort: 5 })
      .toFile(target);
    const kb = Math.round(fs.statSync(target).size / 1024);
    console.log(`  ✓ ${dish.folder}/${slug}.webp  ${W}x${H}  ${kb} KB`);
    written.add(slug);
  }
}

const missing = DISHES.filter((dish) => !written.has(dish.slug)).map((dish) => `${dish.folder}/${dish.slug}`);
console.log(`\n${written.size}/${DISHES.length} dish images installed`);
if (missing.length) console.log("not supplied in source:\n  " + missing.join("\n  "));
if (problems.length) {
  console.log("problems:\n  " + problems.join("\n  "));
  process.exitCode = 1;
}
