# Owner handover — Agnivaan Grill House

**Prepared for:** the owner / management of Agnivaan Grill House, House 336, 2nd Floor, Power House
Road, near SSVM School, Madhupur, Barganda, Giridih, Jharkhand 815302.
**Status:** the site runs on the restaurant's **real published content** — the full menu with prices,
the opening hours, the phone number and address. Everything below is either already live or a
field only you can confirm.

---

## 1. What is already live (from your own listings)

| Data | What the site shows | Where it came from |
| --- | --- | --- |
| Menu | All 9 sections and 89 dishes with your own names, descriptions and prices (₹20 to ₹759) | Your Zomato listing |
| Hours | 11:30 am – 11:00 pm, Monday to Sunday | Your Zomato listing |
| Phone | +91 98350 79963 (calls, WhatsApp buttons) | Your Zomato listing |
| Address | House 336, 2nd Floor, Ward 10, Power House Road, near SSVM School, Madhupur, Barganda, Giridih 815302 | Your Zomato listing |
| Map | Correct pin at 24.195492, 86.309598 | Your Zomato listing |
| Tagline | “Flames meet flavour.” | Your Facebook page |
| Socials | Instagram / Facebook links | Your profiles |
| Policies | Privacy, Terms, Cancellation & Refund — written for this restaurant, its address, phone, GST and payment flow | Prepared for you |
| Serving options | Chilli dishes offer Dry / Gravy; Honey Chilli Potato offers spicy / non-spicy | Stated on your listing |
| Photography | One photograph of your restaurant, plus openly licensed pictures of the same dishes | Yours + Wikimedia Commons (credited on `/credits`) |

Every item above is re-checkable in [`SOURCES.md`](SOURCES.md). Nothing was invented — where the
public record is silent, the field is empty and the feature stays off rather than showing a guess.

---

## 2. What only you can tell us (4 items)

These are the only things still blank. Each takes a few minutes in **Admin → Settings**.

### a. Restaurant e-mail address
Currently empty, so e-mail confirmations are off (WhatsApp/phone still work). Add it in
**Settings → Contact & location**, then switch e-mail notifications on.

### b. Your tables and seat counts
Reservations and QR table ordering need real tables. **Admin → Tables**: add each table (T1, Window
2 …) with its seat count, then print the QR cards. Until you do:
- the reservations page shows a “call us” card instead of a slot grid,
- dine-in QR ordering stays inactive.

### c. Delivery areas and charges
Online delivery is **switched off** because no delivery charge or area was ever published. If you
deliver yourself, add in **Admin → Delivery**: PIN prefix (e.g. `815301`), charge, minimum order and
delivery time; then enable **Settings → Service → Delivery**. If delivery stays with Zomato/Swiggy,
leave it off — the website then handles pickup and dine-in, and sends delivery customers to the
apps/call.

### d. Your own photographs and logo
The temporary logo is at `/brand/logo.svg` (replace it in Settings → Identity). Dish pictures are
representative pictures of the same dishes, credited on `/credits`. Yours will always sell better —
upload them in **Settings → Gallery** and per dish in **Menu**.

### Also worth confirming (5 minutes each)
- **GST**: the site charges 5% (the standard rate for restaurant service) and labels it “GST”. Confirm
  the rate with your accountant and change it in Settings → Service if needed.
- **Packaging / service charge**: both are ₹0. Set them if you charge them.
- **Policies**: the three documents are written and published; have your adviser read them once.
- **WhatsApp number**: +91 98350 79963 is used for WhatsApp buttons. Confirm it is on WhatsApp
  Business, or clear the field.

---

## 3. What the platform does

| Area | Delivered |
| --- | --- |
| Public site | Home, Menu, Dish detail, About, Gallery, Photography credits, Reservations, Order online, Cart, Checkout, Order tracking, Login, Register, Account (profile, orders, bookings, addresses, settings), Contact, FAQ, Privacy, Terms, Cancellation & Refund |
| Ordering | Pickup and dine-in QR live today; delivery ready to switch on; guest checkout; coupons; server-verified totals |
| Payments | Cash on pickup/at table today; Razorpay (UPI, cards, net banking) ready once keys are added; refunds |
| Reservations | Hybrid: auto-confirm when seats exist, staff approval when they do not, concurrency-safe |
| Admin | Dashboard, orders, kitchen board, reservations, menu + options, tables + QR, customers, coupons, delivery, staff & roles, analytics, settings, launch checklist |
| Notifications | WhatsApp + e-mail templates for every order and booking event, with honest delivery status |
| Languages | English + Hindi (menu names translated, all owner-editable copy bilingual) |
| SEO | Per-page metadata, canonicals, sitemap, robots, Restaurant JSON-LD — no invented ratings |
| Security | Hashed passwords, session cookies, CSRF, role checks, rate limits, audit log, RLS schema for production |
| Quality | 56 API/integration tests, 41 browser tests, responsive audit at four screen sizes — all passing |

---

## 4. Launch checklist (about 30 minutes)

1. Deploy using `DEPLOYMENT.md` (Vercel + Supabase). The Supabase path ships with a seed file that
   contains this same real menu.
2. Sign in at `/admin/login` with the owner account.
3. **Settings → Identity**: confirm the trading name and tagline; upload your logo.
4. **Settings → Contact**: add the e-mail address; confirm phone, address and the Maps embed.
5. **Settings → Service**: confirm GST, packaging, service charge; switch on what you offer.
6. **Tables**: add your tables with seat counts, print the QR codes, stick them on the tables.
7. **Delivery** (only if you deliver yourself): add areas and charges, then enable.
8. **Staff & roles**: create accounts for manager, front desk, kitchen and delivery.
9. Place one test order (pickup) and move it through the kitchen board.
10. Scan a table QR and place a dine-in test order.
11. **Setup & launch**: check every item is green, then **Mark site as live**.
12. Submit `/sitemap.xml` in Google Search Console; complete the Google Business Profile with the same
    phone and address.

---

## 5. Training: the first week

**Front desk (10 min).** Reservations → approve or reject pending requests with a short note →
*Seated* → *Complete*. Orders → confirm today's new orders.

**Kitchen (5 min).** `/admin/kitchen` on a tablet: *Mark Confirmed* → *Mark Preparing* → *Mark Ready*.
Keep the sound on.

**Manager (15 min).** Turn a dish off when it sells out; add a dish; refunds; close-of-day analytics.

**Owner.** Settings, staff, coupons, monthly backup check.

---

## 6. Data and privacy commitments

- No invented dish, price, phone number, hour, delivery charge or review is on this site.
- Dish photographs are openly licensed pictures of the same dishes, credited publicly on `/credits`.
- Customer phone numbers never appear publicly; staff see them only inside an order.
- Card details never touch this system — Razorpay handles them.
- Nothing is marked “delivered” or “sent” unless the provider confirmed it.

---

## 7. Backups

- **Production (Supabase):** daily automated backups; do a quarterly restore test.
- **Extra:** weekly `supabase db dump` saved off-site (encrypted).
- **Local/staging:** `.data/agnivaan.db` is the whole database (copy it with `-wal`/`-shm` after
  stopping the server).
- Keep the owner password in a password manager; rotate it after any staff change.

---

## 8. Honest limitations

1. The delivered build runs on the bundled database runtime. The Supabase Postgres schema, RLS
   policies and a content seed ship with it; wiring the data layer to your Supabase project is the one
   remaining technical task (`DEPLOYMENT.md` §2).
2. Payments, WhatsApp and e-mail are implemented but not yet exercised against live provider accounts —
   they need your credentials and one test transaction.
3. Menu photographs are representative (credited), not photographs of your kitchen.
4. The admin console is in English; customer-facing Hindi covers the menu, checkout, reservations and
   all editable content.

---

## 9. Who to contact

Technical support, changes and hosting queries: your development contact (details to be filled in on
delivery). Please quote the order number or the admin screen when reporting an issue.
