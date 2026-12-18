# Admin guide — Agnivaan Grill House

Sign in at **`/admin/login`**. Only accounts with a staff role can get in; customers are redirected
back to the public site. Everything you change is saved immediately and appears on the public site.

---

## 1. Roles and what each one can do

| Capability | Owner | Manager | Front desk | Kitchen | Delivery |
| --- | :-: | :-: | :-: | :-: | :-: |
| Dashboard + orders (view) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Change order status | ✅ | ✅ | ✅ | ✅ | ✅ |
| Kitchen board | ✅ | ✅ | – | ✅ | – |
| Reservations / check-ins | ✅ | ✅ | ✅ | – | – |
| Menu & prices | ✅ | ✅ | – | ✅ | – |
| Tables & QR codes | ✅ | ✅ | – | – | – |
| Coupons | ✅ | ✅ | – | – | – |
| Delivery zones | ✅ | ✅ | – | – | – |
| Customers | ✅ | ✅ | ✅ | – | – |
| Refunds | ✅ | ✅ | – | – | – |
| Analytics | ✅ | ✅ | – | – | – |
| Staff & roles | ✅ | – | – | – | – |
| Settings / launch | ✅ | – | – | – | – |

Permissions are checked on the server for every action, so a hidden button is not the only
protection. Menu/tables tabs simply do not exist for roles that cannot use them.

---

## 2. First run: the setup wizard

**Admin → Setup & launch** is a checklist derived from your live data. It cannot show 100% until the
underlying configuration really exists.

1. **Identity & brand** — trading name, brand name, logo URL, hero/about images, hero copy (English
   + Hindi). Leave the logo empty to keep the built-in flame mark.
2. **Contact & location** — verified phone, WhatsApp, e-mail, address, Google Maps link + embed URL.
   Nothing is published until you type it.
3. **Opening hours** — set each day or mark it closed. Hours drive the "Open now" badge, reservation
   slots and the schema.org data.
4. **Service & charges** — GST rate and label, service charge, packaging, minimum order, delivery fee,
   and the toggles for delivery / pickup / dine-in / cash on delivery / online payment.
5. **Reservations** — enable, slot interval, hold duration, max party, how far ahead, lead time.
6. **Menu** — add real categories and dishes with prices.
7. **Tables** — add the real tables and seat counts; print each QR code.
8. **Delivery** — add the real delivery areas with PIN prefixes and charges.
9. **Integrations** — the panel shows exactly which credentials are still missing (Razorpay,
   WhatsApp, e-mail, Maps, analytics, Supabase).
10. **Remove all demo data**, then **Mark site as live**. Going live is refused while demo dishes
    remain or the phone/e-mail/tax/menu are missing.

---

## 3. Day-to-day: orders

### Orders screen
- Filters: **Today / Yesterday / 7 days / 30 days / custom range**, status, payment status, order type
  (delivery, pickup, dine-in), plus search by order number, name or phone.
- A red **new** chip marks orders that still need confirmation. The sidebar badge shows how many are
  waiting.
- Open any order to see the bill, customer, address, payment attempts, status log and actions.

### Status flow (enforced)
```
pending → confirmed → accepted → preparing → ready → (out_for_delivery) → completed
       ↘ cancelled                                  ↘ refund_requested → refunded
```
Invalid jumps are rejected with an explanation, so a completed order cannot be "un-completed" by a
mis-click. Cancelling a paid order automatically marks it **refund pending** so nobody forgets it.

### Kitchen board
Big, touch-friendly tickets in four columns (New → Accepted → On the grill → Ready). It refreshes
every 15 seconds, and plays a chime when a new ticket arrives (toggle with **Sound on/off**).
**Print** prints the board for the pass.

### Refunds
Available on paid orders to owners and managers. Online refunds go through Razorpay (5–7 working
days to the customer's statement); cash refunds must be handed over physically and are recorded here.
Every refund is written to the audit log.

---

## 4. Reservations (front desk)

- **Awaiting approval** lists requests that could not be auto-confirmed because the party was larger
  than the remaining seats. Add a note (e.g. "only the terrace is free at 8 pm"), then **Confirm** or
  **Reject** — the customer is notified through the configured channels.
- **Seated** / **Complete** / **No show** keep the floor plan accurate during service.
- The system never overbooks: confirming a booking re-checks capacity at that moment. If it cannot
  fit, you will be told to choose another slot or reduce the party.
- **Exact date** + **Today/Tomorrow** buttons make service-time filtering quick.

---

## 5. Menu management

- **Add dish**: name (English + Hindi), description, category, price in ₹, food type
  (veg / non-veg / contains egg), prep time, spice level, image URL, and the flags *Available now*,
  *Show on the homepage*, *This is a combo*.
- The **Available** switch on the list is the fastest way to stop selling a dish for the evening — it
  disappears from ordering immediately while past orders keep their record.
- **Archive** hides a dish without deleting it (keeps order history intact). Deleting a dish that
  appears in past orders archives it automatically.
- **Options** (per dish) — add groups such as *Portion* or *Add-ons* with optional/required rules and
  per-option prices. Guests cannot add a dish with a required group until they choose.
- **Categories** — add the real sections (Live Grill, Tandoor, Combos…). A category with dishes
  cannot be deleted; move or archive the dishes first.

---

## 6. Tables & QR codes

- Add a table with its label (T1, Window 2…) and seat count. **Seat counts feed reservation
  capacity** — keep them accurate.
- **Show QR** opens the printable card; download the SVG and print at ~60 mm for a table stand.
- **New code** regenerates the token (old printed codes stop working) — use it if a code leaks.
- Turning a table off stops its QR code and removes it from reservation capacity immediately.
- A QR contains an unguessable token; it is impossible to edit the link to order onto, or read,
  another table.

---

## 7. Coupons

Create real offers only. Each coupon supports percentage or fixed discount, minimum order, maximum
discount cap, start/expiry dates, total uses, uses per phone number, and which order types it applies
to. Validation happens on the server at checkout, inside the order transaction, so a coupon cannot be
used more times than configured even under load. Deleting a coupon that was already redeemed disables
it instead of deleting history.

---

## 8. Delivery areas

- A zone matches when the customer's PIN code starts with the prefix (e.g. `815301`).
- Charge, minimum order and ETA are per zone; the global minimum order and packaging charge live in
  Settings.
- A blank prefix makes a zone a catch-all — only use it if you genuinely deliver everywhere.
- Delivery must also be switched on in Settings → Service.

---

## 9. Customers

Registered accounts with their order count, lifetime spend and booking count. Phone numbers are
masked in the list; full contact details appear only inside an order, where staff need them. The
"guest orders" list shows repeat customers who never created an account.

---

## 10. Analytics

Revenue (14/30-day chart), orders, average order value, repeat-customer rate, top dishes, fulfilment
and payment mix, coupon performance, reservation trend. Cancelled and refunded orders are excluded
from revenue so the numbers match what was actually collected. No personal data appears in analytics.

---

## 11. Settings reference

| Tab | Why it matters |
| --- | --- |
| Identity & brand | Everything guests read: names, copy (EN/HI), logo and images |
| Contact & location | Phone, WhatsApp, e-mail, address, Maps link + embed |
| Service & charges | Tax %, tax label, service charge, packaging, minimum order, delivery fee, all service toggles, new-order sound |
| Reservations | Enable booking, slot interval, hold duration, max party, horizon, lead time |
| Opening hours | "Open now", reservation slots, structured data |
| Gallery | Photographs by category with captions; sample images are labelled |
| SEO & analytics | Meta title/description, GA id, integration status, demo mode |

**Demo mode** keeps the demo banner visible and suppresses every outbound message. Leave it on until
the owner has approved the site.

---

## 12. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| "Online payment is not enabled" | Razorpay keys missing **or** the toggle in Settings → Service is off |
| Customer sees "we do not deliver to this PIN code" | No active delivery zone matches; add the prefix in Delivery |
| No reservation slots appear | Opening hours not set for that weekday, no active tables, or reservations switched off |
| Kitchen board silent | Browser audio blocked until the user interacts; click the board once, then toggle Sound on |
| Notifications show `skipped_unconfigured` | WhatsApp/e-mail credentials missing (Setup & launch → Integrations) |
| Notifications show `suppressed_demo` | Demo mode is on |
| "Cannot move an order in … to …" | Status transitions are enforced to keep the log honest — use the offered buttons |
