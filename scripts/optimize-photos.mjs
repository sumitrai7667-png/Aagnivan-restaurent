/**
 * Resizes and compresses the downloaded photography for the web.
 * Originals from Commons are often 3–5 MB; dish cards need ~40–90 KB.
 *
 * Usage: node scripts/optimize-photos.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const DIRS = [
  { dir: path.join("public", "images", "menu"), width: 900, quality: 78 },
  { dir: path.join("public", "images", "gallery"), width: 1400, quality: 80 },
  { dir: path.join("public", "images", "restaurant"), width: 1600, quality: 82 },
];

let savedBytes = 0;
let count = 0;

for (const { dir, width, quality } of DIRS) {
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name);
    const before = fs.statSync(file).size;
    if (!/\.(jpe?g|png|webp)$/i.test(name)) continue;
    const target = file.replace(/\.(png|webp)$/i, ".jpg");
    // Already optimised (re-runs must not degrade quality further).
    if (before < 180 * 1024 && target === file) continue;

    // Read into memory first: on Windows libvips keeps a handle on the source
    // file, and writing back to the same path then fails with UNKNOWN.
    const source = fs.readFileSync(file);
    const buffer = await sharp(source)
      .rotate()
      .resize({ width, height: width, fit: "cover", position: "centre", withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true, progressive: true })
      .toBuffer();

    // OneDrive (and antivirus scanners) briefly lock files; retry before skipping.
    let written = false;
    for (let attempt = 0; attempt < 4 && !written; attempt++) {
      try {
        fs.writeFileSync(target, buffer);
        written = true;
      } catch (err) {
        if (attempt === 3) console.log(`  skipped ${name}: ${err.code}`);
        else await new Promise((r) => setTimeout(r, 300));
      }
    }
    if (!written) continue;
    if (target !== file) {
      try {
        fs.unlinkSync(file);
      } catch {
        /* locked, harmless */
      }
    }
    savedBytes += before - buffer.length;
    count++;
  }
}

console.log(`optimised ${count} images · saved ${(savedBytes / 1024 / 1024).toFixed(1)} MB`);
