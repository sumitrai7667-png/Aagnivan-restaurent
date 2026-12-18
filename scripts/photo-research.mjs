/**
 * Photography pass #2 — selection by dish name, not by category.
 *
 * The first pass matched Wikimedia Commons *categories*. That is why one honey
 * chilli potato photo stood in for seven dishes, "Mushroom Grilled" got a basket
 * of raw mushrooms, and 18 dishes borrowed a neighbour's picture.
 *
 * This pass, per dish:
 *   1. asks Wikimedia Commons (and Openverse, when it answers) for the dish by
 *      name, trying each alias in scripts/photo-targets.mjs;
 *   2. throws away ingredient, packet, market and process shots;
 *   3. requires the dish words to appear in the photo's own title, tags or
 *      Commons categories — a picture that does not name the dish is not used;
 *   4. scores by name match, landscape framing, resolution and licence;
 *   5. keeps the current file when it already beats every candidate, and never
 *      lets two dishes share one photo.
 *
 * Output: /images/menu/<slug>.jpg (the path scripts/seed-real.mjs looks for),
 * a refreshed public/photo-credits.json, and .data/photo-research-report.json.
 *
 * Usage: node scripts/photo-research.mjs [--only slug,slug] [--force] [--dry]
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { DISH_TARGETS, GALLERY_TARGETS } from "./photo-targets.mjs";

const UA = "AgnivaanGrillHouseSite/2.0 (restaurant website photography; contact: owner@agnivaangrill.house)";
const MENU_DIR = path.join("public", "images", "menu");
const GAL_DIR = path.join("public", "images", "gallery");
const RAW_DIR = path.join(".data", "photo-cache");
const CACHE = path.join(".data", "photo-source-cache.json");
const CREDITS = path.join("public", "photo-credits.json");
const REPORT = path.join(".data", "photo-research-report.json");
for (const d of [MENU_DIR, GAL_DIR, RAW_DIR]) fs.mkdirSync(d, { recursive: true });

const argv = process.argv.slice(2);
const only = argv.includes("--only") ? (argv[argv.indexOf("--only") + 1] ?? "").split(",") : null;
const force = argv.includes("--force");
const dry = argv.includes("--dry");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const GOOD_LICENCE = /^(cc0|cc-zero|public domain|pd|pdm|cc by|cc-by|by|by-sa|cc by-sa)/i;
const REJECT = new RegExp(
  [
    "\\bspices?\\b", "masala box", "ingredients?", "outlay", "recipe card", "how to make",
    "making of", "\\braw\\b", "uncooked", "\\bmarket\\b", "\\bshop\\b", "stall", "vendor",
    "packet", "packaged", "supermarket", "menu board", "signboard", "billboard", "poster",
    "\\bbook\\b", "magazine", "newspaper", "\\bstamp\\b", "\\bcoin\\b", "diagram",
    "illustration", "drawing", "painting", "cartoon", "\\blogo\\b", "\\bmap\\b", "festival",
    "procession", "protest", "wedding", "\\bbride\\b", "\\bgroom\\b", "competition",
    "eating contest", "eating a", "\\bportrait\\b", "selfie", "\\bchild\\b", "\\bbaby\\b",
    "\\bfield\\b", "\\bfarm\\b", "harvest", "\\bplant\\b", "\\bseed\\b", "\\bcrop\\b",
    "factory", "production line", "\\bmachine\\b", "\\btruck\\b", "buffet", "cafeteria tray",
    "menu", "price list", "hoarding", "eating\\b",
    // process and kitchen shots are not the dish
    "making", "preparing", "preparation", "\\bcooking\\b", "\\bchef\\b", "\\bkitchen\\b",
    "\\bstove\\b", "\\boven\\b", "\\bgrill pan\\b", "raw dough", "dough being",
    // brands and chain products
    "burger king", "mcdonald", "kfc", "domino", "pizza hut", "subway", "taco bell",
    "starbucks", "campbell", "nestl", "maggi", "knorr", "haldiram", "bikaji", "mdh",
  ].join("|"),
  "i",
);

/** Other cuisines and dessert words — rejected unless the dish itself says that word. */
const OTHER_CUISINE =
  /nasi |ayam|bakso|sushi|ramen|lasagna|spaghetti|\bpizza\b|\bburger\b|hamburger|hot dog|sandwich|pancake|waffle|\bcake\b|dessert|\bsweet\b|mithai|gulab jamun|barfi|halwa|kheer|\bpudding\b|biscuit|\bcookie\b/i;
const FOOD_WORD = /(food|dish|cuisine|curry|bread|soup|salad|rice|noodle|chicken|paneer|egg|thali|kebab|grill|biryani|naan|roti|omelette|snack|starter|restaurant|meal)/i;

/**
 * Three tiers, best first:
 *   1 — the dish words are in the photo's own title ("Paneer Tikka.jpg")
 *   2 — they are in its tags / Commons categories
 *   3 — only the family word appears ("paneer" for a paneer dish)
 * 0 means the photo is not this dish at all.
 */
function tier(cand, target) {
  const title = String(cand.title ?? "").toLowerCase();
  const other = `${(cand.tags ?? []).join(" ")} ${(cand.categories ?? []).join(" ")}`.toLowerCase();
  if (target.need.some((g) => g.every((w2) => title.includes(w2)))) return 1;
  if (target.need.some((g) => g.every((w2) => `${title} ${other}`.includes(w2)))) return 2;
  if (target.family.some((w2) => `${title} ${other}`.includes(w2))) return 3;
  return 0;
}

/** Higher is better; 0 means "not usable for this dish". */
function score(cand, target) {
  const title = String(cand.title ?? "").toLowerCase();
  if (!title) return 0;
  const ban = target.avoid ? new RegExp(`${REJECT.source}|${target.avoid}`, "i") : REJECT;
  if (ban.test(title)) return 0;
  const own = `${target.name} ${(target.need ?? []).flat().join(" ")}`.toLowerCase();
  const other = title.match(OTHER_CUISINE);
  if (other && !own.includes(other[0].trim())) return 0;
  if (!GOOD_LICENCE.test(String(cand.license ?? ""))) return 0;
  const w = Number(cand.width) || 0;
  const h = Number(cand.height) || 0;
  if (Math.min(w, h) < 640) return 0;
  if (Math.max(w, h) < 1000) return 0;

  const t = tier(cand, target);
  if (!t) return 0;
  let s = t === 1 ? 10 : t === 2 ? 8 : 5;
  const distinct0 = t === 1; // the dish is named in the title
  // The dish's own distinctive word, in the title.
  const distinct = target.name
    .toLowerCase()
    .replace(/[^a-z ]/g, " ")
    .split(/\s+/)
    .filter((w2) => w2.length > 3 && !/^(with|and|from|special|grilled|premium|agnivaan|tandoori|masala|fried|fresh)$/.test(w2));
  if (distinct0 && distinct.some((d) => title.includes(d))) s += 2;
  if (t === 1 && target.need.some((g) => title.startsWith(g[0]))) s += 1;

  const ratio = w / h;
  if (ratio >= 1.2 && ratio <= 1.85) s += 2;
  else if (ratio > 1.0 && ratio < 2.3) s += 1;
  else if (ratio <= 0.95) s -= 3;
  else s -= 2;

  if (Math.max(w, h) >= 2400) s += 2;
  else if (Math.max(w, h) >= 1600) s += 1;
  if (String(cand.license).toUpperCase().startsWith("CC0") || /public domain|^pd/i.test(cand.license)) s += 1;
  if ((cand.categories ?? []).some((c) => FOOD_WORD.test(c))) s += 1;
  if (cand.provider === "flickr") s += 1; // Flickr food photos are shot on plates, not on market tables
  if (/[()]|^[0-9]+[ ,]/.test(title)) s -= 1; // batch-upload filenames
  return s;
}

// ── sources ────────────────────────────────────────────────────────────────
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
function remember(key, value) {
  cache[key] = value;
  fs.writeFileSync(CACHE, JSON.stringify(cache));
}

const stripHtml = (v) => String(v ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

async function commonsRequest(search, limit) {
  const params =
    "generator=search&gsrsearch=" +
    encodeURIComponent(search) +
    `&gsrnamespace=6&gsrlimit=${limit}` +
    "&prop=imageinfo|categories&iiprop=url|size|mime|extmetadata&iiurlwidth=1600&cllimit=30&clshow=!hidden";
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&${params}`, {
        headers: { "user-agent": UA },
      });
      const text = await res.text();
      if (!res.ok || text.startsWith("You are") || text.startsWith("<")) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      const json = JSON.parse(text);
      const results = Object.values(json.query?.pages ?? {})
        .map((page) => {
          const ii = page.imageinfo?.[0];
          if (!ii) return null;
          const meta = ii.extmetadata ?? {};
          return {
            provider: "wikimedia",
            title: page.title.replace(/^File:/, "").replace(/\.(jpe?g|png|webp)$/i, ""),
            url: ii.url,
            thumb: ii.thumburl ?? ii.url,
            width: ii.width,
            height: ii.height,
            mime: ii.mime,
            license: stripHtml(meta.LicenseShortName?.value),
            author: stripHtml(meta.Artist?.value),
            landing: ii.descriptionurl ?? "",
            tags: [],
            categories: (page.categories ?? []).map((c) => c.title.replace(/^Category:/, "").replace(/_/g, " ")),
          };
        })
        .filter(Boolean);
      return results;
    } catch {
      await sleep(2000 * (attempt + 1));
    }
  }
  return [];
}

/**
 * Commons' full-text search is fuzzy — "dal fry" returns 1990s Balkan maps.
 * Restricting to the file title (intitle:"dal fry") is what makes it behave, so
 * every phrase is searched that way, with a plain search as backup.
 * Failed or empty runs are never cached, so a transient block cannot poison the
 * next run with "no photo exists".
 */
async function commonsSearch(phrase, limit = 24) {
  const key = `v3::commons::${phrase}::${limit}`;
  if (cache[key] && cache[key].length) return cache[key];
  const words = phrase.split(/\s+/).filter(Boolean);
  const queries = [
    `filetype:bitmap intitle:"${phrase}"`,
    words.length > 1 ? `filetype:bitmap intitle:"${words[0]}" ${words.slice(1).join(" ")}` : null,
    `filetype:bitmap "${phrase}"`,
  ].filter(Boolean);
  const seen = new Map();
  for (const q of queries) {
    for (const c of await commonsRequest(q, limit)) seen.set(c.landing || c.url, c);
    if (seen.size >= limit) break;
    await sleep(200);
  }
  const results = [...seen.values()];
  if (results.length) remember(key, results);
  return results;
}

let openverseBlocked = false;
async function openverseSearch(query) {
  if (openverseBlocked) return [];
  const key = `openverse::${query}`;
  if (cache[key]) return cache[key];
  const url =
    "https://api.openverse.org/v1/images/?" +
    new URLSearchParams({ q: query, license: "cc0,by,by-sa", page_size: "24", size: "large" });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA } });
      if (res.status === 429) {
        openverseBlocked = true;
        return [];
      }
      if (!res.ok) return [];
      const json = await res.json();
      const results = (json.results ?? []).map((r) => ({
        provider: r.source === "flickr" ? "flickr" : r.source || "openverse",
        title: r.title ?? "",
        url: r.url ?? "",
        thumb: r.thumbnail ?? "",
        width: r.width ?? 0,
        height: r.height ?? 0,
        license: `${r.license ?? ""}`.toUpperCase(),
        author: r.creator ?? "",
        landing: r.foreign_landing_url ?? r.url ?? "",
        tags: (r.tags ?? []).map((t) => t.name ?? ""),
        categories: [],
      }));
      remember(key, results);
      return results;
    } catch {
      await sleep(1500 * (attempt + 1));
    }
  }
  return [];
}

/** Bigger Flickr render than Openverse reports (it caps at 1024 px). */
function flickrBigger(u) {
  const m = String(u).match(/^(https:\/\/live\.staticflickr\.com\/\d+\/[\w@]+_[\w@]+)_[a-z]\.jpg$/);
  return m ? ["k", "h", "b"].map((s) => `${m[1]}_${s}.jpg`) : [];
}

/** A 1600 px render of a Commons original instead of the 10 MB master. */
function commonsRender(u, width = 1600) {
  const m = String(u).match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/(.+)$/);
  return m && /\.jpe?g$/i.test(m[3])
    ? `https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${m[3]}/${width}px-${m[3]}`
    : null;
}

async function grab(url) {
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 25000 || buf.length > 30 * 1024 * 1024) return null;
  return buf;
}

async function download(cand, key) {
  const tries = [];
  if (cand.provider === "flickr") tries.push(...flickrBigger(cand.url));
  const render = commonsRender(cand.url);
  if (render) tries.push(render);
  tries.push(cand.thumb, cand.url);
  for (const url of [...new Set(tries.filter(Boolean))]) {
    try {
      const buf = await grab(url);
      if (!buf) continue;
      const meta = await sharp(buf).metadata();
      if (!meta.width || !meta.height) continue;
      fs.writeFileSync(path.join(RAW_DIR, `${key}.jpg`), buf);
      return buf;
    } catch {
      /* next size */
    }
  }
  return null;
}

async function normalise(buf, outFile, size, quality) {
  const out = await sharp(buf)
    .rotate()
    .resize({ width: size, height: size, fit: "cover", position: sharp.strategy.attention, withoutEnlargement: false })
    .jpeg({ quality, mozjpeg: true, progressive: true })
    .toBuffer();
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      fs.writeFileSync(outFile, out);
      return true;
    } catch {
      await sleep(300);
    }
  }
  return false;
}

// ── run ────────────────────────────────────────────────────────────────────
const credits = fs.existsSync(CREDITS)
  ? JSON.parse(fs.readFileSync(CREDITS, "utf8"))
  : { credits: [] };
const byFile = new Map((credits.credits ?? []).map((c) => [c.file, c]));
const usedLanding = new Map(); // landing url → slug that claimed it

const jobs = [
  ...DISH_TARGETS.map((t) => ({
    key: t.slug, label: t.name, web: `/images/menu/${t.slug}.jpg`,
    out: path.join(MENU_DIR, `${t.slug}.jpg`), target: t, size: 900, quality: 80,
  })),
  ...GALLERY_TARGETS.map((t) => ({
    key: t.file.replace(/\.jpg$/, ""), label: t.name, web: `/images/gallery/${t.file}`,
    out: path.join(GAL_DIR, t.file), target: t, size: 1400, quality: 82,
  })),
].filter((j) => (only ? only.includes(j.key) : true));

const report = { replaced: [], kept: [], failed: [], candidates: {} };
console.log(`researching ${jobs.length} photos${dry ? " (dry run)" : ""}…\n`);

for (const job of jobs) {
  const current = byFile.get(job.web);
  const currentScore = current ? score({
    title: current.title ?? "",
    license: current.license ?? "",
    width: current.width ?? 0,
    height: current.height ?? 0,
    provider: current.provider ?? "wikimedia",
    categories: current.category ? [current.category] : [],
  }, job.target) : 0;

  if (!force && currentScore >= 9 && fs.existsSync(job.out)) {
    usedLanding.set(current.source ?? current.title, job.key);
    usedLanding.set(`title:${String(current.title ?? "").toLowerCase().replace(/[^a-z0-9]/g, "")}`, job.key);
    report.kept.push({ dish: job.label, score: currentScore, title: current.title });
    console.log(`  = ${job.label.padEnd(34)} kept (current photo already names the dish, ${currentScore})`);
    continue;
  }

  // Search the dish's own phrases, plus each accepted dish shape joined up.
  const phrases = [
    ...job.target.q,
    ...job.target.need.map((g) => g.join(" ")),
    ...job.target.family,
  ].filter((p, i, a) => p && a.indexOf(p) === i);

  const pool = new Map();
  for (const q of phrases) {
    for (const c of await commonsSearch(q)) pool.set(c.landing || c.url, c);
    await sleep(150);
    for (const c of await openverseSearch(q)) pool.set(c.landing || c.url, c);
    await sleep(150);
  }

  const ranked = [...pool.values()]
    .map((c) => ({ ...c, t: tier(c, job.target), s: score(c, job.target) }))
    .filter((c) => c.s > 0 && c.t <= 2) // the photo must name this dish, not just its family
    .sort((a, b) => b.s - a.s);

  report.candidates[job.key] = ranked.slice(0, 5).map((c) => ({
    s: c.s, tier: c.t, title: c.title, provider: c.provider, license: c.license,
    size: `${c.width}x${c.height}`, landing: c.landing,
  }));

  if (!ranked.length) {
    report.failed.push({ dish: job.label, reason: "no photo names this dish" });
    console.log(`  ✗ ${job.label.padEnd(34)} no photo names this dish — current file left alone`);
    continue;
  }

  const titleKey = (v) => String(v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const pick =
    ranked.find(
      (c) =>
        c.s > currentScore &&
        !usedLanding.has(c.landing || c.url) &&
        !usedLanding.has(`title:${titleKey(c.title)}`),
    ) ?? null;
  if (!pick) {
    report.kept.push({ dish: job.label, score: currentScore, title: current?.title ?? "" });
    console.log(`  = ${job.label.padEnd(34)} current file already matches best (${currentScore})`);
    continue;
  }
  if (pick.s < 7) {
    report.failed.push({ dish: job.label, reason: `only a family-level match (${pick.s})` });
    console.log(`  ✗ ${job.label.padEnd(34)} only a family-level match — current file left alone`);
    continue;
  }

  const key = job.key;
  const buf = await download(pick, key);
  if (!buf) {
    report.failed.push({ dish: job.label, reason: "download failed" });
    console.log(`  ✗ ${job.label.padEnd(34)} download failed`);
    continue;
  }
  if (dry) {
    report.replaced.push({ dish: job.label, score: pick.s, title: pick.title, dry: true });
    console.log(`  ~ ${job.label.padEnd(34)} WOULD USE ${pick.provider}/${pick.license} ${pick.width}x${pick.height} ${pick.title.slice(0, 40)}`);
    continue;
  }

  const ok = await normalise(buf, job.out, job.size, job.quality);
  if (!ok) {
    report.failed.push({ dish: job.label, reason: "could not write file" });
    continue;
  }
  usedLanding.set(pick.landing || pick.url, job.key);
  usedLanding.set(`title:${titleKey(pick.title)}`, job.key);
  report.replaced.push({ dish: job.label, score: pick.s, title: pick.title, provider: pick.provider });
  console.log(`  ✓ ${job.label.padEnd(34)} ${pick.provider}/${pick.license} ${pick.width}x${pick.height} ${pick.title.slice(0, 44)}`);

  byFile.set(job.web, {
    file: job.web,
    usedFor: job.label,
    title: pick.title,
    author: pick.author || "Unknown",
    license: pick.license,
    source: pick.landing || pick.url,
    provider: pick.provider,
    width: pick.width,
    height: pick.height,
    category: (pick.categories ?? []).find((c) => FOOD_WORD.test(c)) ?? "",
  });
}

if (!dry) {
  credits.source = "Wikimedia Commons and Openverse (CC0 / CC BY / CC BY-SA only)";
  credits.generatedAt = new Date().toISOString();
  credits.credits = [...byFile.values()].sort((a, b) => String(a.file).localeCompare(String(b.file)));
  fs.writeFileSync(CREDITS, JSON.stringify(credits, null, 1));
}
fs.writeFileSync(REPORT, JSON.stringify(report, null, 1));

console.log(`\nreplaced ${report.replaced.length} · kept ${report.kept.length} · failed ${report.failed.length}`);
if (report.failed.length) {
  console.log("no usable photo yet:");
  for (const f of report.failed) console.log(`  - ${f.dish}: ${f.reason}`);
}
console.log("\nreport →", REPORT);
