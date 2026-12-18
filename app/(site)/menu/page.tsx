import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { getCategories, getMenuItems, itemsWithRequiredModifiers, type MenuItemFull } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { MenuBrowser } from "@/components/menu/menu-browser";
import { EmptyState } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { isLocale, type Locale } from "@/lib/i18n";
import type { MenuCardItem } from "@/components/menu/menu-item-card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menu — 31 dishes, live grill & kebabs",
  description:
    "The full Agnivaan Grill House menu: 31 dishes — charcoal-grilled veg and non-veg starters and kebabs, soups and desserts. Prices shown are the restaurant's current prices.",
  alternates: { canonical: "/menu" },
};

export default async function MenuPage() {
  const s = getSettings();
  const jar = await cookies();
  const cookieLocale = jar.get("ag_locale")?.value;
  const locale: Locale = isLocale(cookieLocale) ? cookieLocale : "en";

  const categories = getCategories();
  const items = getMenuItems({ limit: 300 });
  const required = Array.from(itemsWithRequiredModifiers());

  const cardItems: MenuCardItem[] = items.map((i: MenuItemFull) => ({ ...i }));

  return (
    <>
      <section className="border-b-2 border-ink bg-ink text-ivory">
        <div className="shell flex flex-col gap-5 py-12 sm:flex-row sm:items-end sm:justify-between sm:py-16">
          <div>
            <p className="eyebrow-light">The menu</p>
            <h1 className="mt-3 display text-display-md">Fire, smoke &amp; spice</h1>
            <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-ivory/70">
              {items.length
                ? "Every price below is the price the kitchen charges. Items marked unavailable can be ordered another day — call us and we will tell you what is on the grill."
                : "The restaurant has not published its dishes yet."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/order" variant="primary">
              Order online
            </ButtonLink>
            <ButtonLink href="/reservations" variant="outline" className="border-ivory/40 text-ivory hover:bg-ivory hover:text-ink">
              Book a table
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="bg-ivory">
        <div className="shell py-8 sm:py-10">
          {categories.length === 0 ? (
            <EmptyState
              icon={<UtensilsCrossed className="h-7 w-7" />}
              title="The menu is not published yet"
              description={`${s.brand_name} has not added any dishes. Please call the restaurant to ask about today's menu.`}
              action={<ButtonLink href="/contact">Contact the restaurant</ButtonLink>}
            />
          ) : (
            <MenuBrowser categories={categories} items={cardItems} locale={locale} requiredModifiers={required} />
          )}

          <div className="mt-12 border-t-2 border-ink/10 pt-6 text-[12px] leading-relaxed text-charcoal/60">
            <p>
              <strong className="text-ink">Allergies:</strong> our kitchen handles vegetarian and non-vegetarian food on the same
              premises. Tell us about allergies in the order notes, or call before ordering.
            </p>
            <p className="mt-2">
              <strong className="text-ink">Prices</strong> are recalculated on our server at checkout; the total shown there is final.
              See our{" "}
              <Link href="/terms" className="underline underline-offset-2 hover:text-ember">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/refund-policy" className="underline underline-offset-2 hover:text-ember">
                refund policy
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
