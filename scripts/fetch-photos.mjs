/**
 * Fetches real, openly licensed photography for every dish and for the gallery.
 *
 * Source: Wikimedia Commons. Matching is done through Commons *categories*
 * (authoritative subject grouping) rather than loose full-text search, so a
 * "Dal Fry" photo can never resolve to an unrelated scan.
 *
 * Every file is downloaded locally (no hotlinking) and its author, licence and
 * source page are recorded in public/photo-credits.json, which powers /credits.
 *
 * Usage: node scripts/fetch-photos.mjs
 */
import fs from "node:fs";
import path from "node:path";

const UA = "AgnivaanGrillHouseSite/1.0 (restaurant website photography; contact: owner@agnivaangrill.house)";
const OUT = path.join("public", "images", "menu");
const GALLERY = path.join("public", "images", "gallery");
const CACHE_FILE = ".data/commons-cache.json";
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(GALLERY, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) : {};

const slugify = (s) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function api(params, attempt = 0) {
  const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&" + params;
  const res = await fetch(url, { headers: { "user-agent": UA } });
  const text = await res.text();
  if (!res.ok || text.startsWith("You are")) {
    if (attempt < 4) {
      await sleep(1500 * (attempt + 1));
      return api(params, attempt + 1);
    }
    throw new Error(`commons ${res.status}`);
  }
  return JSON.parse(text);
}

const strip = (html) =>
  String(html ?? "unknown").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);

/** All usable photos in a Commons category, with licence metadata. Cached on disk. */
async function categoryPhotos(category) {
  if (cache[category]) return cache[category];

  const listed = await api(
    `list=categorymembers&cmtitle=${encodeURIComponent(`Category:${category}`)}&cmtype=file&cmlimit=40`,
  );
  const titles = (listed.query?.categorymembers ?? []).map((m) => m.title).slice(0, 40);
  if (!titles.length) {
    cache[category] = [];
    return [];
  }

  await sleep(600);
  const info = await api(
    `titles=${encodeURIComponent(titles.join("|"))}` +
      "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1400",
  );

  const photos = Object.values(info.query?.pages ?? {})
    .map((page) => {
      const ii = page.imageinfo?.[0];
      if (!ii) return null;
      const meta = ii.extmetadata ?? {};
      return {
        title: page.title.replace(/^File:/, ""),
        thumb: ii.thumburl ?? ii.url,
        width: ii.width ?? 0,
        height: ii.height ?? 0,
        mime: ii.mime ?? "",
        license: strip(meta.LicenseShortName?.value),
        author: strip(meta.Artist?.value),
        page: ii.descriptionurl ?? "",
        category,
      };
    })
    .filter(
      (p) =>
        p &&
        /^image\/(jpeg|png|webp)/.test(p.mime) &&
        p.width >= 800 &&
        p.height >= 550 &&
        !/(logo|map|diagram|chart|icon|flag|coat of arms|poster|signature|portrait)/i.test(p.title),
    );

  cache[category] = photos;
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
  await sleep(500);
  return photos;
}

/**
 * Dish families → Commons categories, most specific first. The first category
 * that yields an unused photo wins.
 */
const FAMILIES = {
  "paneer tikka": ["Paneer tikka"],
  "paneer malai tikka": ["Paneer tikka"],
  "achari paneer tikka": ["Paneer tikka"],
  "paneer tikka masala": ["Paneer tikka"],
  "paneer butter masala": ["Paneer dishes", "Shahi paneer"],
  "paneer lababdar": ["Paneer dishes"],
  "kadhai paneer": ["Paneer dishes"],
  "paneer masala": ["Paneer dishes"],
  "paneer chilli": ["Paneer dishes"],
  "mutter paneer": ["Matar paneer", "Paneer dishes"],
  paneer: ["Paneer dishes"],
  "soya chap": ["Soya chaap"],
  bhutta: ["Corn on the cob"],
  "crispy corn": ["Sweet corn"],
  mushroom: ["Mushroom dishes", "Edible mushrooms"],
  "honey chilli pineapple": ["Pineapple dishes"],
  kabab: ["Kebabs", "Seekh kebab"],
  kebab: ["Kebabs", "Seekh kebab"],
  "chicken tikka": ["Chicken tikka"],
  reshmi: ["Chicken tikka"],
  wingette: ["Chicken wings"],
  "hot garlic wings": ["Chicken wings"],
  tangdi: ["Tandoori chicken"],
  "chicken tender": ["Fried chicken"],
  "butter chicken": ["Butter chicken"],
  "tikka masala": ["Chicken tikka masala", "Chicken tikka"],
  "rogan gosh": ["Rogan josh"],
  "lal mans": ["Mutton curry", "Rogan josh"],
  mutton: ["Mutton curry"],
  fish: ["Fish curry"],
  kofta: ["Kofta"],
  kolhapuri: ["Indian vegetable dishes"],
  "dal makhani": ["Dal makhani"],
  "dal tadka": ["Dal"],
  "dal fry": ["Dal"],
  "mix veg": ["Indian vegetable dishes"],
  diwani: ["Indian vegetable dishes"],
  chicken: ["Chicken curry", "Chicken as food"],
  "honey chilli potato": ["French fries", "Potato dishes"],
  "chilli chicken": ["Chilli chicken"],
  "chicken chilli": ["Chilli chicken"],
  manchurian: ["Manchurian"],
  lolipop: ["Chicken lollipop"],
  "chicken 65": ["Fried chicken"],
  "fried rice": ["Fried rice"],
  noodles: ["Chow mein", "Noodles"],
  soup: ["Soups", "Soup"],
  "steam rice": ["Steamed rice", "Cooked rice"],
  "jeer rice": ["Jeera rice", "Cooked rice"],
  "lemon rice": ["Lemon rice", "Cooked rice"],
  rice: ["Cooked rice"],
  roti: ["Roti"],
  naan: ["Naan"],
  kulche: ["Kulcha"],
  omelette: ["Omelettes"],
  bhurji: ["Scrambled eggs"],
  "egg masala": ["Egg curry"],
  egg: ["Fried eggs"],
  salad: ["Salads"],
  thali: ["Thali"],
};

function categoriesFor(dishName) {
  const lower = dishName.toLowerCase();
  const keys = Object.keys(FAMILIES).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (lower.includes(key)) return FAMILIES[key];
  }
  return ["Indian cuisine dishes", "Indian cuisine"];
}

const used = new Set();
const credits = [];
let ok = 0;
const failed = [];

function pick(photos) {
  const ranked = photos
    .filter((p) => !used.has(p.title))
    .sort((a, b) => {
      const lic = (p) => (/^CC0|public domain/i.test(p.license) ? 2 : /^CC BY 4/i.test(p.license) ? 1 : 0);
      const shape = (p) => (p.width / p.height > 0.9 && p.width / p.height < 1.9 ? 1 : 0);
      return lic(b) - lic(a) || shape(b) - shape(a) || b.width - a.width;
    });
  return ranked[0] ?? null;
}

async function download(url, file) {
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 20000) throw new Error(`too small (${buf.length}b)`);
  fs.writeFileSync(file, buf);
}

const { sections } = JSON.parse(fs.readFileSync(".data/menu.json", "utf8"));
const dishes = sections.flatMap((s) => s.groups.flatMap((g) => g.items));

for (const dish of dishes) {
  const slug = slugify(dish.name);
  const file = path.join(OUT, `${slug}.jpg`);
  let assigned = null;

  for (const category of categoriesFor(dish.name)) {
    let photos;
    try {
      photos = await categoryPhotos(category);
    } catch (err) {
      console.log(`  ! ${category}: ${err.message}`);
      continue;
    }
    const photo = pick(photos);
    if (photo) {
      assigned = photo;
      break;
    }
  }

  if (!assigned) {
    failed.push(dish.name);
    continue;
  }

  try {
    await download(assigned.thumb, file);
    used.add(assigned.title);
    credits.push({
      file: `/images/menu/${slug}.jpg`,
      usedFor: dish.name,
      title: assigned.title,
      author: assigned.author,
      license: assigned.license,
      source: assigned.page,
      category: assigned.category,
    });
    ok++;
  } catch (err) {
    failed.push(`${dish.name} (${err.message})`);
  }
}

// Gallery: the grill/kitchen side of the restaurant.
const GALLERY_CATS = ["Tandoor", "Grilling", "Thali", "Chicken tikka", "Paneer tikka", "Naan"];
let g = 0;
for (const category of GALLERY_CATS) {
  let photos;
  try {
    photos = await categoryPhotos(category);
  } catch {
    continue;
  }
  const photo = pick(photos);
  if (!photo) continue;
  g++;
  const file = path.join(GALLERY, `gallery-${g}.jpg`);
  try {
    await download(photo.thumb, file);
    used.add(photo.title);
    credits.push({
      file: `/images/gallery/gallery-${g}.jpg`,
      usedFor: `Gallery — ${category}`,
      title: photo.title,
      author: photo.author,
      license: photo.license,
      source: photo.page,
      category,
    });
    ok++;
  } catch (err) {
    console.log("gallery failed:", err.message);
  }
}

fs.writeFileSync(
  path.join("public", "photo-credits.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), source: "Wikimedia Commons", credits }, null, 1),
);

console.log(`\nphotos: ${ok} · failed: ${failed.length}`);
if (failed.length) console.log(failed.join("\n"));
