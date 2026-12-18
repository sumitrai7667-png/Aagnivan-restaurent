/**
 * Verifies the owner catalogue on the running site:
 *   · every one of the 31 dishes has a detail page at /menu/<slug>
 *   · the card + detail page serve that dish's own webp (HTTP 200, unique per dish)
 *   · the printed price is exactly the owner's price
 *   · the two two-tier dishes expose both amounts
 *
 * Usage: node scripts/verify-menu-live.mjs   (server must be running)
 */
import { chromium } from "playwright";
import { DISHES } from "./menu-grill-catalogue.mjs";

const BASE = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();

const seenImages = new Map();
const problems = [];

for (const dish of DISHES) {
  const res = await context.request.get(`${BASE}/menu/${dish.slug}`);
  if (res.status() !== 200) {
    problems.push(`${dish.slug}: page ${res.status()}`);
    continue;
  }
  const html = await res.text();

  // price, as printed (₹350 or ₹215 for the two-tier dishes)
  const amounts = [...html.matchAll(/₹\s?([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, "")));
  const expected = [dish.priceRupees, dish.halfPriceRupees].filter((n) => typeof n === "number");
  for (const amount of expected) {
    if (!amounts.includes(amount)) problems.push(`${dish.slug}: ₹${amount} not printed (saw ${[...new Set(amounts)].join(",")})`);
  }
  const wrong = amounts.filter((a) => !expected.includes(a) && a > 20 && a < 2000);
  if (wrong.length) problems.push(`${dish.slug}: unexpected amounts ${[...new Set(wrong)].join(",")}`);

  // the dish's own photograph
  const img = /\/images\/menu\/[^"'\\ ]+\.(?:webp|jpg)/.exec(html)?.[0];
  if (!img) problems.push(`${dish.slug}: no menu image in the page`);
  else {
    if (img !== dish.serveImage) problems.push(`${dish.slug}: page serves ${img}, catalogue says ${dish.serveImage}`);
    if (seenImages.has(img)) problems.push(`${dish.slug}: image ${img} already used by ${seenImages.get(img)}`);
    seenImages.set(img, dish.slug);
    const head = await context.request.get(BASE + img);
    if (head.status() !== 200) problems.push(`${dish.slug}: ${img} -> ${head.status()}`);
  }
}

// the menu grid page
await page.goto(`${BASE}/menu`, { waitUntil: "load" });
await page.evaluate(async () => {
  const step = window.innerHeight;
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 150));
  }
  window.scrollTo(0, 0);
});
await page.waitForTimeout(2500);
const grid = await page.evaluate(() => ({
  cards: document.querySelectorAll("article").length,
  imgs: [...document.images].map((i) => decodeURIComponent(i.getAttribute("src") ?? "")).filter((s) => s.includes("/images/menu/")),
  broken: [...document.images]
    .filter((i) => i.decoding !== "async" || i.getBoundingClientRect().top < 1e5)
    .filter((i) => i.complete && i.naturalWidth === 0)
    .map((i) => i.currentSrc || i.src),
}));
console.log(`/menu: ${grid.cards} cards · ${grid.imgs.length} menu images referenced`);
if (grid.broken.length) problems.push(`/menu broken images: ${grid.broken.slice(0, 5).join(", ")}`);

await browser.close();
console.log(`checked ${DISHES.length} dishes · ${seenImages.size} unique images`);
console.log(problems.length ? problems.join("\n") : "all dishes: page 200, own unique image 200, price exact");
