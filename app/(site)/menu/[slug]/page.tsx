import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock, Flame, Leaf, ArrowLeft } from "lucide-react";
import { getMenuItemBySlug, getMenuItems, getModifiersForItem, itemsWithRequiredModifiers } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { ItemCustomizer } from "@/components/menu/item-customizer";
import { MenuItemCard, ImageFallback } from "@/components/menu/menu-item-card";
import { DemoTag } from "@/components/ui/badge";
import { inr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = getMenuItemBySlug(slug);
  if (!item) return { title: "Dish not found" };
  return {
    title: `${item.name_en} — ${inr(item.price_paise)}`,
    description: item.description_en || `${item.name_en} at Agnivaan Grill House, Giridih.`,
    alternates: { canonical: `/menu/${item.slug}` },
    openGraph: item.image_url ? { images: [{ url: item.image_url, alt: item.name_en }] } : undefined,
  };
}

export default async function MenuItemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = getMenuItemBySlug(slug);
  if (!item) notFound();

  const s = getSettings();
  const groups = getModifiersForItem(item.id, item.category_id);
  const related = getMenuItems({ categorySlug: item.category_slug, limit: 5 }).filter((i) => i.id !== item.id).slice(0, 4);
  const required = itemsWithRequiredModifiers();

  const jsonLd =
    item.is_demo === 1
      ? null
      : {
          "@context": "https://schema.org",
          "@type": "MenuItem",
          name: item.name_en,
          description: item.description_en,
          offers: {
            "@type": "Offer",
            price: (item.price_paise / 100).toFixed(2),
            priceCurrency: "INR",
            availability: item.is_available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
          suitableForDiet: item.food_type === "veg" ? "https://schema.org/VegetarianDiet" : undefined,
        };

  return (
    <>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}

      <div className="border-b border-ink/10 bg-ivory">
        <div className="shell flex items-center gap-2 py-3 text-[11px] uppercase tracking-[0.12em] text-ash">
          <Link href="/menu" className="hover:text-ink">
            Menu
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <Link href={`/menu?category=${item.category_slug}`} className="hover:text-ink">
            {item.category_name_en}
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <span className="truncate text-charcoal">{item.name_en}</span>
        </div>
      </div>

      <section className="bg-ivory">
        <div className="shell grid gap-8 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-12">
          <div>
            <div className="relative aspect-[4/3] w-full overflow-hidden border-2 border-ink">
              {item.image_url ? (
                <Image src={item.image_url} alt={item.name_en} fill priority sizes="(max-width: 1024px) 100vw, 52vw" className="object-cover" />
              ) : (
                <ImageFallback label="Owner photo to be uploaded" />
              )}
              <div className="absolute left-3 top-3 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center border border-ink bg-ivory">
                  <span className={item.food_type === "veg" ? "veg-dot" : item.food_type === "egg" ? "egg-dot" : "nonveg-dot"} />
                </span>
                {item.is_demo === 1 ? <DemoTag /> : null}
              </div>
            </div>

            <div className="mt-6 lg:hidden">
              <MenuItemHeading item={item} />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-px border border-ink/15 bg-ink/15 sm:grid-cols-3">
              <Fact icon={<Clock className="h-3.5 w-3.5" />} label="Prep time" value={`${item.prep_time_minutes} min`} />
              <Fact
                icon={<Flame className="h-3.5 w-3.5" />}
                label="Spice"
                value={["Mild", "Medium", "Spicy", "Very spicy"][item.spice_level] ?? "Medium"}
              />
              <Fact
                icon={<Leaf className="h-3.5 w-3.5" />}
                label="Type"
                value={item.food_type === "veg" ? "Vegetarian" : item.food_type === "egg" ? "Contains egg" : "Non-vegetarian"}
              />
            </div>

            {item.description_en ? (
              <p className="mt-5 text-[14.5px] leading-relaxed text-charcoal/80">{item.description_en}</p>
            ) : (
              <p className="mt-5 text-[13px] text-ash">The restaurant has not added a description for this dish yet.</p>
            )}

            <div className="mt-6 border-2 border-ink/15 bg-white/50 p-4 text-[12px] leading-relaxed text-charcoal/70">
              <p className="font-bold uppercase tracking-[0.1em] text-ink">Allergen &amp; dietary note</p>
              <p className="mt-1.5">
                Prepared in a kitchen that also handles non-vegetarian food. If you have an allergy, add it to the kitchen note
                or call the restaurant before ordering. Any dietary claim is confirmed by staff, not by this page.
              </p>
            </div>

            <Link href="/menu" className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ember">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to the menu
            </Link>
          </div>

          <div>
            <div className="hidden lg:block">
              <MenuItemHeading item={item} />
            </div>
            <div className="mt-5 lg:mt-6">
              <ItemCustomizer
                item={{
                  id: item.id,
                  slug: item.slug,
                  name: item.name_en,
                  pricePaise: item.price_paise,
                  foodType: item.food_type,
                  imageUrl: item.image_url,
                  available: item.is_available === 1,
                }}
                groups={groups}
              />
            </div>
            {s.delivery_enabled === 0 ? (
              <p className="mt-3 text-[11.5px] leading-relaxed text-ash">
                Home delivery is not enabled online yet — pick pickup at checkout, or call the restaurant.
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {related.length ? (
        <section className="border-t-2 border-ink/10 bg-white/40">
          <div className="shell py-12">
            <h2 className="font-display text-[clamp(1.5rem,3vw,2.2rem)] font-extrabold uppercase tracking-tight">Also from this section</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <MenuItemCard key={r.id} item={{ ...r, has_required_modifiers: required.has(r.id) }} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

function MenuItemHeading({ item }: { item: { name_en: string; category_name_en: string; price_paise: number; is_combo: number } }) {
  return (
    <>
      <p className="eyebrow">{item.category_name_en}</p>
      <h1 className="mt-2 font-display text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold uppercase leading-[0.96] tracking-[-0.03em] text-ink">
        {item.name_en}
      </h1>
      <div className="mt-3 flex items-center gap-3">
        <span className="font-display text-2xl font-extrabold tabular-nums text-ink">{inr(item.price_paise)}</span>
        {item.is_combo === 1 ? <span className="chip">Combo</span> : null}
      </div>
    </>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-ivory px-3 py-3">
      <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-ash">
        <span className="text-ember">{icon}</span>
        {label}
      </p>
      <p className="mt-1 text-[12.5px] font-semibold text-charcoal">{value}</p>
    </div>
  );
}
