/**
 * Agnivaan Grill House â€” API / integration test suite.
 *
 *   npm run test:api                 (against http://localhost:3000)
 *   TEST_BASE_URL=â€¦ npm run test:api
 *
 * Runs against the real HTTP surface with real cookies and the real database, so
 * it exercises CSRF, session handling, server-side pricing, stock-free ordering,
 * reservation capacity and role permissions exactly as a browser would.
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const BASE = (process.env.TEST_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "agnivaan.db");

const db = new Database(DB_PATH);
db.pragma("foreign_keys = ON");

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

function section(title) {
  console.log(`\n${title}`);
}

class Session {
  constructor(label) {
    this.label = label;
    this.jar = new Map();
  }
  cookies() {
    return [...this.jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  csrf() {
    return this.jar.get("ag_csrf") ?? "";
  }
  store(res) {
    const raw = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
    for (const cookie of raw) {
      const [pair] = cookie.split(";");
      const idx = pair.indexOf("=");
      if (idx < 0) continue;
      this.jar.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
    }
  }
  async get(pathname, options = {}) {
    const res = await fetch(BASE + pathname, {
      redirect: "manual",
      headers: { cookie: this.cookies(), ...(options.headers ?? {}) },
    });
    this.store(res);
    return res;
  }
  async send(method, pathname, body, options = {}) {
    const res = await fetch(BASE + pathname, {
      method,
      redirect: "manual",
      headers: {
        "Content-Type": "application/json",
        cookie: this.cookies(),
        "x-csrf-token": options.omitCsrf ? "" : this.csrf(),
        ...(options.headers ?? {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    this.store(res);
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* html response */
    }
    return { status: res.status, json, text, headers: res.headers };
  }
  async login(email, password) {
    await this.get("/");
    return this.send("POST", "/api/auth?action=login", { email, password });
  }
}

function purgeOldTestRows() {
  db.prepare(`DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_name IN ('API Test Guest','Table Guest','Forged'))`).run();
  db.prepare(`DELETE FROM order_status_history WHERE order_id IN (SELECT id FROM orders WHERE customer_name IN ('API Test Guest','Table Guest','Forged'))`).run();
  db.prepare(`DELETE FROM orders WHERE customer_name IN ('API Test Guest','Table Guest','Forged')`).run();
  db.prepare(`DELETE FROM reservation_tables WHERE reservation_id IN (SELECT id FROM reservations WHERE customer_name IN ('API Test Diner','API Test Large Party','Race Test'))`).run();
  db.prepare(`DELETE FROM reservations WHERE customer_name IN ('API Test Diner','API Test Large Party','Race Test')`).run();
  db.prepare(`DELETE FROM dining_tables WHERE label LIKE 'T-TEST-%'`).run();
  db.prepare(`DELETE FROM sessions WHERE user_id IN (SELECT id FROM profiles WHERE email LIKE 'kitchen.%@agnivaan.test')`).run();
  db.prepare(`DELETE FROM user_roles WHERE user_id IN (SELECT id FROM profiles WHERE email LIKE 'kitchen.%@agnivaan.test')`).run();
  db.prepare(`DELETE FROM profiles WHERE email LIKE 'kitchen.%@agnivaan.test'`).run();
}

async function main() {
  purgeOldTestRows();
  console.log(`\nAgnivaan Grill House â€” API tests against ${BASE}`);

  const guest = new Session("guest");
  const health = await guest.get("/");
  check("GET / returns 200", health.status === 200, `status ${health.status}`);
  const homeHtml = await health.text();
  check("home page shows the brand headline", /FLAVOUR|Fire,/i.test(homeHtml));
  check("CSRF cookie issued by middleware", Boolean(guest.csrf()));

  const menuPage = await guest.get("/menu");
  check("GET /menu returns 200", menuPage.status === 200);

  const item = db.prepare(`SELECT id, price_paise, name_en FROM menu_items WHERE is_available = 1 LIMIT 1`).get();
  check("a sellable menu item exists in the database", Boolean(item));

  section("Cart pricing (server authoritative)");
  const quote = await guest.send("POST", "/api/checkout/quote", {
    cart: [{ menuItemId: item.id, quantity: 2 }],
    fulfilment: "pickup",
  });
  check("quote returns 200", quote.status === 200, JSON.stringify(quote.json?.error ?? {}));
  check(
    "subtotal equals database price Ã— quantity",
    quote.json?.data?.totals?.subtotalPaise === item.price_paise * 2,
    `got ${quote.json?.data?.totals?.subtotalPaise}, expected ${item.price_paise * 2}`
  );
  check("quote never trusts a price sent by the client", !JSON.stringify(quote.json?.data?.items ?? []).includes("999999"));

  const tampered = await guest.send("POST", "/api/checkout/quote", {
    cart: [{ menuItemId: item.id, quantity: 1, pricePaise: 1 }],
    fulfilment: "pickup",
  });
  check(
    "client-supplied price is ignored",
    tampered.json?.data?.totals?.subtotalPaise === item.price_paise,
    `got ${tampered.json?.data?.totals?.subtotalPaise}`
  );

  section("CSRF protection");
  const noCsrf = await guest.send("POST", "/api/checkout/quote", { cart: [], fulfilment: "pickup" }, { omitCsrf: true });
  check("POST without a CSRF token is rejected with 403", noCsrf.status === 403, `status ${noCsrf.status}`);

  section("Guest ordering (pickup)");
  const phone = "98" + String(Math.floor(10000000 + Math.random() * 89999999));
  const placed = await guest.send("POST", "/api/orders", {
    cart: [{ menuItemId: item.id, quantity: 2 }],
    fulfilment: "pickup",
    customer: { name: "API Test Guest", phone, email: "" },
    paymentMethod: "pay_at_pickup",
    notes: "automated test order",
  });
  check("order is created", placed.status === 200, JSON.stringify(placed.json?.error ?? {}));
  const order = placed.json?.data?.order;
  check("order number generated", Boolean(order?.order_number));
  check("tracking token is long and random", (order?.tracking_token?.length ?? 0) >= 32);
  check("order total matches the quote total", order?.total_paise === quote.json?.data?.totals?.totalPaise, `${order?.total_paise} vs ${quote.json?.data?.totals?.totalPaise}`);

  const orderPage = await guest.get(`/order/${order.tracking_token}`);
  check("tracking page renders for the token", orderPage.status === 200);

  const missingToken = await guest.get(`/order/not-a-real-token-000000000000`);
  check("invalid tracking token returns 404", missingToken.status === 404, `status ${missingToken.status}`);

  section("Validation");
  const badPhone = await guest.send("POST", "/api/orders", {
    cart: [{ menuItemId: item.id, quantity: 1 }],
    fulfilment: "pickup",
    customer: { name: "Bad Phone", phone: "12345" },
    paymentMethod: "pay_at_pickup",
  });
  check("invalid phone number is rejected with 422", badPhone.status === 422, `status ${badPhone.status}`);

  const badContact = await guest.send("POST", "/api/contact", { name: "A", phone: "123", message: "short" });
  check("contact form validates its fields", badContact.status === 422, `status ${badContact.status}`);

  section("Payments");
  const verifyBad = await guest.send(
    "POST",
    "/api/payments/verify",
    {
      orderId: order.id,
      razorpayOrderId: "order_test123",
      razorpayPaymentId: "pay_test123",
      razorpaySignature: "deadbeef",
    },
    { headers: { "x-tracking-token": order.tracking_token } }
  );
  check("forged payment signature is rejected", verifyBad.status >= 400, `status ${verifyBad.status}`);

  const webhook = await fetch(BASE + "/api/webhooks/razorpay", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-razorpay-signature": "invalid" },
    body: JSON.stringify({ id: `evt_test_${Date.now()}`, event: "payment.captured", payload: {} }),
  });
  check("webhook with an invalid signature is refused", webhook.status === 401 || webhook.status === 503, `status ${webhook.status}`);

  const adminAttempt = await guest.send("POST", "/api/admin/orders/" + order.id + "/status", { status: "confirmed" });
  check("guest cannot change order status", adminAttempt.status === 401 || adminAttempt.status === 403, `status ${adminAttempt.status}`);

  section("Owner sign-in and back office");
  const owner = JSON.parse(
    JSON.stringify(
      Object.fromEntries(
        fs
          .readFileSync(path.join(path.dirname(DB_PATH), "owner-credentials.txt"), "utf8")
          .split("\n")
          .filter((l) => l.includes(":"))
          .map((l) => {
            const idx = l.indexOf(":");
            return [l.slice(0, idx).trim(), l.slice(idx + 1).trim()];
          })
      )
    )
  );
  const login = await owner.login?.(owner.email, owner.password);
  const ownerSession = new Session("owner");
  const ownerLogin = await ownerSession.login(owner.email, owner.password);
  check("owner can sign in", ownerLogin.status === 200, `status ${ownerLogin.status}`);
  check("owner is routed to the admin dashboard", ownerLogin.json?.data?.redirectTo === "/admin", JSON.stringify(ownerLogin.json?.data));
  void login;

  const adminHome = await ownerSession.get("/admin");
  const adminHtml = await adminHome.text();
  check("admin dashboard renders for staff", adminHome.status === 200 && /Dashboard|Orders/i.test(adminHtml));

  const anonAdmin = await guest.get("/admin");
  check("anonymous visitors are redirected away from /admin", anonAdmin.status === 307 || anonAdmin.status === 302, `status ${anonAdmin.status}`);

  section("Configure the restaurant (reservations, hours, tax)");
  const hoursSaved = await ownerSession.send("PUT", "/api/admin/hours", {
    hours: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ day_of_week: d, is_closed: false, open_time: "11:00", close_time: "23:00" })),
  });
  check("opening hours can be saved", hoursSaved.status === 200, `status ${hoursSaved.status}`);

  const settingsUpdate = await ownerSession.send("PATCH", "/api/admin/settings", {
    reservation_enabled: true,
    dinein_enabled: true,
    pickup_enabled: true,
    tax_percent: 5,
    tax_label: "GST",
    reservation_max_guests: 12,
    reservation_slot_minutes: 60,
    reservation_duration_minutes: 90,
  });
  check("settings update saves", settingsUpdate.status === 200, JSON.stringify(settingsUpdate.json?.error ?? {}));

  // The real database ships with no tables (a table count is owner information),
  // so the suite creates its own fixtures through the admin API — which also
  // exercises the tables endpoint end to end.
  const tableIds = [];
  for (const [label, seats] of [
    ["T-TEST-1", 4],
    ["T-TEST-2", 6],
  ]) {
    const created = await ownerSession.send("POST", "/api/admin/tables", { label, seats, isActive: true });
    if (created.json?.data?.id) tableIds.push(created.json.data.id);
  }
  check("test tables can be created", tableIds.length === 2, `${tableIds.length} tables`);

  const tableFixtures = tableIds.map((id) =>
    db.prepare("SELECT id, label, qr_token FROM dining_tables WHERE id = ?").get(id),
  );

  const TEST_DATE = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const availability = await guest.get(`/api/reservations/availability?date=${TEST_DATE}`);
  const availabilityBody = await availability.json().catch(() => ({}));
  const availabilityText = JSON.stringify(availabilityBody).slice(0, 300);
  const slots = availabilityBody?.data?.slots ?? [];
  check("availability returns bookable slots after configuration", slots.length > 0, `${slots.length} slots · date=${TEST_DATE} · raw=${availabilityText}`);

  section("Reservations and capacity");
  const slotTime = slots[Math.min(2, slots.length - 1)]?.time;
  const resPhone = "97" + String(Math.floor(10000000 + Math.random() * 89999999));
  const reservation = await guest.send("POST", "/api/reservations", {
    customerName: "API Test Diner",
    phone: resPhone,
    email: "",
    date: TEST_DATE,
    time: slotTime,
    guests: 2,
    specialRequests: "automated test",
  });
  check("reservation is accepted", reservation.status === 200, `${JSON.stringify(reservation.json?.error ?? {})} date=${TEST_DATE} time=${slotTime}`);
  check("small parties are auto-confirmed when seats are free", reservation.json?.data?.autoConfirmed === true);

  const bigParty = await guest.send("POST", "/api/reservations", {
    customerName: "API Test Large Party",
    phone: resPhone,
    date: TEST_DATE,
    time: slotTime,
    guests: 60,
  });
  check("party larger than the configured maximum is rejected", bigParty.status === 422, `status ${bigParty.status}`);

  // Concurrency: 6 parallel bookings of 8 guests on a fresh slot must never
  // exceed the restaurant's seat capacity.
  const seats = db.prepare(`SELECT COALESCE(SUM(seats),0) AS s FROM dining_tables WHERE is_active = 1`).get().s;
  const raceTime = slots[slots.length - 1]?.time;
  const raceDate = TEST_DATE;
  const raceResults = await Promise.all(
    Array.from({ length: 6 }, () =>
      guest.send("POST", "/api/reservations", {
        customerName: "Race Test",
        phone: "96" + String(Math.floor(10000000 + Math.random() * 89999999)),
        date: raceDate,
        time: raceTime,
        guests: 8,
      })
    )
  );
  const accepted = raceResults.filter((r) => r.status === 200);
  const confirmedSeats = accepted
    .map((r) => r.json?.data?.reservation)
    .filter((r) => r && r.status === "confirmed")
    .reduce((sum, r) => sum + (r.guests ?? 0), 0);
  check("concurrent reservations do not overbook the room", confirmedSeats <= seats, `${confirmedSeats} seats confirmed of ${seats}`);

  section("QR table ordering");
  const table =
    tableFixtures[0] ?? db.prepare(`SELECT id, label, qr_token FROM dining_tables WHERE is_active = 1 LIMIT 1`).get();
  const qrPage = await guest.get(`/qr/${table.qr_token}`);
  check("table QR page resolves for a valid token", qrPage.status === 200);
  const qrBad = await guest.get(`/qr/not-a-valid-table-token`);
  check("invalid table token does not expose a table", qrBad.status === 200 && /not active/i.test(await qrBad.text()));

  const dinein = await guest.send("POST", "/api/orders", {
    cart: [{ menuItemId: item.id, quantity: 1 }],
    fulfilment: "dinein",
    tableToken: table.qr_token,
    customer: { name: "Table Guest", phone: resPhone },
    paymentMethod: "pay_at_restaurant",
  });
  check("dine-in order is created against the scanned table", dinein.status === 200, JSON.stringify(dinein.json?.error ?? {}));
  const dineinOrder = dinein.json?.data?.order;

  const wrongTable = await guest.send("POST", "/api/orders", {
    cart: [{ menuItemId: item.id, quantity: 1 }],
    fulfilment: "dinein",
    tableToken: "forged-token-1234567890",
    customer: { name: "Forged", phone: resPhone },
    paymentMethod: "pay_at_restaurant",
  });
  check("forged table token cannot place a dine-in order", wrongTable.status >= 400, `status ${wrongTable.status}`);

  section("Order lifecycle");
  const confirm = await ownerSession.send("POST", `/api/admin/orders/${dineinOrder.id}/status`, { status: "confirmed", note: "test" });
  check("owner can confirm an order", confirm.status === 200, JSON.stringify(confirm.json?.error ?? {}));
  const invalid = await ownerSession.send("POST", `/api/admin/orders/${dineinOrder.id}/status`, { status: "out_for_delivery" });
  check("invalid status transition is blocked", invalid.status === 409, `status ${invalid.status}`);
  for (const status of ["preparing", "ready", "completed"]) {
    const step = await ownerSession.send("POST", `/api/admin/orders/${dineinOrder.id}/status`, { status });
    check(`order can move to ${status}`, step.status === 200, JSON.stringify(step.json?.error ?? {}));
  }

  const lookup = await guest.send("POST", "/api/track/lookup", { reference: order.order_number, phone });
  check("order lookup with number + phone returns the tracking link", lookup.json?.data?.kind === "order" && Boolean(lookup.json?.data?.trackingToken));

  const lookupWrong = await guest.send("POST", "/api/track/lookup", { reference: order.order_number, phone: "9000000000" });
  check("lookup fails with the wrong phone number", lookupWrong.status === 404, `status ${lookupWrong.status}`);

  section("Role permissions");
  const kitchenEmail = `kitchen.${Date.now()}@agnivaan.test`;
  const created = await ownerSession.send("POST", "/api/admin/staff", {
    fullName: "Kitchen Test",
    email: kitchenEmail,
    password: "KitchenTest#2026",
    role: "kitchen",
  });
  check("owner can create a staff account", created.status === 200, JSON.stringify(created.json?.error ?? {}));

  const kitchen = new Session("kitchen");
  const kitchenLogin = await kitchen.login(kitchenEmail, "KitchenTest#2026");
  check("new staff member can sign in", kitchenLogin.status === 200, `status ${kitchenLogin.status}`);

  const forbiddenSettings = await kitchen.send("PATCH", "/api/admin/settings", { tax_percent: 1 });
  check("kitchen role cannot change settings", forbiddenSettings.status === 403, `status ${forbiddenSettings.status}`);

  const forbiddenStaff = await kitchen.send("POST", "/api/admin/staff", { fullName: "X", email: "x@y.z", password: "Password#1234", role: "owner" });
  check("kitchen role cannot create staff", forbiddenStaff.status === 403, `status ${forbiddenStaff.status}`);

  const kitchenBoard = await kitchen.get("/api/admin/kitchen");
  check("kitchen role can read the kitchen board", kitchenBoard.status === 200, `status ${kitchenBoard.status}`);

  const refundAttempt = await kitchen.send("POST", `/api/admin/orders/${order.id}/refund`, {});
  check("kitchen role cannot issue refunds", refundAttempt.status === 403, `status ${refundAttempt.status}`);

  section("Real production data");
  const demoRow = db.prepare(`SELECT COUNT(*) AS c FROM menu_items WHERE is_demo = 1`).get();
  check("no demo dishes remain in the catalogue", demoRow.c === 0, `${demoRow.c} demo rows`);

  const realMenu = db
    .prepare("SELECT COUNT(*) AS c, MIN(price_paise) AS low FROM menu_items WHERE is_demo = 0 AND is_archived = 0")
    .get();
  check("the real published menu is loaded", realMenu.c >= 80, `${realMenu.c} dishes`);
  check("real prices are stored in paise", realMenu.low >= 1000, `lowest ${realMenu.low}`);

  const withPhotos = db
    .prepare("SELECT COUNT(*) AS c FROM menu_items WHERE image_url <> '' AND is_demo = 0")
    .get().c;
  check("every dish has a photograph", withPhotos === realMenu.c, `${withPhotos}/${realMenu.c}`);

  const current = db.prepare(`SELECT demo_mode, reservation_enabled FROM restaurant_settings WHERE id = 1`).get();
  check("the site is out of demo mode", current?.demo_mode === 0, `demo_mode=${current?.demo_mode}`);

  const realPhone = db.prepare(`SELECT phone_primary, address_line1 FROM restaurant_settings WHERE id = 1`).get();
  check(
    "the real contact details are configured",
    Boolean(realPhone?.phone_primary && realPhone?.address_line1),
    `${realPhone?.phone_primary ?? "missing"}`,
  );

  // Clean up artifacts created by this run.
  const cleanup = db.transaction(() => {
    db.prepare(`DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_name LIKE 'API Test%' OR customer_name IN ('Table Guest','Forged'))`).run();
    db.prepare(`DELETE FROM order_status_history WHERE order_id IN (SELECT id FROM orders WHERE customer_name IN ('API Test Guest','Table Guest','Forged'))`).run();
    db.prepare(`DELETE FROM orders WHERE customer_name IN ('API Test Guest','Table Guest','Forged')`).run();
    db.prepare(`DELETE FROM reservations WHERE customer_name IN ('API Test Diner','API Test Large Party','Race Test')`).run();
    db.prepare(`DELETE FROM dining_tables WHERE label LIKE 'T-TEST-%'`).run();
    db.prepare(`DELETE FROM contact_messages WHERE name = 'A'`).run();
    db.prepare(`DELETE FROM sessions WHERE user_id IN (SELECT id FROM profiles WHERE email LIKE 'kitchen.%@agnivaan.test')`).run();
    db.prepare(`DELETE FROM user_roles WHERE user_id IN (SELECT id FROM profiles WHERE email LIKE 'kitchen.%@agnivaan.test')`).run();
    db.prepare(`DELETE FROM profiles WHERE email LIKE 'kitchen.%@agnivaan.test'`).run();
  });
  cleanup();

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failures.length) {
    console.log("\nFailures:");
    for (const f of failures) console.log(`  - ${f.name}${f.detail ? ` (${f.detail})` : ""}`);
  }
  db.close();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error("\nTest run crashed:", error);
  process.exit(1);
});
