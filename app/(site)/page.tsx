import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Flame,
  Users,
  Leaf,
  UtensilsCrossed,
  Clock,
  MapPin,
  Phone,
  Star,
  CalendarCheck,
  Bike,
  ShoppingBag,
} from "lucide-react";
import { getSettings, getBusinessHours, openState, fullAddress } from "@/lib/settings";
import {
  getApprovedReviews,
  getGallery,
  getHighlights,
  getMenuItems,
  itemsWithRequiredModifiers,
} from "@/lib/content";
import { MenuItemCard, ImageFallback } from "@/components/menu/menu-item-card";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeading, EmptyState } from "@/components/ui/section";
import { Reveal, Marquee } from "@/components/ui/reveal";
import { DemoTag } from "@/components/ui/badge";
import { DAY_NAMES, formatTime12h } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const HIGHLIGHT_ICONS: Record<string, React.ReactNode> = {
  flame: <Flame className="h-5 w-5" />,
  users: <Users className="h-5 w-5" />,
  leaf: <Leaf className="h-5 w-5" />,
  utensils: <UtensilsCrossed className="h-5 w-5" />,
};

export default async function HomePage() {
  const s = getSettings();
  const hours = getBusinessHours();
  const state = openState(s, hours);
  const featured = getMenuItems({ featured: true, limit: 4 });
  const fallbackItems = featured.length ? featured : getMenuItems({ limit: 4 });
  const highlights = getHighlights();
  const gallery = getGallery(6);
  const reviews = getApprovedReviews(3);
  const requiredModifiers = itemsWithRequiredModifiers();
  const address = fullAddress(s);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: s.brand_name,
    description:
      s.seo_description_en ||
      `Indian BBQ, live grill and family dining in ${s.city}, ${s.state}.`,
    address: {
      "@type": "PostalAddress",
      streetAddress: [s.address_line1, s.address_line2].filter(Boolean).join(", "),
      addressLocality: s.city,
      addressRegion: s.state,
      postalCode: s.pincode,
      addressCountry: "IN",
    },
    ...(s.phone_primary ? { telephone: s.phone_primary } : {}),
    ...(s.email ? { email: s.email } : {}),
    ...(s.maps_url ? { hasMap: s.maps_url } : {}),
    servesCuisine: ["Indian", "Barbecue", "Kebab"],
    priceRange: "₹₹",
    acceptsReservations: s.reservation_enabled === 1,
    // No aggregateRating is emitted: we will not publish ratings we cannot verify.
    openingHoursSpecification: state.known
      ? hours
          .filter((h) => !h.is_closed && h.open_time && h.close_time)
          .map((h) => ({
            "@type": "OpeningHoursSpecification",
            dayOfWeek: `https://schema.org/${DAY_NAMES[h.day_of_week]}`,
            opens: h.open_time,
            closes: h.close_time,
          }))
      : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ============================================================ HERO === */}
      <section className="relative overflow-hidden bg-ink text-ivory">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07]">
          <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-ember blur-[120px]" />
          <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-gold blur-[140px]" />
        </div>

        <div className="shell relative grid items-stretch gap-0 pb-0 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pt-14">
          <div className="relative z-10 flex flex-col justify-center pb-12 lg:pb-20">
            <Reveal>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip-dark">
                  <Flame className="h-3 w-3 text-ember" aria-hidden /> Indian BBQ · Live grill
                </span>
                <span className="chip-dark">
                  <MapPin className="h-3 w-3 text-gold" aria-hidden /> {s.city}, {s.state}
                </span>
                {s.demo_mode === 1 ? <DemoTag /> : null}
              </div>
            </Reveal>

            <Reveal delay={0.06}>
              <h1 className="display mt-5 text-display-lg text-ivory">
                {(s.hero_headline_en || "WHERE FIRE MEETS FLAVOUR.").split(" ").map((word, i) => (
                  <span key={i} className={i === 1 ? "text-ember" : undefined}>
                    {word}{" "}
                  </span>
                ))}
              </h1>
            </Reveal>

            <Reveal delay={0.12}>
              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ivory/70 sm:text-[16px]">
                {s.hero_sub_en ||
                  `Discover the experience of grilled flavours, delicious meals, and memorable dining at ${s.brand_name}.`}
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <ButtonLink href="/menu" variant="primary" size="lg">
                  Explore menu <ArrowRight className="h-4 w-4" aria-hidden />
                </ButtonLink>
                <ButtonLink href="/reservations" variant="dark" size="lg">
                  Book a table
                </ButtonLink>
                <ButtonLink
                  href="/order"
                  variant="outline"
                  size="lg"
                  className="border-ivory/40 text-ivory hover:bg-ivory hover:text-ink"
                >
                  Order now
                </ButtonLink>
              </div>
            </Reveal>

            <Reveal delay={0.24}>
              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-px border border-white/12 bg-white/12">
                {[
                  { label: "Service", value: s.pickup_enabled ? "Dine-in · Pickup" : "Dine-in" },
                  { label: "Order", value: s.delivery_enabled ? "Delivery available" : "Delivery on request" },
                  { label: "Table booking", value: s.reservation_enabled ? "Open" : "Call to book" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-ink px-3 py-3">
                    <dt className="text-[9px] font-semibold uppercase tracking-[0.18em] text-gold">{stat.label}</dt>
                    <dd className="mt-1 text-[12px] font-medium text-ivory/80">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          <Reveal delay={0.1} className="relative hidden lg:block">
            <div className="relative ml-auto h-full min-h-[520px] w-full max-w-[560px]">
              <div aria-hidden className="absolute -left-4 bottom-8 top-8 w-[3px] bg-gold/40" />
              <div className="relative h-full w-full overflow-hidden border-2 border-ivory/15">
                {s.hero_image_url ? (
                  <Image
                    src={s.hero_image_url}
                    alt={`${s.brand_name} — grill and dining`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 0px, 46vw"
                    className="object-cover"
                  />
                ) : (
                  <ImageFallback label="Owner photo to be uploaded" />
                )}
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.26em] text-gold">From the grill</p>
                    <p className="mt-1 font-display text-lg font-extrabold uppercase leading-none">
                      {s.cuisine_label || "Indian BBQ & Grill"}
                    </p>
                  </div>
                  <span className="chip-dark whitespace-nowrap">{state.label}</span>
                </div>
              </div>
              {s.demo_mode === 1 ? (
                <span className="absolute right-3 top-3 border border-ivory/40 bg-ink/80 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-ivory/70">
                  Sample photo
                </span>
              ) : null}
            </div>
          </Reveal>
        </div>

        {/* mobile hero image */}
        <div className="relative h-[240px] w-full lg:hidden">
          {s.hero_image_url ? (
            <Image src={s.hero_image_url} alt={`${s.brand_name} — grill and dining`} fill sizes="100vw" className="object-cover" />
          ) : (
            <ImageFallback label="Owner photo to be uploaded" />
          )}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
        </div>
      </section>

      <Marquee
        items={["Indian BBQ", "Live grill", "Charcoal kebabs", "Soups & starters", "Veg & non-veg", "Desserts"]}
        className="border-b-0"
      />

      {/* ====================================================== HIGHLIGHTS === */}
      <section className="border-b-2 border-ink/10 bg-ivory">
        <div className="shell py-14 sm:py-16">
          <SectionHeading
            eyebrow="The experience"
            title={
              <>
                Built around the grill,
                <br className="hidden sm:block" /> made for sharing.
              </>
            }
            description="What you can expect when you walk in — confirmed by the restaurant before launch, so nothing here is a guess."
          />
          {highlights.length ? (
            <div className="mt-10 grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map((h, i) => (
                <Reveal key={h.id} delay={i * 0.05} className="group bg-ivory p-6 transition-colors hover:bg-white">
                  <div className="flex items-start justify-between">
                    <span className="text-ember">{HIGHLIGHT_ICONS[h.icon] ?? <Flame className="h-5 w-5" />}</span>
                    <span className="font-display text-[11px] font-bold tracking-[0.2em] text-ash">0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 font-display text-[15px] font-extrabold uppercase leading-tight tracking-tight text-ink">
                    {h.title_en}
                  </h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-charcoal/65">{h.body_en}</p>
                  {h.is_demo === 1 ? <DemoTag className="mt-3" /> : null}
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <EmptyState
                title="Highlights not published yet"
                description="The restaurant has not confirmed its highlights. Add them in Admin → Settings → Highlights."
                action={<ButtonLink href="/menu" variant="outline">Browse the menu instead</ButtonLink>}
              />
            </div>
          )}
        </div>
      </section>

      {/* ==================================================== FEATURED MENU === */}
      <section className="bg-white/40">
        <div className="shell py-14 sm:py-20">
          <SectionHeading
            eyebrow="From the kitchen"
            title="Straight off the fire"
            description={
              fallbackItems.length
                ? "A selection of dishes the restaurant has chosen to feature. Everything is priced exactly as the kitchen charges."
                : "The menu is being prepared. Once the restaurant publishes its dishes, they will appear here."
            }
            action={<ButtonLink href="/menu" variant="outline">View full menu <ArrowUpRight className="h-4 w-4" aria-hidden /></ButtonLink>}
          />
          {fallbackItems.length ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {fallbackItems.map((item, i) => (
                <Reveal key={item.id} delay={i * 0.05}>
                  <MenuItemCard
                    item={{ ...item, has_required_modifiers: requiredModifiers.has(item.id) }}
                    priority={i < 2}
                  />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-10">
              <EmptyState
                icon={<UtensilsCrossed className="h-7 w-7" />}
                title="The menu is being prepared"
                description="No dishes have been published yet. The restaurant can add them from the admin dashboard."
                action={<ButtonLink href="/contact">Contact the restaurant</ButtonLink>}
              />
            </div>
          )}
        </div>
      </section>

      {/* ====================================================== WHY CHOOSE === */}
      <section className="border-y-2 border-ink bg-ink text-ivory">
        <div className="shell grid gap-12 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:py-24">
          <Reveal className="relative">
            <div className="relative aspect-[4/5] w-full overflow-hidden border-2 border-ivory/20">
              {s.about_image_url ? (
                <Image
                  src={s.about_image_url}
                  alt={`Inside ${s.brand_name}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              ) : (
                <ImageFallback label="Interior photo to be uploaded" />
              )}
            </div>
            <div className="absolute -bottom-5 -right-3 max-w-[220px] border-2 border-gold bg-ink px-4 py-3 sm:right-4">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-gold">Location</p>
              <p className="mt-1 text-[12px] leading-snug text-ivory/80">
                {s.address_line1 || "Address to be confirmed"}
                {s.address_line2 ? `, ${s.address_line2}` : ""}
                <br />
                {s.city} {s.pincode}
              </p>
            </div>
          </Reveal>

          <div className="lg:pl-6">
            <p className="eyebrow-light">Why Agnivaan</p>
            <h2 className="mt-3 font-display text-[clamp(2rem,4.2vw,3.4rem)] font-extrabold uppercase leading-[0.94] tracking-[-0.03em]">
              A grill house built for
              <span className="text-gold"> the whole table.</span>
            </h2>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ivory/70">
              {s.about_en ||
                "Agnivaan Grill House brings the aroma of live grilling to Barganda Chowk, Giridih — charcoal-grilled vegetarian and non-vegetarian starters and kebabs, hot soups and house desserts, in a dining room made for families."}
            </p>

            <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {[
                {
                  icon: <Flame className="h-4 w-4" />,
                  title: "Live grill & charcoal",
                  body: "Dishes are grilled on order and sent to the table hot. Ask the team what is firing today.",
                },
                {
                  icon: <Leaf className="h-4 w-4" />,
                  title: "Veg and non-veg, cooked separately",
                  body: "Both menus are available. Tell us about allergies and we will confirm what the kitchen can do.",
                },
                {
                  icon: <Users className="h-4 w-4" />,
                  title: "Family-first seating",
                  body: s.reservation_enabled === 1
                    ? `Book online for up to ${s.reservation_max_guests} guests, ${s.reservation_advance_days} days ahead.`
                    : "Reservations are not open online yet — call the restaurant and the team will hold a table.",
                },
              ].map((row) => (
                <li key={row.title} className="flex gap-4 py-5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-gold/40 text-gold">
                    {row.icon}
                  </span>
                  <div>
                    <p className="font-display text-[14px] font-bold uppercase tracking-wide">{row.title}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-ivory/60">{row.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/about" variant="outline" className="border-ivory/40 text-ivory hover:bg-ivory hover:text-ink">
                Our story
              </ButtonLink>
              {s.phone_primary ? (
                <ButtonLink href={`tel:${s.phone_primary.replace(/\s/g, "")}`} variant="ghost" className="text-ivory hover:border-ivory/30 hover:bg-ivory/10">
                  <Phone className="h-4 w-4" aria-hidden /> {s.phone_primary}
                </ButtonLink>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================== GALLERY === */}
      {gallery.length ? (
        <section className="bg-ivory">
          <div className="shell py-14 sm:py-20">
            <SectionHeading
              eyebrow="The room & the food"
              title="A look inside"
              description="The grill, the plates and the dining room — photographs of Agnivaan Grill House and the dishes on the menu."
              action={<ButtonLink href="/gallery" variant="outline">Open gallery</ButtonLink>}
            />
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {gallery.slice(0, 5).map((img, i) => (
                <Reveal
                  key={img.id}
                  delay={i * 0.04}
                  className={
                    i === 0
                      ? "relative col-span-2 row-span-2 aspect-[4/3] overflow-hidden border-2 border-ink"
                      : "relative aspect-square overflow-hidden border border-ink/20"
                  }
                >
                  <Image
                    src={img.url}
                    alt={img.caption_en || "Agnivaan Grill House"}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 hover:scale-[1.03]"
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ==================================================== RESERVATIONS === */}
      <section className="relative overflow-hidden border-y-2 border-ink bg-ember text-ivory">
        <div aria-hidden className="pointer-events-none absolute inset-0 grain opacity-30" />
        <div className="shell relative grid gap-8 py-14 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:py-20">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-ivory/70">Tables</p>
            <h2 className="mt-3 font-display text-[clamp(2rem,5vw,3.8rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.03em]">
              Book the table.
              <br /> We&apos;ll light the grill.
            </h2>
            <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-ivory/80">
              {s.reservation_enabled === 1
                ? "Choose a date and time and we will confirm instantly when seats are available. Larger parties go to our team for a quick review."
                : "Online reservations are being set up. Call the restaurant and the team will hold a table for you."}
            </p>
          </div>
          <div className="flex flex-col gap-3 border-2 border-ink bg-ivory p-5 text-ink shadow-brutal">
            <p className="flex items-center gap-2 font-display text-[13px] font-extrabold uppercase tracking-wide">
              <CalendarCheck className="h-4 w-4 text-ember" aria-hidden /> {s.reservation_enabled === 1 ? "Reserve online" : "Reserve by phone"}
            </p>
            <p className="text-[12.5px] leading-relaxed text-charcoal/70">
              {s.reservation_enabled === 1
                ? `Bookings open ${s.reservation_advance_days} days ahead for parties up to ${s.reservation_max_guests} guests.`
                : "The restaurant has not published its table availability online yet."}
            </p>
            <ButtonLink href="/reservations" variant="dark" className="mt-1 w-full">
              {s.reservation_enabled === 1 ? "Book a table" : "See reservation options"}
            </ButtonLink>
            {s.phone_primary ? (
              <ButtonLink href={`tel:${s.phone_primary.replace(/\s/g, "")}`} variant="ghost" className="w-full">
                <Phone className="h-4 w-4" aria-hidden /> Call {s.phone_primary}
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </section>

      {/* ======================================================= ORDER CTA === */}
      <section className="bg-white/40">
        <div className="shell grid gap-4 py-12 sm:grid-cols-3">
          {[
            {
              icon: <Bike className="h-5 w-5" />,
              title: s.delivery_enabled ? "Home delivery" : "Delivery on request",
              body: s.delivery_enabled
                ? "Order to your door inside our delivery area."
                : "Delivery is not configured online yet — call the restaurant.",
              href: "/order?method=delivery",
              cta: "Order delivery",
            },
            {
              icon: <ShoppingBag className="h-5 w-5" />,
              title: "Pickup",
              body: "Order ahead and collect from the counter.",
              href: "/order?method=pickup",
              cta: "Order pickup",
            },
            {
              icon: <UtensilsCrossed className="h-5 w-5" />,
              title: "Dine-in QR",
              body: "At a table? Scan the QR code to order from your seat.",
              href: "/order?method=dinein",
              cta: "How it works",
            },
          ].map((card, i) => (
            <Reveal key={card.title} delay={i * 0.05}>
              <Link href={card.href} className="brutal-hover flex h-full flex-col border-2 border-ink bg-ivory p-5">
                <span className="text-ember">{card.icon}</span>
                <p className="mt-4 font-display text-[15px] font-extrabold uppercase tracking-tight">{card.title}</p>
                <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-charcoal/65">{card.body}</p>
                <span className="mt-4 inline-flex items-center gap-1 border-b border-ink/30 pb-0.5 text-[11px] font-bold uppercase tracking-[0.14em]">
                  {card.cta} <ArrowRight className="h-3 w-3" aria-hidden />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ==================================================== TESTIMONIALS === */}
      {reviews.length ? (
        <section className="border-t-2 border-ink/10 bg-ivory">
          <div className="shell py-14 sm:py-16">
            <SectionHeading eyebrow="Guest feedback" title="In their words" />
            <div className="mt-8 grid gap-5 sm:grid-cols-3">
              {reviews.map((r) => (
                <figure key={r.id} className="flex flex-col border-2 border-ink bg-white/60 p-5">
                  <div className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? "fill-gold text-gold" : "text-ink/20"}`} aria-hidden />
                    ))}
                  </div>
                  <blockquote className="mt-3 flex-1 text-[13.5px] leading-relaxed text-charcoal/80">“{r.comment}”</blockquote>
                  <figcaption className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-ash">
                    {r.customer_name}
                    {r.is_demo === 1 ? <span className="ml-2 text-ember">(demo)</span> : null}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ========================================================= LOCATION === */}
      <section className="border-t-2 border-ink bg-ivory">
        <div className="shell grid gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <SectionHeading eyebrow="Find us" title="Barganda Chowk, Giridih" />
            <div className="mt-6 space-y-4 text-[13.5px] leading-relaxed text-charcoal/80">
              <p className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember" aria-hidden />
                <span>{address || "Full address to be confirmed by the restaurant."}</span>
              </p>
              {s.phone_primary ? (
                <p className="flex gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-ember" aria-hidden />
                  <a href={`tel:${s.phone_primary.replace(/\s/g, "")}`} className="hover:text-ember">
                    {s.phone_primary}
                  </a>
                </p>
              ) : (
                <p className="flex gap-3 text-ash">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  Phone number pending owner confirmation
                </p>
              )}
              <div className="flex gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ember" aria-hidden />
                {state.known ? (
                  <div>
                    <p className="font-semibold text-ink">{state.label}</p>
                    <p className="text-charcoal/70">
                      Today:{" "}
                      {state.todayHours && !state.todayHours.is_closed && state.todayHours.open_time
                        ? `${formatTime12h(state.todayHours.open_time)} – ${formatTime12h(state.todayHours.close_time!)}`
                        : "Closed"}
                    </p>
                  </div>
                ) : (
                  <span className="text-ash">Opening hours to be confirmed by the restaurant</span>
                )}
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              {s.maps_url ? (
                <ButtonLink href={s.maps_url} variant="dark">
                  Get directions <ArrowUpRight className="h-4 w-4" aria-hidden />
                </ButtonLink>
              ) : null}
              <ButtonLink href="/contact" variant="outline">
                Contact &amp; enquiries
              </ButtonLink>
            </div>
          </div>

          <div className="relative min-h-[320px] border-2 border-ink bg-charcoal">
            {s.maps_embed_url ? (
              <iframe
                src={s.maps_embed_url}
                title={`Map showing ${s.brand_name}`}
                className="h-full min-h-[320px] w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-ivory/60">
                <MapPin className="h-7 w-7 text-gold" aria-hidden />
                <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-ivory/80">Map embed not configured</p>
                <p className="max-w-xs text-[12px] leading-relaxed">
                  Add a Google Maps embed URL in Admin → Settings → Location to show the interactive map here.
                </p>
                {s.maps_url ? (
                  <a href={s.maps_url} className="mt-2 border border-gold/60 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
                    Open in Google Maps
                  </a>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
