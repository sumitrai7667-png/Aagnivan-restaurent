# Deployment guide — Agnivaan Grill House

Everything below is written so the site can go live with real credentials, without editing source
code. Nothing here is a simulation: each step is the real configuration path.

---

## 0. Before you deploy

Checklist for the technical handover:

- [ ] `npm run build` succeeds locally (`✓ Compiled successfully`).
- [ ] `npm run test:api` and `npm run test:e2e` pass against the local build.
- [ ] `.env.example` copied to your hosting environment and every required value filled.
- [ ] `AUTH_SECRET` is 32+ random characters, unique per environment.
- [ ] Owner has completed `Admin → Setup & launch` (or will complete it after the first deploy).
- [ ] Demo content purged (Setup & launch → *Remove all demo data*).

---

## 1. Vercel (application hosting)

1. Push this repository to GitHub/GitLab.
2. Vercel → **Add New… → Project** → import the repository.
   - Framework preset: **Next.js**
   - Build command: `npm run build`
   - Output: default
   - Node.js version: **22.x**
3. **Environment variables** (Production + Preview):

   | Name | Required | Notes |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SITE_URL` | yes | `https://agnivaangrillhouse.com` — used for canonicals, QR codes, payment callbacks |
   | `AUTH_SECRET` | yes | 32+ random chars |
   | `DATABASE_PATH` | no | Only for the bundled runtime. On Vercel the filesystem is **ephemeral** — you must use Supabase (§2) or another durable Postgres. |
   | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_ENV` | for payments | `RAZORPAY_ENV=test` until the owner approves live |
   | `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_API_VERSION` | for WhatsApp | Meta Cloud API |
   | `EMAIL_API_URL`, `EMAIL_API_KEY`, `EMAIL_FROM` | for e-mail | any transactional provider exposing an HTTP API |
   | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | optional | Only if you embed Maps via the API |
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | for Supabase | §2 |

4. Deploy, then add the domain in **Settings → Domains** and point DNS.
5. Re-deploy after adding variables (Vercel only injects them at build time).

> **Important:** do not deploy the SQLite runtime to Vercel expecting persistence. Serverless
> instances are ephemeral and not shared. Use Supabase Postgres (§2) in production.

---

## 2. Supabase (production database, auth and storage)

### 2.1 Create the project

1. <https://supabase.com/dashboard> → **New project** (region: Mumbai `ap-south-1` for latency).
2. Copy from **Project Settings → API**: `Project URL`, `anon public` key, `service_role` key.

### 2.2 Apply the schema

The migrations mirror the local schema exactly.

```bash
npm i -g supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase db push            # applies supabase/migrations/0001..0003
psql "$SUPABASE_DB_URL" -f supabase/seed.sql            # settings row, hours, templates, checklist
psql "$SUPABASE_DB_URL" -f supabase/seed-content.sql    # the real menu, hours, gallery, policies
```

Or paste, in order, into the Supabase **SQL Editor**:
`0001_init.sql` → `0002_orders.sql` → `0003_rls.sql` → `seed.sql` → `seed-content.sql`.

`seed-content.sql` holds the restaurant's real content: 89 dishes with their published names and
prices, the 11:30 am – 11 pm hours, the gallery, the home-page highlights and the three policy
documents (see `SOURCES.md`). Regenerate it from your working database at any time:

```bash
npm run db:export-supabase
```

Verify RLS is on for every table:

```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;
```

### 2.3 Create the first owner

1. Supabase → **Authentication → Users → Add user** with the owner's e-mail and a strong password.
2. Insert their profile + role (SQL Editor):

```sql
insert into public.profiles (id, email, full_name, phone)
values ('<auth-user-uuid>', 'owner@example.com', 'Restaurant Owner', null);

insert into public.user_roles (user_id, role)
values ('<auth-user-uuid>', 'owner');
```

3. Everyone else is added from **Admin → Staff & roles** (server-side, service role).

### 2.4 Storage bucket for food photography

```sql
insert into storage.buckets (id, name, public) values ('restaurant-media', 'restaurant-media', true)
on conflict (id) do nothing;
```

`lib/supabase/admin.ts` → `uploadImage()` validates MIME type (JPEG/PNG/WebP/AVIF/SVG) and size
(≤5 MB) before uploading and returns the public URL to store in `menu_items.image_url` or
`gallery_images.url`.

### 2.5 Wiring the app to Supabase

The full schema, RLS and clients ship with this project. Two data-access options:

- **Adapter pass (recommended before launch):** point `lib/db/*` at the Postgres connection
  (`postgres`/`pg` driver, same SQL — placeholders change from `?` to `$1`) and keep every domain
  module untouched. All queries are already ANSI SQL.
- **Server routes with the service role:** for privileged writes (orders, payments, reservations)
  call `supabaseAdmin()`; RLS then protects direct browser access for reads.

Until one is done, production must not be pointed at the ephemeral filesystem — run the app on a host
with a persistent disk (VPS/Docker) if you need a same-day launch, and migrate afterwards.

---

## 3. Razorpay (payments)

1. Create an account at <https://dashboard.razorpay.com> and complete KYC (required for live).
2. **Settings → API Keys → Generate key** (start in **Test Mode**).
   - `RAZORPAY_KEY_ID` = `rzp_test_…`
   - `RAZORPAY_KEY_SECRET` = the secret shown once
3. **Settings → Webhooks → Add New Webhook**
   - URL: `https://<your-domain>/api/webhooks/razorpay`
   - Secret: generate a long random string → `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`
4. Set `RAZORPAY_ENV=test` and run a real test payment with a Razorpay test card/UPI id.
   Order status must flip to **paid** only after `/api/payments/verify` or the webhook.
5. When the owner approves: switch to live keys, set `RAZORPAY_ENV=live`, re-add the webhook with the
   live secret, and enable **Admin → Settings → Service → Online payment**.

Never commit keys. Never place the secret in a `NEXT_PUBLIC_*` variable.

---

## 4. WhatsApp Business notifications (Meta Cloud API)

1. Create a Meta Business app → add **WhatsApp** → get a phone number ID.
2. Generate a permanent System User access token with `whatsapp_business_messaging`.
3. Set `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_API_VERSION` (default `v21.0`).
4. Message templates: the code sends plain text to the customer's number via the Cloud API. For
   production at scale, register **UTILITY templates** in WhatsApp Manager and switch
   `lib/notifications/index.ts` to template messages (the provider call is isolated in one function).
5. Only message customers who placed that order/booking (transactional). Never use this for
   marketing without opt-in.

Delivery is recorded only when the provider returns a message id. Without credentials, rows are
`skipped_unconfigured`; in demo mode `suppressed_demo`.

---

## 5. E-mail notifications

Any provider with an HTTP JSON API (Resend, Postmark, SES-via-API…) works:

```
EMAIL_API_URL=https://api.resend.com/emails
EMAIL_API_KEY=re_…
EMAIL_FROM="Agnivaan Grill House <orders@yourdomain.com>"
```

The request body is `{ from, to[], subject, text }` (see `sendEmail()` in
`lib/notifications/index.ts`). Verify the sending domain with the provider first (SPF/DKIM).

---

## 5b. Photography and the credits page

All photography is stored locally under `public/images/` (no hotlinking, no external CDN needed):

- `public/images/restaurant/` — the restaurant's own photograph(s).
- `public/images/menu/` — one picture per dish (900 px, ~40–90 KB).
- `public/images/gallery/` — gallery pictures (1400 px).
- `public/photo-credits.json` — author, licence and source for every openly licensed file; this
  file powers the public `/credits` page, which is how the CC BY / CC BY-SA attribution is
  satisfied. If you replace a picture with your own, remove its entry here.

Re-fetch, verify and compress in one go:

```bash
npm run photos && npm run photos:optimize && npm run check:images
```

`check:images` fails loudly if any dish points at a missing or undecodable file, so run it after
any content import.

## 6. Google Maps

1. Get the restaurant's real place pin from Google Maps (owner must confirm it).
2. **Share → Embed a map → Copy HTML**, then copy only the `src="…"` URL into
   **Admin → Settings → Contact & location → Google Maps embed URL**.
3. Paste the share link into **Google Maps link** (used by "Get directions").
4. Optionally set `latitude` / `longitude` in the database for local SEO.

An API key is only needed if you replace the iframe with the Maps JavaScript SDK.

---

## 7. Google Analytics

1. Create a GA4 property, copy the measurement ID (`G-XXXXXXX`).
2. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` **or** Admin → Settings → SEO & analytics.
3. The script is injected only when an ID exists; IP anonymisation is on.
4. Publish a cookie/consent notice if your jurisdiction requires it; the privacy policy already
   mentions analytics cookies.

---

## 8. Local SEO

- `app/sitemap.ts` and `app/robots.ts` are dynamic; canonicals come from `NEXT_PUBLIC_SITE_URL`.
- Restaurant JSON-LD on the home page uses only configured data (no ratings, no fake reviews).
- Menu item JSON-LD is emitted for real (non-demo) dishes only.
- After launch: add the domain to **Google Search Console**, submit `/sitemap.xml`, and complete the
  Google Business Profile with the same address/phone as the site.

---

## 9. Backups and recovery

**Supabase (production)**
- Automated daily backups on paid plans: **Database → Backups**. Test a restore quarterly.
- Extra safety: `supabase db dump -f backup-$(date +%F).sql` to an encrypted off-site location.

**Bundled SQLite runtime (local/staging)**
- Copy `.data/agnivaan.db` (plus `-wal`, `-shm` after stopping the server), or run
  `scripts/db-backup.mjs`.

**Recovery drill**

```bash
# Postgres
supabase db reset --db-url "$SUPABASE_DB_URL"
psql "$SUPABASE_DB_URL" -f backup-YYYY-MM-DD.sql

# SQLite
# stop the server, restore the .db file, `npm run db:sync`, restart
```

Keep `.data/owner-credentials.txt` out of version control (it is git-ignored) and rotate the owner
password after any handover.

---

## 10. Post-deploy verification

Run these against the deployed URL (no credentials needed for the first two). Also open `/menu` and
confirm the dish photographs load — they are served through the Next.js image optimiser from
`public/images/`, so a wrong `images.deviceSizes` setting is visible there immediately:

```bash
curl -I https://<domain>/                      # 200
curl -s https://<domain>/sitemap.xml | head    # sitemap present
curl -s -o /dev/null -w "%{http_code}\n" https://<domain>/admin   # 307 → staff login
```

Then, signed in as owner: place a test order (pay at pickup), advance it through the kitchen board,
make a reservation, download a table QR and scan it with a phone, and check
**Admin → Setup & launch** shows 100% with zero demo rows.
