/**
 * Fills in the dishes the category pass could not match, using explicit
 * Commons categories chosen for each one. Also tops up the gallery.
 *
 * Usage: node scripts/fetch-photos-missing.mjs
 */
import fs from "node:fs";
import path from "node:path";

const UA = "AgnivaanGrillHouseSite/1.0 (restaurant website photography; contact: owner@agnivaangrill.house)";
const OUT = path.join("public", "images", "menu");
const CACHE_FILE = ".data/commons-cache.json";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) : {};
const slugify = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const strip = (html) => String(html ?? "unknown").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);

async function api(params, attempt = 0) {
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&${params}`, {
    headers: { "user-agent": UA },
  });
  const text = await res.text();
  if (!res.ok || text.startsWith("You are")) {
    if (attempt < 5) {
      await sleep(2000 * (attempt + 1));
      return api(params, attempt + 1);
    }
    throw new Error(`commons ${res.status}`);
  }
  return JSON.parse(text);
}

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
  await sleep(700);
  const info = await api(
    `titles=${encodeURIComponent(titles.join("|"))}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1400`,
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
        p && /^image\/(jpeg|png|webp)/.test(p.mime) && p.width >= 800 && p.height >= 550 &&
        !/(logo|map|diagram|chart|icon|flag|coat of arms|poster|signature|portrait|book)/i.test(p.title),
    );
  cache[category] = photos;
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
  await sleep(600);
  return photos;
}

/** dish → ordered list of Commons categories to try. */
const PLAN = {
  "Grilled Bhutta": ["Corn on the cob", "Maize"],
  "Honey Chilli Pineapple": ["Pineapple dishes", "Pineapple"],
  "Crispy Corn": ["Sweet corn", "Corn dishes"],
  "Agnivaan Chicken Wingettes": ["Chicken wings", "Buffalo wings"],
  "Veg Kolhapuri": ["Indian vegetable dishes", "Vegetable curry"],
  "Malai Kofta": ["Kofta", "Indian vegetable dishes"],
  "Paneer Masala": ["Paneer dishes", "Paneer"],
  "Mix Veg": ["Indian vegetable dishes", "Vegetable curry"],
  "Kadhai Paneer": ["Paneer dishes", "Karahi"],
  "Paneer Lababdar": ["Paneer dishes", "Paneer"],
  "Agnivaan Veg Diwani ( Agnivaan Special )": ["Indian vegetable dishes", "Vegetable curry"],
  "Dum Ka Murgh": ["Chicken curry", "Mughlai cuisine"],
  "Mutton Rogan Gosh": ["Rogan josh", "Mutton curry"],
  "Tawa Fish Curry": ["Fish curry", "Indian fish dishes"],
  "Chicken Chilli": ["Chilli chicken", "Indo-Chinese cuisine"],
  "Paneer Chilli": ["Paneer dishes", "Indo-Chinese cuisine"],
  "Veg Manchurian": ["Manchurian", "Indo-Chinese cuisine"],
  "Paneer Kulche": ["Kulcha", "Naan"],
};

const credits = JSON.parse(fs.readFileSync("public/photo-credits.json", "utf8"));
const used = new Set(credits.credits.map((c) => c.title));

const pick = (photos) => {
  const free = photos.filter((p) => !used.has(p.title));
  free.sort((a, b) => {
    const lic = (p) => (/^CC0|public domain/i.test(p.license) ? 2 : /^CC BY 4/i.test(p.license) ? 1 : 0);
    return lic(b) - lic(a) || b.width - a.width;
  });
  return free[0] ?? null;
};

let ok = 0;
const failed = [];

for (const [dish, categories] of Object.entries(PLAN)) {
  let assigned = null;
  for (const category of categories) {
    let photos;
    try {
      photos = await categoryPhotos(category);
    } catch (err) {
      console.log(`  ! ${category}: ${err.message}`);
      continue;
    }
    assigned = pick(photos);
    if (assigned) break;
  }
  if (!assigned) {
    failed.push(dish);
    continue;
  }
  const file = path.join(OUT, `${slugify(dish)}.jpg`);
  try {
    const res = await fetch(assigned.thumb, { headers: { "user-agent": UA } });
    if (!res.ok) throw new Error(`download ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 20000) throw new Error("too small");
    fs.writeFileSync(file, buf);
    used.add(assigned.title);
    credits.credits.push({
      file: `/images/menu/${slugify(dish)}.jpg`,
      usedFor: dish,
      title: assigned.title,
      author: assigned.author,
      license: assigned.license,
      source: assigned.page,
      category: assigned.category,
    });
    ok++;
    console.log(`  ✓ ${dish} ← ${assigned.title} (${assigned.license})`);
  } catch (err) {
    failed.push(`${dish} (${err.message})`);
  }
}

fs.writeFileSync("public/photo-credits.json", JSON.stringify(credits, null, 1));
console.log(`\nfilled ${ok} · still missing ${failed.length}`);
if (failed.length) console.log(failed.join("\n"));
