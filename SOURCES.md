# Where every fact on this site comes from

This project contains **no invented business data**. Each fact below was taken from the
restaurant's own public listings on 26 November 2026 and can be re-checked at the source link.
Anything that could not be verified is left empty for the owner to fill in Admin → Settings.

## Primary sources

| Fact | Value used | Source |
| --- | --- | --- |
| Trading name | Agnivaan Grill House Fine And Dine Restaurant | Zomato listing 22926378 |
| Short brand name | Agnivaan Grill House | Zomato, Facebook, Instagram |
| Address | House 336, 2nd Floor, Ward 10, Power House Road, near SSVM School, Madhupur, Barganda, Giridih, Jharkhand 815302 | Zomato listing |
| Coordinates | 24.1954921324, 86.3095989813 | Zomato listing (map payload) |
| Phone | +91 98350 79963 | Zomato listing |
| Cuisines | North Indian, Chinese, Kebab, Street Food, Snacks, Indo-Chinese | Zomato listing |
| Opening hours | 11:30 am – 11:00 pm, Monday to Sunday | Zomato listing (`opening_hours`) |
| Tagline | “Flames meet flavour.” | Facebook page bio (“Flames Meet Flavour · Live Grill · Fine Dining · Family Space”) |
| Instagram | @agnivaan_grill | Instagram profile referenced by the restaurant's reels |
| Facebook | facebook.com/61594779805029 | Facebook page |
| Menu — 89 dishes, 9 sections, all prices and descriptions | see `scripts/seed-data.mjs` / `.data/menu.json` | Zomato listing menu payload |

**Source links**

- Zomato: <https://www.zomato.com/giridih/agnivaan-grill-house-fine-and-dine-restaurent-giridih-locality>
- Facebook: <https://www.facebook.com/61594779805029/>
- Instagram: <https://www.instagram.com/agnivaan_grill/>

## Deliberately left empty (owner information, not published anywhere)

These are shown as “to be confirmed” or switched off in the site, never guessed:

- Restaurant e-mail address (none published).
- Delivery charges, minimum order per area, delivery PIN codes and delivery time. The listing
  shows “₹0 minimum item total” but no charge, so **online delivery is switched off** until the
  owner sets a real fee and area.
- Table count, table names and seat numbers (used by reservations and QR ordering).
- GST registration number and the exact tax treatment agreed with the owner's accountant. The tax
  rate is set to the statutory 5% restaurant-service rate and is marked “confirm with your CA”.
- Packaging and service charges (left at ₹0).
- Logo and photography of the restaurant itself.
- Any awards, ratings, review quotes or “best in town” claims.

## Photography

| Where | What it is | Licence |
| --- | --- | --- |
| `/images/restaurant/agnivaan-1.jpg` | The restaurant's own listing photograph | © Agnivaan Grill House |
| `/images/menu/*.jpg`, `/images/gallery/*.jpg` | Openly licensed photographs of the *same dishes*, from Wikimedia Commons | CC0 / CC BY / CC BY-SA, credited per file |

Every file, its author, licence and Commons page is listed in `public/photo-credits.json` and shown
publicly on **/credits**. Dish photographs are representative — they are not photographs of this
kitchen — and the page says so. CC BY-SA files require attribution, which the credits page provides;
if the owner replaces them with their own photographs, those entries disappear automatically when
`public/photo-credits.json` is regenerated.

The matching is verified programmatically: a photo is only accepted if Wikimedia files it under a
food category **and** its title or category names the dish family (`scripts/fix-photos.mjs`). A dish
that cannot satisfy that rule borrows a photograph from the same family rather than showing a
wrong picture.

## Regenerating

```bash
node scripts/extract-menu.mjs      # rebuild .data/menu.json from the saved listing page
node scripts/fetch-photos.mjs      # download photography from Commons (categorised)
node scripts/fix-photos.mjs        # verify every photo against its dish, replace or drop
node scripts/optimize-photos.mjs   # resize/compress for the web
node scripts/seed-real.mjs         # write settings + menu + policies into the database
```

`scripts/db-reset.mjs` runs the last of these automatically, so a fresh install is already the real
restaurant.
