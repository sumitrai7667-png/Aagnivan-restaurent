/**
 * Final photography pass.
 *
 * Rule: a photo may only be used if Commons itself files it under a food/drink
 * category AND either its title or its category names the dish family. That is
 * what stops "Lemon Coriander Soup" resolving to a soup-eating competition or a
 * thali resolving to a military picnic.
 *
 * Dishes that cannot satisfy the rule keep no photo, and the menu card falls back
 * to its typographic placeholder — a missing picture is better than a wrong one.
 *
 * Usage: node scripts/fix-photos.mjs
 */
import fs from "node:fs";
import path from "node:path";

const UA = "AgnivaanGrillHouseSite/1.0 (restaurant website photography; contact: owner@agnivaangrill.house)";
const OUT = path.join("public", "images", "menu");
const GAL = path.join("public", "images", "gallery");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slugify = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const strip = (h) => String(h ?? "unknown").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);

const FOOD_CATEGORY = /(food|dish|dishes|cuisine|curry|curries|bread|breads|soup|soups|salad|salads|rice|noodle|noodles|chicken|paneer|egg|eggs|thali|kebab|kebabs|grill|barbecue|biryani|naan|roti|omelette|street food|restaurant|dining|tandoor)/i;
const REJECT = /(illustration|encyclopedia|magazine|newspaper|military|festival|competition|autoclaaf|aircraft|vehicle|portrait|map|diagram|chart|poster|book|cover|logo|packet|label|stamp|coin|statue|church|temple|building|street sign|protest|parade|ceremony)/i;

/** dish concept → words that must appear in the title or a category */
const CONCEPTS = [
  ["butter chicken", ["butter chicken", "makhani"]],
  ["chicken tikka masala", ["tikka masala"]],
  ["paneer tikka masala", ["paneer"]],
  ["paneer malai tikka", ["paneer"]],
  ["achari paneer tikka", ["paneer"]],
  ["paneer tikka", ["paneer"]],
  ["paneer butter masala", ["paneer"]],
  ["paneer lababdar", ["paneer"]],
  ["paneer masala", ["paneer"]],
  ["kadhai paneer", ["paneer"]],
  ["paneer chilli", ["paneer"]],
  ["paneer kulche", ["kulcha", "paneer"]],
  ["mutter paneer", ["matar paneer", "paneer"]],
  ["reshmi chicken tikka", ["tikka"]],
  ["chicken malai tikka", ["tikka"]],
  ["chicken tikka", ["tikka"]],
  ["chicken seekh kebab", ["kebab", "seekh"]],
  ["chicken pahadi kebab", ["kebab"]],
  ["chicken fried rice", ["fried rice"]],
  ["chicken manchow soup", ["soup"]],
  ["chicken noodles", ["noodle", "chow mein"]],
  ["chicken lolipop", ["lollipop", "chicken"]],
  ["chicken hariyali", ["chicken"]],
  ["chicken peshawari", ["chicken"]],
  ["chicken lababdar", ["chicken"]],
  ["kadhai chicken masala", ["chicken"]],
  ["desi chicken chakhna", ["chicken"]],
  ["dum ka murgh", ["chicken"]],
  ["tandoori tangdi", ["tandoori", "chicken"]],
  ["tawa fish curry", ["fish curry", "fish"]],
  ["tawa fry egg", ["egg"]],
  ["sunny side egg", ["fried egg", "egg"]],
  ["achari egg masala", ["egg curry", "egg"]],
  ["chesse omelette", ["omelette"]],
  ["egg bhurji", ["bhurji", "scrambled egg", "egg"]],
  ["omelette", ["omelette"]],
  ["mutton rogan gosh", ["rogan josh", "mutton"]],
  ["lal mans", ["mutton"]],
  ["malai kofta", ["kofta"]],
  ["dal makhani", ["dal makhani", "dal"]],
  ["dal tadka", ["dal"]],
  ["dal fry", ["dal"]],
  ["veg kolhapuri", ["vegetable curry", "mixed vegetable", "curry"]],
  ["mix veg", ["mixed vegetable", "vegetable curry"]],
  ["agnivaan veg diwani", ["vegetable curry", "curry"]],
  ["soya chap gravy", ["soya", "chaap"]],
  ["soya chap grilled", ["soya", "chaap"]],
  ["mushroom grilled", ["mushroom"]],
  ["mushroom chilli", ["mushroom"]],
  ["grilled bhutta", ["corn"]],
  ["crispy corn", ["corn"]],
  ["honey chilli potato", ["potato", "french fries"]],
  ["honey chilli pineapple", ["pineapple"]],
  ["veg manchurian", ["manchurian"]],
  ["chicken chilli", ["chilli chicken"]],
  ["chicken 65", ["chicken 65", "chicken"]],
  ["hot garlic wings", ["wings", "chicken wings"]],
  ["wingettes", ["wings", "chicken wings"]],
  ["veg fried rice", ["fried rice"]],
  ["fried rice", ["fried rice"]],
  ["chilli garlic noodles", ["noodles", "chow mein"]],
  ["hakka noodles", ["noodles", "chow mein"]],
  ["soup", ["soup"]],
  ["salad", ["salad"]],
  ["steam rice", ["steamed rice", "rice"]],
  ["jeer rice", ["jeera rice", "rice"]],
  ["lemon rice", ["lemon rice", "rice"]],
  ["garlic naan", ["naan"]],
  ["cheese garlic naan", ["naan"]],
  ["butter naan", ["naan"]],
  ["plain naan", ["naan"]],
  ["butter roti", ["roti", "chapati"]],
  ["plain roti", ["roti", "chapati"]],
  ["masala kulche", ["kulcha"]],
  ["thali", ["thali"]],
  ["dahi kabab", ["kebab", "kabab"]],
  ["fry veg kabab", ["kebab", "kabab"]],
  ["kebab", ["kebab", "kabab"]],
  ["paneer", ["paneer"]],
  ["chicken", ["chicken"]],
];

function conceptsFor(dish) {
  const lower = dish.toLowerCase();
  for (const [phrase, words] of CONCEPTS) {
    if (lower.includes(phrase)) return words;
  }
  return null;
}

async function api(params, attempt = 0) {
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&${params}`, {
    headers: { "user-agent": UA },
  });
  const text = await res.text();
  if (!res.ok || text.startsWith("You are")) {
    if (attempt < 5) {
      await sleep(1800 * (attempt + 1));
      return api(params, attempt + 1);
    }
    throw new Error(`commons ${res.status}`);
  }
  return JSON.parse(text);
}

async function searchFiles(words, limit = 25) {
  const search = words.map((w) => (w.includes(" ") ? `"${w}"` : w)).join(" OR ");
  const params =
    `generator=search&gsrsearch=${encodeURIComponent(`filetype:bitmap ${search}`)}` +
    `&gsrnamespace=6&gsrlimit=${limit}` +
    "&prop=imageinfo|categories&iiprop=url|size|mime|extmetadata&iiurlwidth=1400&cllimit=25&clshow=!hidden";
  const json = await api(params);
  return Object.values(json.query?.pages ?? {}).map((page) => {
    const ii = page.imageinfo?.[0];
    if (!ii) return null;
    const meta = ii.extmetadata ?? {};
    const cats = (page.categories ?? []).map((c) => c.title.replace(/^Category:/, "").replace(/_/g, " "));
    return {
      title: page.title.replace(/^File:/, ""),
      thumb: ii.thumburl ?? ii.url,
      width: ii.width ?? 0,
      height: ii.height ?? 0,
      mime: ii.mime ?? "",
      license: strip(meta.LicenseShortName?.value),
      author: strip(meta.Artist?.value),
      page: ii.descriptionurl ?? "",
      categories: cats,
    };
  }).filter(Boolean);
}

function score(candidate, words) {
  const hay = `${candidate.title} ${candidate.categories.join(" ")}`.toLowerCase();
  if (REJECT.test(candidate.title)) return -1;
  if (!/^image\/(jpeg|png|webp)/.test(candidate.mime)) return -1;
  if (candidate.width < 800 || candidate.height < 550) return -1;
  const inFoodCategory = candidate.categories.some((c) => FOOD_CATEGORY.test(c));
  if (!inFoodCategory) return -1; // hard rule
  const named = words.some((w) => hay.includes(w.toLowerCase()));
  if (!named) return -1; // must actually name the dish family
  let s = 4;
  if (/^CC0|public domain/i.test(candidate.license)) s += 2;
  else if (/^CC BY 4/i.test(candidate.license)) s += 1;
  if (words.some((w) => candidate.title.toLowerCase().includes(w.toLowerCase()))) s += 2;
  const ratio = candidate.width / candidate.height;
  if (ratio > 0.9 && ratio < 1.9) s += 1;
  return s;
}

const credits = JSON.parse(fs.readFileSync("public/photo-credits.json", "utf8"));
const used = new Set(credits.credits.map((c) => c.title));
const byFile = new Map(credits.credits.map((c) => [c.file, c]));
const report = { fixed: [], kept: [], missing: [] };

async function assign(dish, words, file, usedFor) {
  let candidates = [];
  try {
    candidates = await searchFiles(words);
  } catch (err) {
    console.log(`  ! search "${dish}": ${err.message}`);
    return false;
  }
  const ranked = candidates
    .map((c) => ({ ...c, s: score(c, words) }))
    .filter((c) => c.s > 0 && !used.has(c.title))
    .sort((a, b) => b.s - a.s);

  const best = ranked[0];
  if (!best) return false;

  const res = await fetch(best.thumb, { headers: { "user-agent": UA } });
  if (!res.ok) return false;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 20000) return false;
  fs.writeFileSync(file, buf);
  used.add(best.title);

  const entry = {
    file: `/${path.relative("public", file).split(path.sep).join("/")}`,
    usedFor,
    title: best.title,
    author: best.author,
    license: best.license,
    source: best.page,
    category: best.categories.find((c) => FOOD_CATEGORY.test(c)) ?? "",
  };
  const existing = byFile.get(entry.file);
  if (existing) Object.assign(existing, entry);
  else credits.credits.push(entry);
  return true;
}

// Everything currently credited must pass the same rule, otherwise it is re-fetched.
for (const credit of [...credits.credits]) {
  if (credit.file.startsWith("/images/restaurant/")) continue; // the restaurant's own photo
  const words = credit.file.startsWith("/images/gallery/")
    ? ["tandoor", "grill", "thali", "tikka", "naan"].slice(0, 1)
    : conceptsFor(credit.usedFor);

  if (!words) {
    byFile.delete(credit.file);
    continue;
  }

  const hay = `${credit.title} ${credit.category ?? ""}`.toLowerCase();
  const looksRight = !REJECT.test(credit.title) && words.some((w) => hay.includes(w.toLowerCase()));

  if (looksRight) {
    report.kept.push(credit.usedFor);
    continue;
  }

  const file =
    credit.file.startsWith("/images/gallery/")
      ? path.join("public", credit.file)
      : path.join(OUT, `${slugify(credit.usedFor)}.jpg`);

  const ok = await assign(credit.usedFor, words, file, credit.usedFor);
  if (ok) {
    report.fixed.push(credit.usedFor);
    console.log(`  ↻ ${credit.usedFor}`);
  } else {
    report.missing.push(credit.usedFor);
    try {
      fs.unlinkSync(file);
    } catch {
      /* gone */
    }
    credits.credits = credits.credits.filter((c) => c !== credit);
    console.log(`  ✗ ${credit.usedFor} — no verified photo, placeholder will be used`);
    await sleep(400);
  }
}

fs.writeFileSync("public/photo-credits.json", JSON.stringify(credits, null, 1));
console.log(
  `\nkept ${report.kept.length} · replaced ${report.fixed.length} · without photo ${report.missing.length}`,
);
if (report.missing.length) console.log(report.missing.join("\n"));
