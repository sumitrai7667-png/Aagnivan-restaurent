/**
 * Adds the four catalogue dishes that had no dedicated webp yet, using openly
 * licensed Wikimedia Commons photographs matched to the dish name.
 *
 *   veg/soya-chap-grilled.webp
 *   soups/chicken-manchow-soup.webp
 *   soups/lemon-coriander-soup.webp
 *   soups/sweet-corn-soup.webp
 *
 * Each download is kept in images/<slug>-<hex>.jpg (the same naming convention
 * scripts/build-menu-images.mjs reads) and converted to a 1200x900 webp.
 * Credits are added to public/photo-credits.json.
 *
 * Usage: node scripts/add-missing-menu-images.mjs
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const UA = "AgnivaanGrillHouseSite/2.0 (restaurant website photography; contact: owner@agnivaangrill.house)";
const W = 1200;
const H = 900;

const PICKS = [
  {
    folder: "veg",
    slug: "soya-chap-grilled",
    usedFor: "Soya Chap Grilled",
    title: "Spicy Soya Chops.JPG",
    author: "Mdsmds0",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Spicy_Soya_Chops.JPG",
    category: "Soya chaap",
    thumb:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/63/Spicy_Soya_Chops.JPG/1920px-Spicy_Soya_Chops.JPG",
  },
  {
    folder: "soups",
    slug: "chicken-manchow-soup",
    usedFor: "Chicken Manchow Soup",
    title: "Chicken Manchow Soup.jpg",
    author: "DsouzaSohan",
    license: "CC0",
    source: "https://commons.wikimedia.org/wiki/File:Chicken_Manchow_Soup.jpg",
    category: "Manchow soup",
    thumb:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Chicken_Manchow_Soup.jpg/1920px-Chicken_Manchow_Soup.jpg",
  },
  {
    folder: "soups",
    slug: "lemon-coriander-soup",
    usedFor: "Lemon Coriander Soup",
    title: "Lemon Chilli Coriander Soup - The Asian Curry House, Bangalore - Karnataka - PXL2005.jpg",
    author: "Harikrishnan N",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Lemon_Chilli_Coriander_Soup_-_The_Asian_Curry_House,_Bangalore_-_Karnataka_-_PXL2005.jpg",
    category: "Soups of India",
    thumb:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Lemon_Chilli_Coriander_Soup_-_The_Asian_Curry_House%2C_Bangalore_-_Karnataka_-_PXL2005.jpg/1920px-Lemon_Chilli_Coriander_Soup_-_The_Asian_Curry_House%2C_Bangalore_-_Karnataka_-_PXL2005.jpg",
  },
  {
    folder: "soups",
    slug: "sweet-corn-soup",
    usedFor: "Sweet Corn Soup",
    title: "Veg Sweet Corn Soup2.jpg",
    author: "Naithik Shetty",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Veg_Sweet_Corn_Soup2.jpg",
    category: "Corn dishes of India",
    thumb:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Veg_Sweet_Corn_Soup2.jpg/1920px-Veg_Sweet_Corn_Soup2.jpg",
  },
];

const creditsFile = "public/photo-credits.json";
const credits = fs.existsSync(creditsFile)
  ? JSON.parse(fs.readFileSync(creditsFile, "utf8"))
  : { generatedAt: new Date().toISOString(), credits: [] };
credits.credits = credits.credits ?? [];

for (const pick of PICKS) {
  const outFile = path.join("public", "images", "menu", pick.folder, `${pick.slug}.webp`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });

  const res = await fetch(pick.thumb, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`${pick.slug}: download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 20000) throw new Error(`${pick.slug}: download too small (${buf.length} bytes)`);

  const hex = crypto.randomBytes(3).toString("hex");
  const srcFile = path.join("images", `${pick.slug}-${hex}.jpg`);
  fs.mkdirSync("images", { recursive: true });
  fs.writeFileSync(srcFile, buf);

  await sharp(buf)
    .resize(W, H, { fit: "cover", position: "attention" })
    .webp({ quality: 84, effort: 5 })
    .toFile(outFile);

  const kb = Math.round(fs.statSync(outFile).size / 1024);
  console.log(`  + ${pick.folder}/${pick.slug}.webp  ${W}x${H}  ${kb} KB  (${pick.title})`);

  const url = `/images/menu/${pick.folder}/${pick.slug}.webp`;
  const credit = {
    file: url,
    usedFor: pick.usedFor,
    title: pick.title,
    author: pick.author,
    license: pick.license,
    source: pick.source,
    category: pick.category,
  };
  const existing = credits.credits.findIndex((c) => c.file === url);
  if (existing >= 0) credits.credits[existing] = credit;
  else credits.credits.push(credit);
}

credits.generatedAt = new Date().toISOString();
fs.writeFileSync(creditsFile, JSON.stringify(credits, null, 1) + "\n");
console.log(`\ncredits updated: ${credits.credits.length} entries`);
