# UX Walk Report — Agnivaan Grill House

Run: 2026-12-15 · URL http://localhost:3000 (production build) · session agnivaan-hl · catalog: 6 stories (quick depth)

## Results

| Story | Journey | Result |
|---|---|---|
| STORY-001 | Menu browsing (home → menu → item detail) | **pass** |
| STORY-002 | Guest order: add to cart → checkout → place order → track | **pass** |
| STORY-003 | Coupon error path | **pass** (happy path untestable — no coupons in DB) |
| STORY-004 | Table reservation | **pass with data gap** (blocked by unconfigured table capacity, honest message shown) |
| STORY-005 | Register → account → address book | **pass** |
| STORY-006 | Admin login → orders → status change → kitchen board | **pass** |

6 walked · 0 skipped · 5 pass · 1 pass-with-data-gap · 0 fail

## Global health
- **Console errors:** none on any page walked.
- **Failed requests:** none (no 4xx/5xx from app APIs).
- **Geometry audits:** desktop and mobile (390×844) clean — no page overflow, no uneven rows beyond intentional scrollable chip rows.
- **Status sync verified end-to-end:** admin status change (PENDING→CONFIRMED) reflected instantly on the customer order page.

## Findings
1. **F-003-001 (low, data)** — No active coupons exist in the database, so the coupon success path could not be verified in the UI. Server-side validation confirmed working ("That coupon code does not exist.").
2. **F-004-001 (medium, data/config)** — `dining_tables` is empty, so dine-in QR ordering and reservation capacity are unavailable; the UI correctly shows "Table capacity has not been configured yet." Owner must run Admin → Setup / Tables.
3. **F-002-001 (low, resolved as environmental)** — Two observed POST /api/orders 404s were traced to the visible browser tab having been manually navigated to google.com mid-test; direct API reproduction returns 200 with a valid payload (test order AGH261215-2841 created). No app defect.
4. **F-006-001 (suggestion)** — Admin dashboard greeting "GOOD TO SEE YOU, RESTAURANT" reads oddly; could use the owner's name.

No code defects found → no quick fixes or issues filed.

## Second pass: admin managers (same day)
All 10 admin pages walked: analytics, menu, coupons, delivery, staff, tables, reservations, customers, settings, setup — every one renders with zero console errors and zero failed requests.
- Full coupon lifecycle verified end-to-end via UI: create (TEST10, 10%, min ₹200) → activate → customer applied it at checkout (−₹27.90, GST recalculated, total ₹263.66) → order placed honoring it server-side (AGH261215-3547) → delete attempt correctly deactivated it instead, because it had a redemption, with a clear toast explaining why. By design, working as intended.
- Test coupon left in DB inactive (is_active=0) — safe to delete anytime from Admin → Coupons.

## Third pass: live configuration + delivery & reservations end-to-end (same day)
Configured the owner-data gaps through the admin UI, then re-tested:
- **Delivery zone** created: Giridih Town · pin 815301 · ₹30 · min ₹199 · 40 min ETA (placeholder values — owner should set real charges).
- **4 tables** created (T1–T4: 2/4/4/6 seats = 16) with QR codes and all active.
- **Delivery ordering verified end-to-end:** enabled `delivery_enabled` in Settings → DELIVERY option appeared at checkout with address + COD → order AGH261215-1440 placed, bill correct (₹558 + GST ₹27.90 + delivery ₹30 = ₹615.90), status UNPAID, "Home delivery" shown.
- **Reservations verified end-to-end:** enabled `reservation_enabled` → slot picker with live seat counts appeared → booked 4 guests for Dec 17, 8:30 PM → instant confirmation AGH-R8957Q; remaining seats correctly dropped to 12 for overlapping slots; booking visible in Admin → Reservations (UPCOMING 1).
- **“No slots remain” for today is correct behavior** (it was 16:22 IST; all same-day slots fall inside the 60-minute lead time). Verified via API: tomorrow exposes 12 slots.
- Remaining owner-data gap: **online payment (Razorpay keys) still off** — the only feature that cannot be tested without real keys.

## Fourth pass: payment system removed + critical bug found & fixed (same day)
- **Online payment (Razorpay) removed from the live experience:** `online_payment_enabled=0`, no keys in env; checkout payment section shows only cash options (COD for delivery, Pay-at-pickup for pickup) with the honest "Card / UPI payments appear here once the owner adds Razorpay keys" note. Orders settle by cash at counter/door.
- **CRITICAL BUG FOUND & FIXED (F-007-001):** saving any Settings tab silently turned OFF every toggle in other tabs (form submitted explicit `false` for un-rendered checkboxes), which broke checkout completely (empty fulfilment list, Place Order disabled). Fixed in `components/admin/settings-panel.tsx` to iterate only rendered checkboxes; typecheck + rebuild + regression test (save Reservations tab → service toggles survive) all pass.
- Settings state now: accepting orders / delivery / pickup / dine-in / COD / reservation alerts ON; online payment OFF.

## Not verified
- Razorpay live payment flow (no keys configured — payment section honestly says so).
- Coupon success path, delivery zones, dine-in QR — all blocked on owner-entered data.
- Admin managers beyond orders/kitchen (menu, coupons, staff, tables, settings, analytics) not walked this run.
- Screenshots not vision-checked: look_at_image returned HTTP 403 (service refused); layout claims rest on DOM geometry audits instead.

## Evidence
docs/ux-walker/shots/STORY-001..006/*.png (menu desktop+mobile, cart, checkout, coupon error, order confirm, track, admin dashboard, order detail, kitchen board)
