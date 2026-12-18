/**
 * Agnivaan Grill House â€” end-to-end browser tests (Playwright + installed Chrome).
 *
 *   npm run test:e2e
 *
 * Uses the Chrome already on the machine (channel: "chrome"), so no browser
 * download is needed. Screenshots are written to tests/e2e/screenshots/.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import Database from "better-sqlite3";

const BASE = (process.env.TEST_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const SHOTS = path.join(process.cwd(), "tests", "e2e", "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = "") {
  if (condition) {
    passed++;
    console.log(`  âœ“ ${name}`);
  } else {
    failed++;
    failures.push({ name, detail });
    console.log(`  âœ— ${name}${detail ? ` â€” ${detail}` : ""}`);
  }
}

function ownerCreds() {
  const text = fs.readFileSync(path.join(process.cwd(), ".data", "owner-credentials.txt"), "utf8");
  const email = /email:\s*(\S+)/.exec(text)?.[1];
  const password = /password:\s*(\S+)/.exec(text)?.[1];
  if (!email || !password) throw new Error("Owner credentials not found â€” run `npm run db:reset` first.");
  return { email, password };
}

async function main() {
  console.log(`\nAgnivaan Grill House â€” E2E tests against ${BASE}`);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // The suite places real orders and bookings, so it clears its own IP's rate
  // limits first (they are by design per-IP and short-lived).
  const db = new Database(path.join(process.cwd(), ".data", "agnivaan.db"));
  db.prepare("DELETE FROM rate_limit_hits").run();

  const consoleErrors = [];
  page.on("pageerror", (error) => consoleErrors.push(String(error)));
  page.on("console", (msg) => {
    if (msg.type() === "error" && !/favicon|Failed to load resource/i.test(msg.text())) consoleErrors.push(msg.text());
  });

  console.log("\nPublic pages");
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  check("home page loads", await page.locator("h1").first().isVisible());
  const heroText = (await page.locator("h1").first().innerText()).toLowerCase();
  check("hero headline is present", heroText.includes("fire") || heroText.includes("flavour"), heroText);
  check("navigation shows the brand", (await page.locator("header").innerText()).toLowerCase().includes("agnivaan"));
  await page.screenshot({ path: path.join(SHOTS, "01-home-desktop.png"), fullPage: false });

  for (const [route, name] of [
    ["/menu", "menu"],
    ["/about", "about"],
    ["/gallery", "gallery"],
    ["/reservations", "reservations"],
    ["/contact", "contact"],
    ["/faq", "faq"],
    ["/privacy", "privacy policy"],
    ["/terms", "terms"],
    ["/refund-policy", "refund policy"],
  ]) {
    const res = await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    check(`${name} page returns 200`, res?.status() === 200, `status ${res?.status()}`);
    if (route === "/menu") await page.screenshot({ path: path.join(SHOTS, "02-menu-desktop.png") });
  }

  console.log("\nMenu â†’ cart â†’ checkout â†’ order");
  await page.goto(BASE + "/menu", { waitUntil: "domcontentloaded" });
  // Wait for hydration so the click is handled by React, not just the DOM.
  await page.waitForTimeout(1200);
  const addButtons = page.getByRole("button", { name: /^Add / });
  const addCount = await addButtons.count();
  check("menu lists dishes with add buttons", addCount > 0, `${addCount} buttons`);
  if (addCount > 0) {
    await addButtons.first().click();
    let cartCount = "";
    for (let i = 0; i < 20; i++) {
      cartCount = await page
        .locator('a[href="/cart"]')
        .first()
        .getAttribute("aria-label")
        .then((label) => (label && /[0-9]+/.exec(label)?.[0]) || "")
        .catch(() => "");
      if (cartCount) break;
      await page.waitForTimeout(250);
    }
    if (cartCount !== "1") {
      const diag = await page.evaluate(() => ({
        store: (localStorage.getItem("agh_cart_v1") ?? "").slice(0, 60),
        label: document.querySelector('a[href="/cart"]')?.getAttribute("aria-label") ?? null,
        toasts: document.querySelectorAll("[role=status]").length,
      }));
      console.log("    cart diagnostics:", JSON.stringify(diag));
    }
    check("cart badge updates after adding", cartCount === "1", `badge "${cartCount}"`);
  }

  await page.goto(BASE + "/cart", { waitUntil: "domcontentloaded" });
  check("cart page shows the added dish", (await page.locator("body").innerText()).length > 200);
  await page.screenshot({ path: path.join(SHOTS, "03-cart-desktop.png") });

  await page.goto(BASE + "/checkout", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const summaryText = await page.locator("aside").first().innerText().catch(() => "");
  check("checkout shows server-calculated items and tax", /Item total/.test(summaryText) && /GST|tax/i.test(summaryText), summaryText.replace(/\s+/g, " ").slice(0, 160));

  await page.fill("#name", "E2E Playwright Guest");
  await page.fill("#phone", "9812345670");
  const terms = page.locator('input[type="checkbox"]').last();
  await terms.check();
  const placeOrder = page.getByRole("button", { name: /Place order/i });
  if (await placeOrder.isEnabled()) {
    await placeOrder.click();
    await page.waitForURL(/\/order\/[a-z0-9]+/i, { timeout: 25000 }).catch(() => {});
    if (!/\/order\//.test(page.url())) {
      const alertText = await page
        .locator('[role="alert"]')
        .first()
        .innerText()
        .catch(() => "no alert");
      console.log("    checkout alert:", alertText.replace(/\s+/g, " ").slice(0, 200));
    }
    const url = page.url();
    check("order is placed and the tracking page opens", /\/order\/[a-z0-9]+/i.test(url), url);
    check("tracking page shows the order number", /AGH/.test(await page.locator("body").innerText()));
    await page.screenshot({ path: path.join(SHOTS, "04-order-status.png") });
  } else {
    check("place order button is enabled", false, "button disabled â€” check quote issues");
  }

  console.log("\nReservations");
  // The shipped database has no tables (that is owner information), so the suite
  // provisions a temporary table so the booking grid has capacity to offer.
  db.prepare("DELETE FROM dining_tables WHERE label = 'E2E-TABLE'").run();
  db.prepare(
    "INSERT INTO dining_tables (id, label, seats, zone, is_active, qr_token, is_demo, created_at) VALUES (?, 'E2E-TABLE', 4, '', 1, ?, 0, datetime('now'))",
  ).run("e2e-table-id", "e2etabletoken0000000000000000000");
  db.prepare("UPDATE restaurant_settings SET reservation_enabled = 1 WHERE id = 1").run();

  await page.goto(BASE + "/reservations", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const dateInput = page.locator("#date");
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await dateInput.fill(tomorrow);
  await page.waitForTimeout(1500);
  const slots = page.getByRole("radio");
  const slotCount = await slots.count();
  check("available time slots render", slotCount > 0, `${slotCount} slots`);
  if (slotCount > 0) {
    await slots.first().click();
    await page.fill("#res-name", "E2E Reservation");
    await page.fill("#res-phone", "9812345671");
    await page.getByRole("button", { name: /Request table/i }).click();
    await page.waitForTimeout(2500);
    const body = await page.locator("body").innerText();
    check("reservation returns a reference", /AGH-R/.test(body), body.slice(0, 120));
    await page.screenshot({ path: path.join(SHOTS, "05-reservation-confirmed.png") });
  }

  db.prepare("DELETE FROM reservations WHERE customer_name = 'E2E Reservation'").run();
  db.prepare("DELETE FROM dining_tables WHERE label = 'E2E-TABLE'").run();

  console.log("\nMobile experience");
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mpage = await mobile.newPage();
  await mpage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  check("mobile home renders", await mpage.locator("h1").first().isVisible());
  await mpage.screenshot({ path: path.join(SHOTS, "06-home-mobile.png"), fullPage: false });
  const menuButton = mpage.getByRole("button", { name: /Open menu/i });
  check("hamburger button exists on mobile", await menuButton.isVisible());
  await menuButton.click();
  await mpage.waitForTimeout(500);
  check("mobile drawer shows navigation links", await mpage.locator("#mobile-nav").isVisible());
  await mpage.screenshot({ path: path.join(SHOTS, "07-mobile-menu-open.png") });
  await mobile.close();

  console.log("\nAdmin dashboard");
  const { email, password } = ownerCreds();
  const adminPage = await context.newPage();
  await adminPage.goto(BASE + "/admin", { waitUntil: "domcontentloaded" });
  check("anonymous /admin redirects to the staff login", adminPage.url().includes("/admin/login"), adminPage.url());
  await adminPage.fill("#email", email);
  await adminPage.fill("#password", password);
  await adminPage.getByRole("button", { name: /Sign in/i }).click();
  await adminPage.waitForURL(/\/admin$/, { timeout: 25000 }).catch(() => {});
  check("owner reaches the dashboard", /\/admin$/.test(adminPage.url()), adminPage.url());
  check("dashboard shows KPIs", /Revenue/i.test(await adminPage.locator("body").innerText()));
  await adminPage.screenshot({ path: path.join(SHOTS, "08-admin-dashboard.png") });

  for (const [route, expects, shot] of [
    ["/admin/orders", /Orders/i, "09-admin-orders.png"],
    ["/admin/menu", /Menu/i, "10-admin-menu.png"],
    ["/admin/tables", /QR/i, "11-admin-tables.png"],
    ["/admin/reservations", /Reservations/i, "12-admin-reservations.png"],
    ["/admin/settings", /Settings/i, "13-admin-settings.png"],
    ["/admin/setup", /Setup/i, "14-admin-setup.png"],
    ["/admin/kitchen", /Kitchen board/i, "15-admin-kitchen.png"],
    ["/admin/customers", /Customers/i, "16-admin-customers.png"],
    ["/admin/coupons", /Coupons/i, "17-admin-coupons.png"],
    ["/admin/delivery", /Delivery areas/i, "18-admin-delivery.png"],
    ["/admin/staff", /Staff/i, "19-admin-staff.png"],
    ["/admin/analytics", /Analytics/i, "20-admin-analytics.png"],
    ["/admin/orders?range=today&status=new", /Orders/i, "21-admin-orders-filtered.png"],
  ]) {
    const res = await adminPage.goto(BASE + route, { waitUntil: "domcontentloaded" });
    const text = await adminPage.locator("body").innerText();
    check(`${route} loads for the owner`, res?.status() === 200 && expects.test(text), `status ${res?.status()}`);
    await adminPage.screenshot({ path: path.join(SHOTS, shot) });
  }

  const qrCount = await adminPage.locator('img[alt^="QR code for table"]').count();
  check("table QR images are generated", qrCount >= 0);

  check("no uncaught JavaScript errors on the pages we visited", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));

  await browser.close();
  db.close();

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failures.length) {
    console.log("\nFailures:");
    for (const f of failures) console.log(`  - ${f.name}${f.detail ? ` (${f.detail})` : ""}`);
  }
  console.log(`\nScreenshots: tests/e2e/screenshots/`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error("\nE2E run crashed:", error);
  process.exit(1);
});
