# App Discovery: Agnivaan Grill House

## Application Type
Next.js 15 web app (customer storefront + staff back office), SQLite via better-sqlite3 (local) with optional Supabase, Razorpay payments.

## Tech Stack
Next.js 15 App Router, TypeScript, Tailwind, middleware.ts (auth guards), better-sqlite3, scrypt passwords, cookie sessions.

## User Roles
- Guest: browse menu, cart, checkout (delivery/pickup), reserve table, track order by token, contact, read policy pages.
- Customer (registered): + saved addresses, order history, reservation history, profile settings.
- Staff/Admin (owner): full back office at /admin — dashboard, analytics, orders, kitchen board, reservations, menu manager, coupons, delivery zones, staff, tables/QR, settings, first-run setup.

## Feature Map
### Browsing
- Home, about, menu (filter/search), item detail pages, gallery, faq, contact form, legal pages (privacy/terms/refund), credits.
### Ordering
- Menu customizer (modifiers), cart, checkout with delivery/pickup modes, pincode-based delivery zones, coupons, Razorpay pay link + webhook verification, order tracking by token, QR table ordering (/qr/[token]).
### Reservations
- Availability check API + reservation form.
### Account
- Register, login, account home, orders, reservations, address book, settings.
### Admin
- Order status flow, refund, kitchen board, delivery assignment, menu/categories/modifiers CRUD, coupons CRUD, tables + QR generation, staff roles, hours/settings, setup wizard, analytics charts.
- Demo banner warns content is sample data when demo mode is on.

## Navigation Structure
Site header (logo, menu, order, reservations, account), footer. Admin shell with sidebar.

## Data Entities
- profiles (auth), orders + order_items, reservations, addresses, menu categories/items/modifiers, coupons, tables, staff, settings, gallery.

## Integrations
- Razorpay (create order, verify, webhook), notifications plumbing (seeded, likely stubbed), Supabase optional.

## Error/Empty/Loading states
- Cart empty state, unavailable items, delivery-zone rejection, coupon validation errors, track lookup miss.

## Recommended Story Topics (quick depth: 5)
1. menu-browsing — home, menu search/filter, item detail (core entry; high traffic)
2. cart-checkout-order — cart, coupon, checkout, order confirm, tracking (core revenue path)
3. reservations — availability + booking form
4. account-auth — register, login, order history, address book
5. admin-back-office — admin login, orders status, kitchen board, menu manager
