# Agnivaan Grill House â€” restaurant website, ordering and management platform

A complete, working restaurant platform for **Agnivaan Grill House**, Barganda Chowk, Power House
Road, Near SSVM, Giridih, Jharkhand 815301.

It is not a landing page: it ships a customer storefront, a server-authoritative ordering engine
(delivery / pickup / dine-in QR), a hybrid table-reservation system, a staff back office with
role-based access, Razorpay payment verification, notification plumbing, and a first-run setup
wizard for the owner.

> **Data integrity is the rule that shapes this codebase.** No dish name, price, discount, phone
> number, e-mail, opening hour, delivery charge, table capacity or review in this project was
> invented. The menu, hours and contact details are the restaurant's own published data, traced to
its source in `SOURCES.md`. What could not be verified (e-mail address, table count, delivery
charges) is an empty field the owner fills in, or a feature that stays off with an honest
message. See [Data integrity](#data-integrity) and [SOURCES.md](SOURCES.md).

---

## Quick start (local)

```bash
# 1. Install
npm install

# 2. Environment
copy .env.example .env.local        # Windows
# cp .env.example .env.local        # macOS / Linux
#   â†’ set AUTH_SECRET to 32+ random chars:
#     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 3. Create the database, owner account and the real restaurant content
npm run db:reset
#   â†’ prints the owner e-mail + password and writes .data/owner-credentials.txt

# 4. Run
npm run dev            # http://localhost:3000  Â·  admin at /admin
```

Owner sign-in: `http://localhost:3000/admin/login` with the credentials from step 3.

The database comes up with the restaurant's **real published content**: 89 dishes with their own
names, descriptions and prices, the 11:30 am to 11 pm hours, the verified phone number and
address, and the three policy documents. Every fact is traced to its source in `SOURCES.md`.

```bash
npm run db:seed    # re-apply the real content to an existing database
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on :3000 |
| `npm run build` / `npm run start` | Production build / server |
| `npm run typecheck` | TypeScript, no emit |
| `npm run db:reset` | Recreate the database, seed demo data, create the owner |
| `npm run db:sync` | Apply `lib/db/schema.sql` to an existing database (non-destructive) |
| `npm run db:seed` | Seed an existing empty database |
| `npm run test:api` | 51 API/integration tests against a running server |
| `npm run test:e2e` | 35 browser tests (Playwright + installed Chrome) |
| `npm run test:layout` | Responsive/a11y layout audit at 4 viewports |

---

## What is implemented

### Customer storefront
- **Home** â€” cinematic hero, live availability badge, featured dishes from the database, gallery,
  reservation band, location/map, testimonials *(only approved reviews; the section is hidden
  when none exist)*, structured data.
- **Menu** â€” server-priced dishes, category tabs, veg/non-veg filter, search, sorting, live
  availability, DEMO badges.
- **Dish detail** â€” modifier groups (portion, add-ons) priced server-side, kitchen notes, allergens
  notice, related dishes.
- **Cart & checkout** â€” localStorage cart for speed, but **every rupee is recalculated on the
  server**: item prices, modifier prices, coupon validity, delivery zone fee, minimum order, tax,
  packaging, service charge.
- **Three fulfilment modes** â€” home delivery (zone + PIN code), restaurant pickup, **dine-in QR**
  with a per-table unguessable token.
- **Order tracking** â€” non-guessable link, status timeline, printable bill, cancel/pay-again
  actions, guest lookup by order number + phone.
- **Reservations** â€” slot grid generated from the owner's opening hours, instant confirmation when
  capacity allows, staff approval when it does not, concurrency-safe (see below).
- **Accounts** â€” register/sign in, profile, saved addresses, order history, reservation history,
  password change. Guest checkout always available.
- **Content pages** â€” About, Gallery, Contact (enquiry form â†’ database), FAQ, Privacy, Terms,
  Cancellation & Refund.
- **Bilingual** â€” English + Hindi switcher, Hindi copy for navigation, checkout, reservation form,
  validation and all owner-editable content.

### Staff back office (`/admin`)
Overview KPIs and 14-day revenue chart Â· Orders with date/status/payment/type filters and a
status log Â· Kitchen board (auto-refresh, chime, one-tap advance) Â· Reservations (approve / reject /
seat / complete / no-show) Â· Menu manager with categories and modifier groups Â· Tables & printable
QR codes Â· Customers Â· Coupons Â· Delivery zones Â· Staff & roles Â· Analytics Â· Settings (identity,
contact, copy, taxes, service toggles, reservations, hours, gallery, SEO, integrations) Â· Setup &
launch checklist.

### Security
- Session cookies are `httpOnly`, `sameSite=lax`, `secure` in production; sessions are stored hashed
  (SHA-256) with expiry and are revoked on password change/deactivation.
- Passwords hashed with `scrypt` (N=16384, r=8, p=1) and compared in constant time. Policy: â‰¥10
  chars, letter + number.
- **CSRF**: same-origin/Sec-Fetch-Site check **plus** a double-submit token compared server-side.
  (See `lib/http.ts`; a middleware bug that echoed the token as a response header was found by the
  test suite and fixed â€” `middleware.ts` explains why it must not be echoed.)
- **RBAC** enforced in the database session, never from the client: `lib/auth/session.ts` permission
  matrix + `requireAdminApi()` on every admin mutation.
- Server-authoritative pricing, coupon limits and seat capacity inside write-locked transactions
  (`tx()` uses `BEGIN IMMEDIATE`).
- Payment: Razorpay order created server-side, HMAC signature verified with `timingSafeEqual`,
  webhook verified over the raw body, `UNIQUE` provider ids + idempotent capture to stop duplicates.
- Rate limits (database-backed) on login, register, orders, quotes, reservations, lookups, contact
  and address changes.
- Zod validation on every input; prices never accepted from the browser; image URLs restricted to
  `https://` or `/images/`.
- Audit log for admin mutations; notifications record the provider's real status â€” nothing is ever
  marked "delivered" without the provider confirming it.
- Security headers in `next.config.ts`; `robots.ts` excludes `/admin`, `/account`, `/api`, `/qr`.

---

## Data integrity

| Situation | What the app does |
| --- | --- |
| No phone / e-mail / hours configured | Shows "to be confirmed" text; no invented values; `tel:`/WhatsApp links stay hidden |
| No menu yet | Honest empty state with an owner-facing hint, not fake dishes |
| Reservations not configured | Slot grid is replaced by a "call the restaurant" card |
| Online payments without keys | Option is hidden; checkout offers the methods the owner enabled |
| Demo content (none is shipped) | `is_demo = 1`, **DEMO** badge in UI, global demo banner, one-click purge |
| The shipped menu, hours and contact details | The restaurant's own published data, sourced in `SOURCES.md` |
| Testimonials | Only `is_approved = 1` reviews; section hidden when empty |
| Structured data | No `aggregateRating`, no fake reviews, no invented amenities |
| Notifications | `skipped_unconfigured` / `suppressed_demo` instead of a fake "sent" |

The onboarding checklist (`Admin â†’ Setup & launch`) is **derived from live data**, so it cannot
claim a step is done when the underlying configuration is missing.

---

## Architecture

```
app/
  (site)/                 customer routes (home, menu, cart, checkout, order, account, legalâ€¦)
  admin/                  staff console (own layout, own login)
  api/                    route handlers (orders, payments, reservations, auth, adminâ€¦)
components/               ui primitives, layout, menu, cart, checkout, admin, brand
lib/
  db/                     SQLite runtime + canonical schema.sql
  auth/                   password hashing, sessions, RBAC, admin guards
  payments/               Razorpay (order create, signature, webhook, refund)
  notifications/          templated WhatsApp/e-mail delivery with honest status
  admin/                  analytics queries
  shared/                 browser-safe status vocabulary (labels, transitions)
  supabase/               Supabase client + service-role client + storage upload
  pricing.ts coupons.ts orders.ts reservations.ts settings.ts content.ts â€¦
supabase/migrations/      Postgres schema + RLS for production
scripts/                  db-reset, db-seed, db-sync
tests/api Â· tests/e2e     integration + browser suites and layout audit
```

**Two runtimes, one schema.** The app runs out of the box on an embedded SQLite database
(`lib/db/schema.sql`) so it can be demonstrated and tested with zero external accounts. The
production target is Supabase Postgres: `supabase/migrations/0001â€¦0003` recreate the same tables,
constraints, indexes and RLS policies, and `lib/supabase/admin.ts` provides the service-role client
and Storage upload. **Switching the data-access layer to Supabase is the one integration that still
needs credentials and a short adapter pass** â€” see `DEPLOYMENT.md` Â§2. Every SQL statement in the
domain modules is plain ANSI SQL (`?` placeholders) and maps 1:1 to the Postgres schema.

---

## Testing

The suites run against a real server and the real database.

```bash
npm run build && npm run start   # or: npm run dev
npm run test:api                 # 51 passed
npm run test:e2e                 # 41 passed (uses installed Chrome)
npm run test:layout              # clean at 1440 / 1280 / 834 / 390 px
```

Coverage highlights: guest checkout and server-side totals (including a tampered client price being
ignored), CSRF rejection, forged Razorpay signature rejection, invalid webhook signature, reservation
capacity race (6 parallel bookings never overbook), role permissions (kitchen cannot change settings,
create staff or refund), QR token forgery, invalid status transitions, order lookup with wrong phone,
empty/error states, mobile drawer, and a per-viewport layout/overflow/labelled-input audit.

---

## Known limitations (stated honestly)

1. **Supabase is not wired as the live data source yet** â€” schema, RLS and helpers are provided;
   the running app uses the bundled SQLite runtime. See `DEPLOYMENT.md` Â§2.
2. **No payment, WhatsApp or e-mail credentials were supplied**, so those paths are implemented and
   unit-exercised but not verified against the live providers. Everything fails closed and is logged.
3. **No MCP servers** (Supabase, GitHub, Playwright, Figma, Context7) were available in this
   environment; verification used the local Chrome + the node test suites instead.
4. **Four owner-only facts are still blank**: the restaurant e-mail address, the table list, the
   delivery areas/charges and its own photography. Until they are added, e-mail notifications,
   online delivery and QR table ordering stay off with an honest message. See `OWNER_HANDOVER.md`.
5. **Menu photographs are representative** — openly licensed pictures of the same dishes, credited
   on `/credits` (see `SOURCES.md`). They are not photographs of this kitchen.
6. Admin UI is English-only; customer-facing Hindi covers navigation, checkout, reservation and
   editable content.
7. In-memory/DB rate limiting suits a single region; swap in Redis/Upstash for multi-region scale
   (the interface is one function).

## Documentation

- [`DEPLOYMENT.md`](DEPLOYMENT.md) â€” Vercel + Supabase + Razorpay + WhatsApp + e-mail + analytics.
- [`SOURCES.md`](SOURCES.md) — where every menu item, price, hour and photograph came from.
- [`ADMIN_GUIDE.md`](ADMIN_GUIDE.md) â€” every admin screen, roles, daily operations.
- [`OWNER_HANDOVER.md`](OWNER_HANDOVER.md) â€” what is done, what the owner must supply, launch
  checklist, backups.
- [`.env.example`](.env.example) â€” every environment variable, with guidance.
#   A a g n i v a n - r e s t a u r e n t  
 