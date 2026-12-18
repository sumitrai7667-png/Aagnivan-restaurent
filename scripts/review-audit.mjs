import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const pages = ["/", "/menu", "/about", "/gallery", "/contact", "/faq", "/reservations", "/credits", "/track", "/order", "/login", "/register", "/cart", "/checkout", "/privacy", "/terms", "/refund-policy"];

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

const links = new Set();
const findings = [];

for (const p of pages) {
  await page.goto(BASE + p, { waitUntil: "load" });
  // scroll through to trigger lazy images
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle").catch(() => {});
  const data = await page.evaluate(() => {
    const notLoaded = [...document.images]
      .filter((i) => i.complete && i.naturalWidth === 0)
      .map((i) => (i.currentSrc || i.src || "").slice(0, 120));
    const noAlt = [...document.images].filter((i) => !i.hasAttribute("alt")).map((i) => i.currentSrc || i.src);
    const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
    const dupIds = ids.filter((id, idx) => ids.indexOf(id) !== idx);
    const anchors = [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
    return { notLoaded, noAlt, dupIds: [...new Set(dupIds)], anchors, lang: document.documentElement.lang };
  });
  if (data.notLoaded.length) findings.push(`[${p}] FAILED images: ${data.notLoaded.join(", ")}`);
  if (data.noAlt.length) findings.push(`[${p}] img without alt: ${data.noAlt.join(", ")}`);
  if (data.dupIds.length) findings.push(`[${p}] duplicate ids: ${data.dupIds.join(", ")}`);
  if (!data.lang) findings.push(`[${p}] html lang missing`);
  data.anchors.forEach((h) => {
    if (h && h.startsWith("/") && !h.startsWith("//")) links.add(h.split("#")[0]);
  });
}

const bad = [];
for (const l of links) {
  if (!l) continue;
  const res = await context.request.get(BASE + l, { maxRedirects: 0 }).catch(() => null);
  if (!res) bad.push(`${l} -> failed`);
  else if (res.status() >= 400) bad.push(`${l} -> ${res.status()}`);
}
if (bad.length) findings.push(`[links] broken: ${bad.join(", ")}`);

await browser.close();
console.log(`checked ${pages.length} pages, ${links.size} links`);
console.log(findings.length ? findings.join("\n") : "no DOM/link problems found");
