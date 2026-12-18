import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = "http://localhost:3000";
const OUT = "shots/review";
const targets = [
  ["home", "/"],
  ["menu", "/menu"],
  ["checkout", "/checkout"],
  ["reservations", "/reservations"],
];

const viewports = [
  ["desktop", 1440, 900],
  ["mobile", 390, 844],
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const problems = [];

for (const [vpName, width, height] of viewports) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`[console ${vpName}] ${page.url()} :: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`[pageerror ${vpName}] ${page.url()} :: ${e.message}`));
  page.on("response", (r) => {
    if (r.status() >= 400) problems.push(`[http ${r.status()} ${vpName}] ${r.url()}`);
  });

  for (const [name, path] of targets) {
    await page.goto(BASE + path, { waitUntil: "load" });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${name}-${vpName}.png`, fullPage: true });
  }
  await context.close();
}

await browser.close();
console.log(problems.length ? problems.join("\n") : "no console/page/http problems");
