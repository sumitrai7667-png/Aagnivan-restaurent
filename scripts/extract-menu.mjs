/**
 * One-off build tool: extract the real published menu from the saved Zomato page
 * (.data/zomato.html) into .data/menu.json.
 *
 * Every name, description and price in scripts/seed-real.mjs comes from the
 * restaurant's own Zomato listing via this script — none of it was written by us.
 * Re-run only if the owner updates the listing (refresh .data/zomato.html first).
 */
import fs from "node:fs";

const raw = fs.readFileSync(".data/zomato.html", "utf8");
const q = (s) => s.replace(/\\+"/g, '"').replace(/\\\//g, "/").replace(/\s+/g, " ").trim();

// Category headers appear as: \"category\":{\"id\":\"s_ctg_…\",\"name\":\"Veg Starter's\"
const categoryRe = /\\"category\\":\{\\"id\\":\\"s_ctg_\d+\\",\\"name\\":\\"((?:[^\\"]|\\\\.)*?)\\"/g;
// Items appear as: \"item\":{\"id\":\"ctl_…\",\"name\":\"…\",\"price\":279,\"desc\":\"…\",\"min_price\"
const itemRe = /\\"item\\":\{\\"id\\":\\"ctl_\d+\\",\\"name\\":\\"((?:[^\\"]|\\\\.)*?)\\",\\"price\\":(\d+),\\"desc\\":\\"((?:[^\\"]|\\\\.)*?)\\",\\"min_price\\":(\d+)/g;
// Menu section headers (top level) appear as: {\"menu\":{\"id\":\"ctg_…\",\"name\":\"Main Course\",…
const menuRe = /\\"menu\\":\{\\"id\\":\\"ctg_\d+\\",\\"name\\":\\"((?:[^\\"]|\\\\.)*?)\\"/g;

const markers = [];
for (const m of raw.matchAll(categoryRe)) markers.push({ at: m.index, type: "category", name: q(m[1]) });
for (const m of raw.matchAll(itemRe)) {
  // "price" is 0 on variant dishes; min_price carries the real sell price.
  const price = Number(m[2]) > 0 ? Number(m[2]) : Number(m[4]);
  markers.push({ at: m.index, type: "item", name: q(m[1]), price, desc: q(m[3]) });
}
for (const m of raw.matchAll(menuRe)) markers.push({ at: m.index, type: "section", name: q(m[1]) });
markers.sort((a, b) => a.at - b.at);

const sections = [];
let section = null;
let category = null;
for (const marker of markers) {
  if (marker.type === "section") {
    section = { name: marker.name, groups: [] };
    sections.push(section);
    category = null;
    continue;
  }
  if (!section) continue;
  if (marker.type === "category") {
    category = { name: marker.name, items: [] };
    section.groups.push(category);
    continue;
  }
  // Item: the veg/non-veg flag sits in dietary_slugs a little further along.
  const tail = raw.slice(marker.at, marker.at + 3500);
  const diet = /\\"dietary_slugs\\":\[([^\]]*)\]/.exec(tail);
  const slugs = diet ? diet[1].replace(/\\"/g, '"') : "";
  const item = {
    name: marker.name,
    priceRupees: marker.price,
    description: marker.desc,
    veg: /"veg"/.test(slugs),
    egg: /"egg"/.test(slugs),
  };
  if (!category) {
    category = { name: section.name, items: [] };
    section.groups.push(category);
  }
  category.items.push(item);
}

const flat = sections.map((s) => ({
  name: s.name,
  groups: s.groups
    .filter((g) => g.items.length)
    .map((g) => ({ name: g.name, items: g.items.filter((i) => i.name && Number.isFinite(i.priceRupees)) })),
}));
const total = flat.reduce((n, s) => n + s.groups.reduce((k, g) => k + g.items.length, 0), 0);
fs.writeFileSync(".data/menu.json", JSON.stringify({ sections: flat, total }, null, 1));

console.log(`sections: ${flat.length} · items: ${total}`);
for (const s of flat) {
  const n = s.groups.reduce((k, g) => k + g.items.length, 0);
  console.log(`  ${s.name.padEnd(26)} ${String(n).padStart(2)}  [${s.groups.map((g) => `${g.name}:${g.items.length}`).join(", ")}]`);
}
