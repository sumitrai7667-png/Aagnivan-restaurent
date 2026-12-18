/**
 * Layout & accessibility smoke audit â€” objective measurements instead of eyeballing.
 *   node tests/e2e/layout-audit.mjs
 */
import { chromium } from "playwright";

const BASE = (process.env.TEST_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const ROUTES = ["/", "/menu", "/about", "/gallery", "/reservations", "/contact", "/faq", "/cart", "/track", "/checkout", "/login"];

const browser = await chromium.launch({ channel: "chrome", headless: true });
let problems = 0;

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "laptop", width: 1280, height: 800 },
  { name: "tablet", width: 834, height: 1112 },
  { name: "mobile", width: 390, height: 844 },
]) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  console.log(`\n=== ${viewport.name} ${viewport.width}Ã—${viewport.height} ===`);

  for (const route of ROUTES) {
    const res = await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(400);

    // Scroll the whole page so lazy-loaded images actually request, then wait
    // for every visible image to finish before measuring.
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.8;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      window.scrollTo(0, 0);
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    await page
      .waitForFunction(
        () => [...document.images].filter((img) => img.offsetParent !== null).every((img) => img.complete),
        null,
        { timeout: 12000 }
      )
      .catch(() => {});

    const audit = await page.evaluate(() => {
      const vw = window.innerWidth;
      const scrollWidth = document.documentElement.scrollWidth;
      const overflowing = [];
      document.querySelectorAll("body *").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        if (rect.right > vw + 2) {
          let node = el;
          while (node && node !== document.body) {
            const s = getComputedStyle(node);
            if (s.overflow === "hidden" || s.overflowX === "hidden" || s.overflowX === "auto" || s.overflowX === "scroll") return;
            node = node.parentElement;
          }
          const style = getComputedStyle(el);
          if (style.position === "fixed") return;
          overflowing.push({
            tag: el.tagName.toLowerCase(),
            cls: String(el.className).slice(0, 60),
            right: Math.round(rect.right),
          });
        }
      });
      const images = [...document.images]
        .filter((img) => img.offsetParent !== null && img.getBoundingClientRect().width > 0)
        .map((img) => ({
          src: img.currentSrc || img.src,
          loaded: img.complete && img.naturalWidth > 0,
        }));
      const h1 = document.querySelector("h1");
      const h1Rect = h1?.getBoundingClientRect();
      const bodyFont = getComputedStyle(document.body).fontFamily;
      const h1Font = h1 ? getComputedStyle(h1).fontFamily : "";
      const headings = [...document.querySelectorAll("h1,h2")].length;
      return {
        scrollWidth,
        vw,
        overflowing: overflowing.slice(0, 5),
        images: images.slice(0, 25),
        h1: h1Rect ? { w: Math.round(h1Rect.width), h: Math.round(h1Rect.height), size: getComputedStyle(h1).fontSize } : null,
        h1Font,
        bodyFont,
        headings,
        navCount: document.querySelectorAll("nav a").length,
        focusable: document.querySelectorAll("a[href], button, input, select, textarea").length,
        labelledInputs: [...document.querySelectorAll("input:not([type=hidden]), select, textarea")].filter(
          (el) => el.labels?.length || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.placeholder
        ).length,
        inputs: document.querySelectorAll("input:not([type=hidden]), select, textarea").length,
        imgWithAlt: [...document.images].filter((i) => i.alt !== undefined && i.alt !== null).length,
        imgCount: document.images.length,
      };
    });

    const broken = audit.images.filter((i) => !i.loaded && i.src.includes("http"));
    const issues = [];
    if (audit.scrollWidth > audit.vw + 2) issues.push(`horizontal scroll ${audit.scrollWidth}>${audit.vw}`);
    if (audit.overflowing.length) issues.push(`overflow: ${JSON.stringify(audit.overflowing)}`);
    if (broken.length) issues.push(`broken images: ${broken.map((b) => b.src.slice(-40)).join(", ")}`);
    if (res?.status() !== 200) issues.push(`status ${res?.status()}`);
    if (!audit.h1) issues.push("missing h1");
    if (audit.inputs > audit.labelledInputs) issues.push(`${audit.inputs - audit.labelledInputs} unlabelled fields`);

    if (issues.length) {
      problems += issues.length;
      console.log(`  âœ— ${route}: ${issues.join(" | ")}`);
    } else {
      console.log(
        `  âœ“ ${route} Â· h1 ${audit.h1?.size} ${audit.h1Font.split(",")[0]} Â· ${audit.headings} headings Â· ${audit.focusable} focusables`
      );
    }
  }
  await context.close();
}

await browser.close();
console.log(problems === 0 ? "\nLayout audit clean." : `\n${problems} layout problem(s) found.`);
process.exit(problems === 0 ? 0 : 1);
